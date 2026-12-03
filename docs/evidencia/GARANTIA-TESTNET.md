# Evidencia en Testnet de la garantía de alquiler

| | |
|---|---|
| **Fecha** | 3/12/2026, hora de Lima (versión 0.2.0) |
| **Script** | [`scripts/garantia-testnet.sh`](../../scripts/garantia-testnet.sh), ejecutado con `bash scripts/contratos.sh script scripts/garantia-testnet.sh` |
| **Versión del contrato** | 0.2.0, revisada internamente y con herramientas (sin auditoría externa). El token y el plazo mínimo quedan fijos al desplegar (120 segundos en Testnet), el inquilino firma los términos completos, quien acepta una propuesta firma los mismos valores y la huella del laudo o del acta queda guardada |
| **Herramientas** | Rust 1.99.1 y Stellar CLI 30.0.1, fijados en `scripts/contratos.sh` y en el workflow de release |
| **Datos** | Todo es sintético (cuentas, PEN y hashes de archivos de ejemplo) |

## Contratos y cuentas

| Qué | ID | Explorador |
|---|---|---|
| Contrato de la garantía | `CBFP2FX7GAAOMM2HMJDNH6JIIWIGW5HXTDYEV7F7WAMCUSSZFPCPA6OE` | [stellar.expert](https://stellar.expert/explorer/testnet/contract/CBFP2FX7GAAOMM2HMJDNH6JIIWIGW5HXTDYEV7F7WAMCUSSZFPCPA6OE) |
| SAC del PEN de prueba | `CAY3C6CMHGXCGRIBMOL7OFAGALTWRAIQXR7IODKSAVUS7L4MZPGVIDCZ` | [stellar.expert](https://stellar.expert/explorer/testnet/contract/CAY3C6CMHGXCGRIBMOL7OFAGALTWRAIQXR7IODKSAVUS7L4MZPGVIDCZ) |
| Canilla de PEN de prueba (admin del SAC) | `CDKJDZKAE3PDFQER6WH4X4JHE4RIOJVFI4QB4KPKWVROTBVO6ISEL7QD` | [stellar.expert](https://stellar.expert/explorer/testnet/contract/CDKJDZKAE3PDFQER6WH4X4JHE4RIOJVFI4QB4KPKWVROTBVO6ISEL7QD) |
| Emisor del PEN de prueba | `GB25IFHOLW3IIYW6UPJG7VKHCDPCCWMA27W2455JK5HVLUJPKE4HI4JF` | [stellar.expert](https://stellar.expert/explorer/testnet/account/GB25IFHOLW3IIYW6UPJG7VKHCDPCCWMA27W2455JK5HVLUJPKE4HI4JF) |
| Propietario | `GCL2VAK6DYWU7LJQMIGYMPRKNYITU2U2XXNUDXTXD4XY4OF6XQIPZXMJ` | [stellar.expert](https://stellar.expert/explorer/testnet/account/GCL2VAK6DYWU7LJQMIGYMPRKNYITU2U2XXNUDXTXD4XY4OF6XQIPZXMJ) |
| Inquilino | `GCUF24B2PIUPYINBEJWU73QLVEAD3MC3RETY4EPPQMIOMBE2LCDXOF5A` | [stellar.expert](https://stellar.expert/explorer/testnet/account/GCUF24B2PIUPYINBEJWU73QLVEAD3MC3RETY4EPPQMIOMBE2LCDXOF5A) |
| Árbitro | `GA6WU74MYMDAXDKSNYCPIPMZT2ZUTPL5JN7GOKSOHE7K5WTB6ZDWKNCU` | [stellar.expert](https://stellar.expert/explorer/testnet/account/GA6WU74MYMDAXDKSNYCPIPMZT2ZUTPL5JN7GOKSOHE7K5WTB6ZDWKNCU) |

### El código desplegado es el de este repositorio

| Prueba | Resultado |
|---|---|
| Build atestado (SEP-55) | El workflow `.github/workflows/release.yml` compila el contrato en GitHub Actions, publica el [release v0.2.0](https://github.com/jfacundoayala/fidedigno/releases/tag/v0.2.0) y firma una atestación de origen. `gh attestation verify` la valida contra este repositorio |
| Hash del wasm | `1421031fe122a6eabb6d416446177807fd2426b232ef621a3134f01bc4209175` en el release, en la red y en la compilación local con `scripts/contratos.sh` |
| Stellar Lab | La [ficha del contrato](https://lab.stellar.org/r/testnet/contract/CBFP2FX7GAAOMM2HMJDNH6JIIWIGW5HXTDYEV7F7WAMCUSSZFPCPA6OE) muestra "Verified Build" y enlaza el código fuente `jfacundoayala/fidedigno` |
| stellar.expert | Recibió el aviso de verificación desde GitHub Actions (respuesta `{"ok":1}` en Testnet y mainnet). Al 3/12/2026 su ficha sigue en "unverified" porque ese servicio no está procesando validaciones por ahora, según la documentación de Stellar |

## Caso 1. Salida anticipada con dos firmas, reclamo con prueba, disputa y laudo

El propietario pide una garantía de dos rentas, S/ 6,712.00 con una renta de S/ 3,356.00. El contrato de alquiler termina dentro de un año.

| # | Paso | Resultado | Transacción |
|---|---|---|---|
| 1 | El propietario crea la garantía N.º 1 con el hash del contrato de alquiler y del acta de entrada | Evento `Creada` | [799bf695…](https://stellar.expert/explorer/testnet/tx/799bf695c5e5ce8e742565b31ce0ce64b45b2d9b9c3963e99884b473a45e4c9b) |
| 2 | El inquilino **firma los términos completos** (con la misma acta) y deposita S/ 6,712.00 | Transferencia al contrato y evento `Depositada` | [03cbd240…](https://stellar.expert/explorer/testnet/tx/03cbd24000d8302cef9fd62d276264472db7a7bfd4fc487aefa36763dec746d8) |
| 3 | El inquilino **propone** la salida anticipada con el acta de salida | Evento `SalidaPropuestaEv`. **Todavía no hay salida porque falta la otra firma** | [2eb13f7f…](https://stellar.expert/explorer/testnet/tx/2eb13f7f0455ed7d1ef7be190cf336b179d7f8afb5eeabb96d9b83414bb12087) |
| 4 | El propietario **confirma** la salida firmando el mismo hash de acta | Evento `Salida`. Empieza la ventana de reclamo | [7e3aa30d…](https://stellar.expert/explorer/testnet/tx/7e3aa30d2aa01ee25321e3984b59a87fc573c70e8bf19aad27ee8b0669fb7b2c) |
| 5 | El propietario reclama S/ 620.00 en tres rubros con prueba (daños S/ 380.00, limpieza S/ 120.00 y servicios S/ 120.00) | **S/ 6,092.00 vuelven al inquilino en la misma transacción.** Evento `Reclamo` | [273df64a…](https://stellar.expert/explorer/testnet/tx/273df64adeb9d02f3276969d741b6c580d87127058ea1b86e785d3852b086a5b) |
| 6 | El inquilino disputa el reclamo | Evento `Disputa` | [30b6785c…](https://stellar.expert/explorer/testnet/tx/30b6785c2affdf1228e228865b695251924dd4376eecbe245a52970d951e2a72) |
| 7 | El árbitro laudea S/ 300.00 para el propietario | S/ 300.00 al propietario y S/ 320.00 al inquilino. Evento `Cerrada` (motivo `Laudo`) con la huella del laudo | [37a74d7b…](https://stellar.expert/explorer/testnet/tx/37a74d7bf9e285313426fd5b3212820124b95b4d6caad5e3e702737581f94ddf) |

Según `obtener --id 1`, la garantía quedó cerrada con S/ 300.00 para el propietario y S/ 6,412.00 para el inquilino. Su campo `hash_cierre` guarda la huella del laudo, `721f428b…c338`, la misma que trae el evento `Cerrada`.

## Caso 2. Devolución automática

| # | Paso | Resultado | Transacción |
|---|---|---|---|
| 1 | El propietario crea la garantía N.º 2 | Evento `Creada` | [1e78b6be…](https://stellar.expert/explorer/testnet/tx/1e78b6bef82c367a60f76403d3c1fd35eec008bb86261dff6c08fea3297b8966) |
| 2 | El inquilino firma los términos y deposita S/ 6,712.00 | Evento `Depositada` | [94452c86…](https://stellar.expert/explorer/testnet/tx/94452c86c9bebecfa5da6cd298695cf2718c557b06a6ebd47bca6f6b37b17f21) |
| 3 | El inquilino propone la salida | Evento `SalidaPropuestaEv` | [0091d566…](https://stellar.expert/explorer/testnet/tx/0091d566ee49d5e741c7e5f17de5a5b9c4bbba1a49d815797cd82e9f6c7be5a4) |
| 4 | El propietario confirma la salida | Evento `Salida` | [47cc6c7c…](https://stellar.expert/explorer/testnet/tx/47cc6c7cced56d6974f5145315a74e2c1f24f301e846046e56377fa829e9afcf) |
| 5 | **El propietario no reclama.** Vencida la ventana de 180 segundos, **un tercero** (la cuenta del emisor, que no es parte) ejecuta `devolver_sin_reclamo` | **S/ 6,712.00 (el 100%) vuelven al inquilino.** Evento `Cerrada` (motivo `SinReclamo`) | [242b8ac2…](https://stellar.expert/explorer/testnet/tx/242b8ac2e63d3fe7d0cad69bd928c40603ffb77092156a940d420c394de9e06f) |

## Caso 3. Reclamo, disputa y acuerdo de conciliación

| # | Paso | Resultado | Transacción |
|---|---|---|---|
| 1 | El inquilino pide más PEN de prueba a la canilla | Evento `mint` | [3d3f8177…](https://stellar.expert/explorer/testnet/tx/3d3f8177fdf6873548265292488a303e9abd2c4b5d80d5a2b57e633f4bbd70f3) |
| 2 | El propietario crea la garantía N.º 3 | Evento `Creada` | [4443d54c…](https://stellar.expert/explorer/testnet/tx/4443d54c85f08e4a06152ab6f842d99c95732a35bfb93947b0a53e5308986361) |
| 3 | El inquilino firma los términos y deposita S/ 6,712.00 | Evento `Depositada` | [9dfad4a6…](https://stellar.expert/explorer/testnet/tx/9dfad4a69533b5efb2a5d68155728aaa49c872c3d3526865611eb56c7ce8f479) |
| 4 | El inquilino propone la salida | Evento `SalidaPropuestaEv` | [6ab12048…](https://stellar.expert/explorer/testnet/tx/6ab1204816f25b0c89b9265b87a35f3f2cbbe7232fc794a644302c23b413f240) |
| 5 | El propietario confirma la salida | Evento `Salida` | [a2bbddd2…](https://stellar.expert/explorer/testnet/tx/a2bbddd29beb7bd508e95187d3059e0e22aa7d0f984120b189b39bd4b74f7e1b) |
| 6 | El propietario reclama S/ 1,000.00 de renta impaga, con prueba | **S/ 5,712.00 vuelven al inquilino en el acto.** Evento `Reclamo` | [e064707f…](https://stellar.expert/explorer/testnet/tx/e064707f4d18d8cd647d8ab0ae4a3e6789708787413b509c9ac131afe345ce04) |
| 7 | El inquilino disputa | Evento `Disputa` | [a7271682…](https://stellar.expert/explorer/testnet/tx/a7271682ab3b82dfc0f446aef325b7014df45226b53b898321c3ff7485bc783c) |
| 8 | El inquilino propone **S/ 500.00 para el propietario**, con el hash del acta de conciliación | Evento `AcuerdoPropuesto` | [8d15fd3d…](https://stellar.expert/explorer/testnet/tx/8d15fd3d4495ba7f382f313214d89b88bd99a675a57d28cb0fa5b1178524433a) |
| 9 | El propietario acepta **el mismo monto y el mismo hash** | S/ 500.00 al propietario y S/ 500.00 al inquilino. Evento `Cerrada` (motivo `Acuerdo`) | [a9c1a28e…](https://stellar.expert/explorer/testnet/tx/a9c1a28e90cd0254808866753dc482b3cdfc3ec20d6c0892e47cdb0fa29d3a90) |

## Historial verificable
Después de los tres casos, cualquiera puede consultar `historial(cuenta)`.

| Cuenta | como_inquilino | como_dueno | devueltas_completas | con_reclamo | disputas |
|---|---|---|---|---|---|
| Inquilino | 3 | 0 | 1 | 0 | 2 |
| Propietario | 0 | 3 | 0 | 2 | 2 |

## Transacciones de preparación
La canilla, el SAC y el emisor del PEN de prueba se reutilizan de un despliegue anterior. El contrato de la garantía es nuevo, se desplegó con el wasm del release v0.2.0 y recibe en el constructor el SAC del PEN y el plazo mínimo.

| Qué | Transacción |
|---|---|
| Subida del wasm de la garantía | [f81c8996…](https://stellar.expert/explorer/testnet/tx/f81c8996b76f88bc791a4e7aea301a944e6d4d51fcc9260c6aa22fbbf32c4438) |
| Despliegue de la garantía (con el token y el plazo mínimo en el constructor) | [bc6cc1ca…](https://stellar.expert/explorer/testnet/tx/bc6cc1cad4e8bb5f0ae1a51413b00d1de819a1533d6ffd5b7cadab0b7abb9df3) |
| Líneas de confianza y PEN de prueba para las partes | [21e7dd0d…](https://stellar.expert/explorer/testnet/tx/21e7dd0df7f3db4fa249681af0b974f778583524e511051e11d47068daf4c317) |
