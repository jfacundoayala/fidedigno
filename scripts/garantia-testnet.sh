#!/usr/bin/env bash
# Despliega la garantía en Stellar Testnet y recorre tres casos:
#  1. crear, depositar, salida anticipada con las dos firmas, reclamo con
#     prueba (daños, limpieza y servicios), disputa y laudo;
#  2. "vuelve sola": nadie reclama y, vencida la ventana, un tercero
#     devuelve el 100% al inquilino;
#  3. acuerdo de conciliación: el inquilino propone un reparto y el dueño
#     lo acepta firmando el mismo monto y el mismo documento.
# Al final muestra el historial verificable del inquilino y del dueño.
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
ADMIN=$(invocar "$PEN_SAC" gt-emisor admin | tr -d '"')
if [ "$ADMIN" = "$EMISOR" ]; then
  CANILLA=$(stellar contract deploy --wasm wasm/fidedigno_pen_prueba.wasm --source-account gt-emisor --network "$RED" -- --token "$PEN_SAC")
  invocar "$PEN_SAC" gt-emisor set_admin --new_admin "$CANILLA"
else
  CANILLA="$ADMIN"   # ya hay una canilla de un despliegue anterior: se reutiliza
fi
echo "canilla: $CANILLA"

paso "Contrato de garantía"
# El constructor fija el único token que acepta este despliegue (el PEN), el
# plazo mínimo y cuánto tiene que durar una garantía para contar en el
# historial. Con 120 s, un caso que cierra en menos de dos minutos no suma.
GARANTIA=$(stellar contract deploy --wasm wasm/fidedigno_garantia.wasm --source-account gt-dueno --network "$RED" -- --token "$PEN_SAC" --min_plazo 120 --min_duracion 120)
# En mainnet se desplegaría con --min_plazo 259200 (72 horas) y
# --min_duracion 2592000 (30 días).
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

paso "El inquilino firma los mismos términos (con la misma acta) y deposita"
invocar "$GARANTIA" gt-inquilino depositar --id "$ID" --terminos "$TERMINOS"

paso "Salida anticipada: el inquilino la propone y el dueño la confirma (antes del fin hacen falta las dos firmas)"
ACTA_SALIDA=$(hash "acta de salida de prueba")
invocar "$GARANTIA" gt-inquilino registrar_salida --id "$ID" --por "$INQUILINO" --acta_salida "$ACTA_SALIDA"
invocar "$GARANTIA" gt-dueno confirmar_salida --id "$ID" --por "$DUENO" --acta "$ACTA_SALIDA"

paso "El dueño reclama S/ 620 (daños, limpieza y servicios), con prueba en cada rubro: el resto vuelve en el acto"
RUBROS=$(cat <<EOF
[{"concepto":"Danos","monto":"$((380 * SOL))","prueba":"$(hash "foto de la pared contra el acta de entrada")"},{"concepto":"Limpieza","monto":"$((120 * SOL))","prueba":"$(hash "boleta de limpieza y fotos de salida")"},{"concepto":"Servicios","monto":"$((120 * SOL))","prueba":"$(hash "recibo de luz")"}]
EOF
)
invocar "$GARANTIA" gt-dueno reclamar --id "$ID" --rubros "$RUBROS"

paso "El inquilino disputa y el árbitro decide S/ 300 para el dueño"
invocar "$GARANTIA" gt-inquilino disputar --id "$ID"
invocar "$GARANTIA" gt-arbitro laudar --id "$ID" --al_dueno "$((300 * SOL))" --hash_laudo "$(hash "laudo de prueba")"

paso "Estado final del caso 1"
invocar "$GARANTIA" gt-dueno obtener --id "$ID"

paso "Caso 2: la garantía vuelve sola"
ID2=$(invocar "$GARANTIA" gt-dueno crear --dueno "$DUENO" --terminos "$TERMINOS" | tr -d '"')
echo "garantía N.º $ID2"
invocar "$GARANTIA" gt-inquilino depositar --id "$ID2" --terminos "$TERMINOS"
ACTA2=$(hash "acta de salida 2")
invocar "$GARANTIA" gt-inquilino registrar_salida --id "$ID2" --por "$INQUILINO" --acta_salida "$ACTA2"
invocar "$GARANTIA" gt-dueno confirmar_salida --id "$ID2" --por "$DUENO" --acta "$ACTA2"
echo "El dueño no reclama. Esperando que venza la ventana de $PLAZO segundos…"
sleep $((PLAZO + 15))
paso "Un tercero (el emisor) ejecuta la devolución: el 100% vuelve al inquilino"
invocar "$GARANTIA" gt-emisor devolver_sin_reclamo --id "$ID2"

paso "Caso 3: acuerdo de conciliación"
invocar "$CANILLA" gt-inquilino pedir --a "$INQUILINO"
ID3=$(invocar "$GARANTIA" gt-dueno crear --dueno "$DUENO" --terminos "$TERMINOS" | tr -d '"')
echo "garantía N.º $ID3"
invocar "$GARANTIA" gt-inquilino depositar --id "$ID3" --terminos "$TERMINOS"
ACTA3=$(hash "acta de salida 3")
invocar "$GARANTIA" gt-inquilino registrar_salida --id "$ID3" --por "$INQUILINO" --acta_salida "$ACTA3"
invocar "$GARANTIA" gt-dueno confirmar_salida --id "$ID3" --por "$DUENO" --acta "$ACTA3"
RUBROS3='[{"concepto":"RentaImpaga","monto":"'"$((1000 * SOL))"'","prueba":"'"$(hash "estado de cuenta de la renta")"'"}]'
invocar "$GARANTIA" gt-dueno reclamar --id "$ID3" --rubros "$RUBROS3"
invocar "$GARANTIA" gt-inquilino disputar --id "$ID3"
CONCILIACION=$(hash "acta de conciliacion MINJUS de prueba")
paso "El inquilino propone S/ 500 para el dueño (acta de conciliación) y el dueño acepta el mismo monto y documento"
invocar "$GARANTIA" gt-inquilino proponer_acuerdo --id "$ID3" --por "$INQUILINO" --al_dueno "$((500 * SOL))" --hash "$CONCILIACION"
invocar "$GARANTIA" gt-dueno aceptar_acuerdo --id "$ID3" --por "$DUENO" --al_dueno "$((500 * SOL))" --hash "$CONCILIACION"

paso "Historial verificable"
invocar "$GARANTIA" gt-emisor historial --cuenta "$INQUILINO"
invocar "$GARANTIA" gt-emisor historial --cuenta "$DUENO"

cat > garantia-web/.env <<EOF
VITE_GARANTIA_ID=$GARANTIA
VITE_CANILLA_ID=$CANILLA
VITE_PEN_SAC=$PEN_SAC
VITE_PEN_EMISOR=$EMISOR
EOF
paso "Listo. Ids guardados en garantia-web/.env"
cat garantia-web/.env
