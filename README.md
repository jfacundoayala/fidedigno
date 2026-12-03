# Fidedigno: tu garantía de alquiler, en soles, vuelve sola

La garantía del alquiler queda en un contrato de Stellar **que no controla nadie**:
- si el dueño no reclama a tiempo, **vuelve sola** al inquilino;
- si reclama, **solo puede descontar renta impaga, servicios, daños o limpieza, con prueba y nunca el desgaste normal**, y lo no reclamado vuelve en el acto;
- si no se ponen de acuerdo, decide un **árbitro de Arbitra Perú** (el centro de arbitraje popular del MINJUS), o se ejecuta lo que las dos partes firmen en una **conciliación gratuita**.

Proyecto para **Stellar Codember Perú 2026**.

> **Estado:**
> - el contrato está **desplegado en Stellar Testnet** y recorrió un caso completo: crear, depositar, salida, reclamo con 3 rubros, disputa y laudo;
> - hay 21 pruebas automáticas, y todas pasan;
> - la web funciona contra ese despliegue.

## En Testnet

| Qué | ID |
|---|---|
| **Contrato de la garantía** | [`CDX6XEBO3EIU5VWOQH5C4AIQRHZ54FYCYJ3LQFLQCYJ3SQOENRZ7YBF7`](https://stellar.expert/explorer/testnet/contract/CDX6XEBO3EIU5VWOQH5C4AIQRHZ54FYCYJ3LQFLQCYJ3SQOENRZ7YBF7) |
| SAC del PEN de prueba | [`CAY3C6CMHGXCGRIBMOL7OFAGALTWRAIQXR7IODKSAVUS7L4MZPGVIDCZ`](https://stellar.expert/explorer/testnet/contract/CAY3C6CMHGXCGRIBMOL7OFAGALTWRAIQXR7IODKSAVUS7L4MZPGVIDCZ) |
| Canilla de PEN de prueba | [`CDKJDZKAE3PDFQER6WH4X4JHE4RIOJVFI4QB4KPKWVROTBVO6ISEL7QD`](https://stellar.expert/explorer/testnet/contract/CDKJDZKAE3PDFQER6WH4X4JHE4RIOJVFI4QB4KPKWVROTBVO6ISEL7QD) |
| Emisor del PEN de prueba | [`GB25IFHOLW3IIYW6UPJG7VKHCDPCCWMA27W2455JK5HVLUJPKE4HI4JF`](https://stellar.expert/explorer/testnet/account/GB25IFHOLW3IIYW6UPJG7VKHCDPCCWMA27W2455JK5HVLUJPKE4HI4JF) |

**Cada paso del caso de prueba, con su transacción**, está en [docs/evidencia/GARANTIA-TESTNET.md](docs/evidencia/GARANTIA-TESTNET.md).
- Ejemplo: [el reclamo de S/ 620](https://stellar.expert/explorer/testnet/tx/97052cfb2e27ff570f344505b7086ba3ba78bffa35f62d987ed3cdb24ef651ea) devolvió S/ 6.092 al inquilino en la misma transacción.
- El wasm desplegado tiene el mismo hash que el que se compila desde este repositorio.

## Para quién es
- **Cliente que paga:** administradoras de alquileres, inmobiliarias y corredores de Lima. Ofrecen la "garantía protegida" como argumento de venta y terminan los contratos sin peleas.
- **Usuarios:**
  - el **dueño**, que cobra rápido y con reglas si hay deuda;
  - el **inquilino**, que recupera su garantía sin pelear y solo puede perder lo que esté justificado.

**Modelo de negocio (a validar):**

| Qué | Cómo |
|---|---|
| Tarifa fija por garantía | Entre S/ 150 y S/ 250, que paga el dueño o la administradora. Referencia: el dueño ya paga S/ 250 por 6 meses de reporte de morosos en Infocorp |
| Plan para administradoras | Suscripción mensual con panel, alertas y exportación de actas y pruebas |
| Lo que no hacemos | Invertir la garantía, cobrar un porcentaje del depósito o reemplazarla con un crédito o un seguro |

## El problema (Perú)
- **Al inquilino:** en Lima, el alquiler promedio es de S/ 3.356 por mes (Urbania, abril de 2026) y lo habitual es pedir **2 meses de garantía**, o sea, unos S/ 6.700 que quedan en manos del dueño. Hoy la ley **no regula la garantía**: el monto, el uso y la devolución "dependen de lo que acuerden las partes" (Construyendo.pe, sobre el dictamen del proyecto de ley 4962/2022-CR, aprobado en comisión el 17/4/2026). Solo el formulario opcional del DL 1177 (FUA) fija reglas.
- **Al dueño:** la morosidad de los inquilinos en Lima fue del **30,8% en 2025** (Inquilinos Morosos SAC, en La República, 19/6/2026). Una garantía en efectivo se gasta, y al final no está.
- **Escala:** el 16,3% de los hogares del Perú alquila, unos 1,35 millones de hogares (INEI, Censo 2017).

## Cómo funciona

| Paso | Quién firma | Qué pasa en el contrato |
|---|---|---|
| Crear | Dueño | Fija los términos: inquilino, árbitro, token, renta, monto, plazos, hash del contrato de alquiler y **hash del acta de entrada**. Rechaza un monto **mayor a 3 rentas** (el tope del proyecto 4962) |
| Depositar | Inquilino | Confirma **la misma acta de entrada** (así la firman los dos) y deposita los soles |
| Salida | Dueño o inquilino | Registra el hash del **acta de salida**. Empieza la ventana de reclamo |
| Conformidad | Dueño | Devuelve el 100% en el acto |
| Sin reclamo | Cualquiera | Vencida la ventana, devuelve el 100% al inquilino |
| Reclamar | Dueño | Solo por `RentaImpaga`, `Servicios`, `Danos` o `Limpieza` (nunca el desgaste normal), de 1 a 10 rubros, **con el hash de una prueba en cada uno**. **Lo no reclamado vuelve al inquilino en el acto** |
| Responder | Inquilino | Acepta (se paga al dueño) o disputa. Si no responde en su plazo, cualquiera ejecuta el reclamo |
| Acuerdo | Las dos partes | Una propone cuánto va al dueño, con el hash del acta de conciliación, y la otra acepta |
| Laudo | Árbitro | Decide entre 0 y lo reclamado, nunca más. **Si no decide en su plazo, todo vuelve al inquilino** |

Cada paso emite un evento. El contrato **no tiene admin ni upgrade**: nadie puede mover la plata por fuera de estas reglas, y el equipo nunca la toca.

**Reglas de diseño tomadas de la ley y de la práctica:**
- el tope de 3 rentas y los usos permitidos (proyecto 4962);
- la devolución en un plazo corto desde el acta y "lo no discutido se paga ya" (DL 1177 y su reglamento: 3 días hábiles, o 5 si se descuenta algo; también el esquema de depósitos del Reino Unido);
- el árbitro único elegido por las dos partes (Arbitra Perú, reclamos de hasta 20 UIT);
- la conciliación gratuita del MINJUS, que es obligatoria antes de demandar en Lima, Callao, Cusco y Arequipa, entre otros.
- el reclamo con prueba que no puede contradecir el acta de entrada, y nunca por desgaste normal (Victoria, Australia, desde el 13/10/2026);
- el rubro limpieza, que es la causa número 1 de disputas en los esquemas de garantías del Reino Unido (54% en el TDS).

**Acta por ambiente:** la web arma un checklist (estado y observación de cada ambiente, llaves y lectura de medidores). Lo guarda como `acta-entrada.json` y su hash entra en el acta junto con el de las fotos. El inquilino sube los mismos archivos para firmar la misma acta. A la salida se hace lo mismo con `acta-salida.json`.

**Firmas:** la firma de una billetera es, como mínimo, una firma electrónica **simple** según el reglamento de la Ley 27269 (DS 052-2008-PCM, art. 1-A). Es nuestra lectura, no una opinión legal.

## Stellar
- **Soroban:** un solo contrato guarda muchas garantías, cada una con su propio saldo. Los plazos se miden con la hora del ledger y las firmas se piden con `require_auth`. Usa `token::Client` sobre cualquier token SEP-41. Los eventos funcionan como recibos.
- **Soles:** la garantía se paga con el **Stellar Asset Contract de un PEN**. En Testnet se usa un PEN de prueba, con una canilla que es admin de su SAC. En mainnet se usaría el PEN de un ancla de soles, como el de **Anclap** (`PEN:GA4TDPNUCZPTOHB3TKUYMDCRVATXKEADH7ZEYEBWJKQKE2UBFCYNBPEN`). Su `stellar.toml` lo marca como respaldado en soles y activo (`status="live"`), y tiene depósito y retiro bancario por **SEP-24** (consultado el 3/12/2026).
- **Billeteras:** **Stellar Wallets Kit** (Varial/Freighter, xBull, Albedo, LOBSTR, Hana y otras). Cada uno paga sus propias comisiones de red.

## Arquitectura

```
 Navegador (garantia-web, Vite + TypeScript)
   │  hashes SHA-256 del contrato, de las actas y de las pruebas
   │  (los archivos no salen del dispositivo)
   ▼
 Stellar Wallets Kit ── firma el dueño, el inquilino o el árbitro
   │
   ▼
 Soroban RPC (Testnet) ──► contrato `garantia` (sin admin ni upgrade)
                              │  guarda cada garantía por id: términos, estado, saldo y rubros
                              │  controla plazos con la hora del ledger y firmas con require_auth
                              │  emite eventos: Creada, Depositada, Salida, Reclamo, Disputa, Cerrada…
                              ▼
                           token SEP-41: SAC del PEN
                           (en Testnet, PEN de prueba con canilla;
                            en mainnet, el PEN de un ancla con SEP-24)
 Horizon ── línea de confianza al PEN (changeTrust) y saldo
```

- **Contrato** (`contracts/garantia/src/lib.rs`):
  - las funciones siguen el recorrido de la tabla de arriba;
  - `cerrar()` cambia el estado antes de transferir, borra el acuerdo pendiente y emite `Cerrada` con el motivo;
  - los errores tienen nombre (`ActaDistinta`, `PruebaFaltante`, `LaudoExcedeReclamo`, etc.) y la web los muestra en castellano.
- **Datos en la cadena:** solo hashes y montos. Nombres, DNI, fotos y contratos no van a la cadena.
- **Web** (`garantia-web/src`):
  - `chain.ts` conecta las billeteras, lee y escribe en el contrato, maneja el PEN y calcula los hashes;
  - `main.ts` arma las pantallas de cada rol.

## Qué hay en el repositorio

| Carpeta | Qué es |
|---|---|
| `contracts/garantia` | El contrato de la garantía, con 20 pruebas |
| `contracts/pen-prueba` | La canilla de PEN de prueba (solo Testnet), con 1 prueba |
| `garantia-web` | La web: pantallas del dueño, el inquilino y el árbitro, checklist del acta por ambiente, cuenta regresiva y cláusula arbitral modelo |
| `scripts/garantia-testnet.sh` | Despliega en Testnet y recorre un caso completo |
| `contracts/verificacion`, `contracts/escrow-ejemplo`, `extension`, `verificador`, `web` | Trabajo previo del evento (ver abajo) |

## Cómo ejecutarlo
**Contratos.** Requieren Docker y Bash. No hace falta instalar Rust ni el CLI de Stellar.

```bash
bash scripts/contratos.sh test -p fidedigno-garantia -p fidedigno-pen-prueba   # 21 pruebas
bash scripts/contratos.sh build                                                # compila los .wasm en wasm/
bash scripts/contratos.sh script scripts/garantia-testnet.sh                   # despliega y recorre un caso en Testnet
```

El último comando:
- crea cuentas de prueba (sus claves quedan en un volumen de Docker, fuera del repositorio);
- crea el PEN de prueba y su canilla;
- despliega la garantía;
- recorre los pasos crear, depositar, salida, reclamo parcial, disputa y laudo;
- escribe los IDs en `garantia-web/.env`.

**Web.** Requiere Node.js 20 o superior.
- Por defecto usa el despliegue público de Testnet (los IDs de arriba).
- Para usar otro despliegue, se crea `garantia-web/.env` con `VITE_GARANTIA_ID`, `VITE_CANILLA_ID`, `VITE_PEN_SAC` y `VITE_PEN_EMISOR`. El script de despliegue lo escribe solo.

```bash
cd garantia-web
npm install
npm run dev        # http://localhost:5175
```

En la web:
1. Conectá la billetera.
2. Tocá "Agregar PEN" y después "Pedir PEN de prueba".
3. Creá una garantía con los plazos de demo (3 minutos).

## Competencia y qué es nuevo
- **En Stellar** hay unos 13 proyectos de depósitos de alquiler. Solo 3 muestran un contrato real en Testnet con pruebas:
  - Blendlord (yield-bearing-rental-deposit);
  - Micopay-rentas;
  - Keyhold.
- De ellos tomamos ideas: la salida por defecto en cada camino, el árbitro con poder acotado y la ventana de reclamo con devolución automática.
- **Lo que ninguno tiene, y Fidedigno sí:**
  - el acta de entrada firmada por las dos partes;
  - los descuentos solo por causa permitida y con prueba obligatoria en cada rubro;
  - el pago inmediato de lo no reclamado;
  - el acuerdo de las dos partes (conciliación) como salida;
  - el árbitro de una institución del Estado elegido de común acuerdo;
  - el tope legal de 3 rentas;
  - la moneda local con su ancla.
- **Fuera de Stellar:** Finaer y Hoggax (Argentina) y SURA y AVLA (Colombia y Chile) **reemplazan al garante** y protegen al dueño contra el impago. **No custodian la garantía.** Fidedigno los complementa.

## Limitaciones
- **Solo Testnet y PEN de prueba.** El PEN de Anclap no es moneda de curso legal, y no verificamos si Anclap está inscrita como PSAV ante la SBS. En producción se usaría un sol tokenizado por una entidad que cumpla la regulación peruana.
- **Árbitro:** un árbitro real de Arbitra Perú hoy no tiene billetera. En la demo, el árbitro es una cuenta de prueba.
- **Plazos:** el contrato mide plazos corridos, no días hábiles. Los plazos "reales" de la web son una aproximación.
- **Hashes, no archivos:** los archivos (contrato, actas, pruebas) no se suben: solo se guarda su hash. Cada parte conserva sus archivos para la conciliación o el arbitraje.
- **Sin auditoría.** No usar con fondos reales.
- **Bancarización:** una garantía mayor a S/ 2.000 debería pagarse con medios de pago (Ley 28194). Hay que validarlo con un tributarista.

## Trabajo previo dentro del evento
Antes de esta idea, en el mismo período del evento (desde el 14/11/2026), este repositorio tuvo otro enfoque:
- una extensión para analizar contratos;
- un contrato de verificación de evidencias;
- un escrow de ejemplo.

Siguen en `contracts/verificacion`, `contracts/escrow-ejemplo`, `extension`, `verificador` y `web`, y su README anterior está en [docs/TRABAJO-PREVIO-VERIFICACION.md](docs/TRABAJO-PREVIO-VERIFICACION.md). **La garantía no depende de ese código.** De ahí se reutilizan el script `scripts/contratos.sh` (compilar y probar con Docker) y el estilo de la web.

## Uso de IA
- El análisis del problema, la investigación (leyes, competencia, datos), el código del contrato, las pruebas, la web y esta documentación se hicieron con asistencia de IA (Claude, de Anthropic, y otros modelos para búsquedas).
- Las fuentes se revisaron una por una.
- El equipo decidió la idea, el alcance y las reglas, y revisa el código antes de entregarlo.

## Hitos del evento
| Hito | Fecha (hora de Lima) |
|---|---|
| Registro del repositorio en el Hub | 25/11/2026 23:59 |
| Entrega final | 4/12/2026 23:59 |
| Demo Day (Lima) | 5/12/2026 |

## Integrantes
- **Facundo Ayala** ([@jfacundoayala](https://github.com/jfacundoayala)): idea, contrato, web y documentación.

## Licencia
[MIT](LICENSE).
