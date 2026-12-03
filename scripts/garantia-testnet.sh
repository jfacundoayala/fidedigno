#!/usr/bin/env bash
# Despliega la garantía en Stellar Testnet y recorre un caso completo:
# crear, depositar, salida, reclamo parcial, disputa y laudo.
#
# Uso: bash scripts/contratos.sh script scripts/garantia-testnet.sh
# Requiere haber corrido antes: bash scripts/contratos.sh build
#
# Crea un PEN de prueba (asset clásico) y una canilla que es su admin.
# Usa plazos de demo (180 segundos) y datos sintéticos. Al final escribe los
# ids en garantia-web/.env para la web.
set -euo pipefail

RED=testnet
PLAZO=180
SOL=10000000
RENTA=$((3356 * SOL))
MONTO=$((2 * RENTA))

paso() { echo; echo "== $*"; }
invocar() { # invocar <id> <cuenta> <función y argumentos...>
  local id="$1" cuenta="$2"; shift 2
  stellar contract invoke --id "$id" --source-account "$cuenta" --network "$RED" -- "$@"
}
hash() { printf '%s' "$1" | sha256sum | cut -d' ' -f1; }

paso "Cuentas de prueba"
for c in gt-emisor gt-dueno gt-inquilino gt-arbitro; do
  stellar keys address "$c" >/dev/null 2>&1 || stellar keys generate "$c" --network "$RED" --fund
  echo "$c: $(stellar keys address "$c")"
done
EMISOR=$(stellar keys address gt-emisor)
DUENO=$(stellar keys address gt-dueno)
INQUILINO=$(stellar keys address gt-inquilino)
ARBITRO=$(stellar keys address gt-arbitro)

paso "PEN de prueba (asset clásico) y su Stellar Asset Contract"
PEN="PEN:${EMISOR}"
stellar contract asset deploy --asset "$PEN" --source-account gt-emisor --network "$RED" >/dev/null 2>&1 || true
PEN_SAC=$(stellar contract id asset --asset "$PEN" --network "$RED")
echo "PEN SAC: $PEN_SAC"

paso "Canilla de PEN de prueba (queda como admin del SAC)"
CANILLA=$(stellar contract deploy --wasm wasm/fidedigno_pen_prueba.wasm --source-account gt-emisor --network "$RED" -- --token "$PEN_SAC")
echo "canilla: $CANILLA"
invocar "$PEN_SAC" gt-emisor set_admin --new_admin "$CANILLA"

paso "Contrato de garantía"
GARANTIA=$(stellar contract deploy --wasm wasm/fidedigno_garantia.wasm --source-account gt-dueno --network "$RED")
echo "garantía: $GARANTIA"

paso "Líneas de confianza y PEN de prueba para dueño, inquilino y árbitro"
for c in gt-dueno gt-inquilino gt-arbitro; do
  stellar tx new change-trust --line "$PEN" --source-account "$c" --network "$RED" >/dev/null
done
invocar "$CANILLA" gt-inquilino pedir --a "$INQUILINO"

paso "El dueño crea la garantía (2 rentas) y firma el acta de entrada"
ACTA_ENTRADA=$(hash "acta de entrada de prueba")
TERMINOS=$(cat <<EOF
{"inquilino":"$INQUILINO","arbitro":"$ARBITRO","token":"$PEN_SAC","renta":"$RENTA","monto":"$MONTO","fin_contrato":$(( $(date +%s) + 31536000 )),"plazos":{"reclamo":$PLAZO,"respuesta":$PLAZO,"arbitro":$PLAZO},"hash_contrato":"$(hash "contrato de prueba")","acta_entrada":"$ACTA_ENTRADA"}
EOF
)
ID=$(invocar "$GARANTIA" gt-dueno crear --dueno "$DUENO" --terminos "$TERMINOS" | tr -d '"')
echo "garantía N.º $ID"

paso "El inquilino confirma el acta y deposita"
invocar "$GARANTIA" gt-inquilino depositar --id "$ID" --acta_entrada "$ACTA_ENTRADA"

paso "El inquilino registra la salida"
invocar "$GARANTIA" gt-inquilino registrar_salida --id "$ID" --por "$INQUILINO" --acta_salida "$(hash "acta de salida de prueba")"

paso "El dueño reclama S/ 620 (daños, limpieza y servicios), con prueba en cada rubro: el resto vuelve en el acto"
RUBROS=$(cat <<EOF
[{"concepto":"Danos","monto":"$((380 * SOL))","prueba":"$(hash "foto de la pared contra el acta de entrada")"},{"concepto":"Limpieza","monto":"$((120 * SOL))","prueba":"$(hash "boleta de limpieza y fotos de salida")"},{"concepto":"Servicios","monto":"$((120 * SOL))","prueba":"$(hash "recibo de luz")"}]
EOF
)
invocar "$GARANTIA" gt-dueno reclamar --id "$ID" --rubros "$RUBROS"

paso "El inquilino disputa y el árbitro decide S/ 300 para el dueño"
invocar "$GARANTIA" gt-inquilino disputar --id "$ID"
invocar "$GARANTIA" gt-arbitro laudar --id "$ID" --al_dueno "$((300 * SOL))" --hash_laudo "$(hash "laudo de prueba")"

paso "Estado final"
invocar "$GARANTIA" gt-dueno obtener --id "$ID"

cat > garantia-web/.env <<EOF
VITE_GARANTIA_ID=$GARANTIA
VITE_CANILLA_ID=$CANILLA
VITE_PEN_SAC=$PEN_SAC
VITE_PEN_EMISOR=$EMISOR
EOF
paso "Listo. Ids guardados en garantia-web/.env"
cat garantia-web/.env
