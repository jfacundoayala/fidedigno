# Evidencia en Testnet de la garantía de alquiler

| | |
|---|---|
| **Fecha** | 3/12/2026, hora de Lima |
| **Script** | [`scripts/garantia-testnet.sh`](../../scripts/garantia-testnet.sh), ejecutado con `bash scripts/contratos.sh script scripts/garantia-testnet.sh` |
| **Versión del contrato** | La revisada internamente y con herramientas (sin auditoría externa). El token queda fijo al desplegar, el inquilino firma los términos completos y quien acepta una propuesta firma los mismos valores |
| **Herramientas** | Rust 1.99.1 (imagen `rust:1.99.1`) y Stellar CLI 30.0.1, fijados en `scripts/contratos.sh` |
| **Datos** | Todo es sintético (cuentas, PEN y hashes de archivos de ejemplo) |

## Contratos y cuentas

| Qué | ID | Explorador |
|---|---|---|
| Contrato de la garantía | `CD5BLGT2WAZP2CLR42E4W7WT7NBHFKU5AVOKUULWGFQS6JLN4D4G5BTW` | [stellar.expert](https://stellar.expert/explorer/testnet/contract/CD5BLGT2WAZP2CLR42E4W7WT7NBHFKU5AVOKUULWGFQS6JLN4D4G5BTW) |
| SAC del PEN de prueba | `CAY3C6CMHGXCGRIBMOL7OFAGALTWRAIQXR7IODKSAVUS7L4MZPGVIDCZ` | [stellar.expert](https://stellar.expert/explorer/testnet/contract/CAY3C6CMHGXCGRIBMOL7OFAGALTWRAIQXR7IODKSAVUS7L4MZPGVIDCZ) |
| Canilla de PEN de prueba (admin del SAC) | `CDKJDZKAE3PDFQER6WH4X4JHE4RIOJVFI4QB4KPKWVROTBVO6ISEL7QD` | [stellar.expert](https://stellar.expert/explorer/testnet/contract/CDKJDZKAE3PDFQER6WH4X4JHE4RIOJVFI4QB4KPKWVROTBVO6ISEL7QD) |
| Emisor del PEN de prueba | `GB25IFHOLW3IIYW6UPJG7VKHCDPCCWMA27W2455JK5HVLUJPKE4HI4JF` | [stellar.expert](https://stellar.expert/explorer/testnet/account/GB25IFHOLW3IIYW6UPJG7VKHCDPCCWMA27W2455JK5HVLUJPKE4HI4JF) |
| Propietario | `GCL2VAK6DYWU7LJQMIGYMPRKNYITU2U2XXNUDXTXD4XY4OF6XQIPZXMJ` | [stellar.expert](https://stellar.expert/explorer/testnet/account/GCL2VAK6DYWU7LJQMIGYMPRKNYITU2U2XXNUDXTXD4XY4OF6XQIPZXMJ) |
| Inquilino | `GCUF24B2PIUPYINBEJWU73QLVEAD3MC3RETY4EPPQMIOMBE2LCDXOF5A` | [stellar.expert](https://stellar.expert/explorer/testnet/account/GCUF24B2PIUPYINBEJWU73QLVEAD3MC3RETY4EPPQMIOMBE2LCDXOF5A) |
| Árbitro | `GA6WU74MYMDAXDKSNYCPIPMZT2ZUTPL5JN7GOKSOHE7K5WTB6ZDWKNCU` | [stellar.expert](https://stellar.expert/explorer/testnet/account/GA6WU74MYMDAXDKSNYCPIPMZT2ZUTPL5JN7GOKSOHE7K5WTB6ZDWKNCU) |

### El código desplegado es el de este repositorio

El wasm de la garantía en la red tiene el hash `e2127028a13281733a997554e05428267a720ccb0dfcc7416ca46b323d9a5c98`, visible en la ficha del contrato en stellar.expert y en `https://api.stellar.expert/explorer/testnet/contract/CD5BLGT2WAZP2CLR42E4W7WT7NBHFKU5AVOKUULWGFQS6JLN4D4G5BTW`. Es idéntico al que devuelve `sha256sum wasm/fidedigno_garantia.wasm` después de `bash scripts/contratos.sh build` con las versiones fijadas. La verificación automática de código fuente de stellar.expert figura como "unverified" porque ese servicio no estaba disponible para contratos Soroban al 3/12/2026, así que la comparación se hace con el hash.

## Caso 1. Salida anticipada con dos firmas, reclamo con prueba, disputa y laudo

El propietario pide una garantía de dos rentas, S/ 6,712.00 con una renta de S/ 3,356.00. El contrato de alquiler termina dentro de un año.

| # | Paso | Resultado | Transacción |
|---|---|---|---|
| 1 | El propietario crea la garantía N.º 1 con el hash del contrato de alquiler y del acta de entrada | Evento `Creada` | [b6c2f8d6…](https://stellar.expert/explorer/testnet/tx/b6c2f8d6ae75600a68e8e803633fb9f031fd9442d724ca746f95eae71a0a1fd8) |
| 2 | El inquilino **firma los términos completos** (con la misma acta) y deposita S/ 6,712.00 | Transferencia al contrato y evento `Depositada` | [1db1fc5f…](https://stellar.expert/explorer/testnet/tx/1db1fc5f78d1d43c3ca9b76bb48c36a8dba00494cac7120aab9b69c98dc7f2f9) |
| 3 | El inquilino **propone** la salida anticipada con el acta de salida | Evento `SalidaPropuestaEv`. **Todavía no hay salida porque falta la otra firma** | [32ba9bdb…](https://stellar.expert/explorer/testnet/tx/32ba9bdb89e774c9e06cc765479850e174c98a58dfda33aaf525402f5913a349) |
| 4 | El propietario **confirma** la salida firmando el mismo hash de acta | Evento `Salida`. Empieza la ventana de reclamo | [9910ee27…](https://stellar.expert/explorer/testnet/tx/9910ee27c2948db513233baa92cee7f99aebe3dd282d41c08fd47c755c228a1d) |
| 5 | El propietario reclama S/ 620.00 en tres rubros con prueba (daños S/ 380.00, limpieza S/ 120.00 y servicios S/ 120.00) | **S/ 6,092.00 vuelven al inquilino en la misma transacción.** Evento `Reclamo` | [a43e139f…](https://stellar.expert/explorer/testnet/tx/a43e139f3c520ad54e879942349b702e8ebbc931c32989bce345ffd05f4b7db4) |
| 6 | El inquilino disputa el reclamo | Evento `Disputa` | [26100e02…](https://stellar.expert/explorer/testnet/tx/26100e02200e5c2c0cff0dbc8aeb5bdd0c2096c16fc2232a7d2aceb5d3742b78) |
| 7 | El árbitro laudea S/ 300.00 para el propietario | S/ 300.00 al propietario y S/ 320.00 al inquilino. Evento `Cerrada` (motivo `Laudo`) | [d3d586d8…](https://stellar.expert/explorer/testnet/tx/d3d586d85f9116decfcce1407b0ea9332491124c8b4f02d0f946baa3cdc1d03e) |

Según `obtener --id 1`, la garantía quedó cerrada con S/ 300.00 para el propietario y S/ 6,412.00 para el inquilino.

## Caso 2. Devolución automática

| # | Paso | Resultado | Transacción |
|---|---|---|---|
| 1 | El propietario crea la garantía N.º 2 | Evento `Creada` | [e9c6c1f8…](https://stellar.expert/explorer/testnet/tx/e9c6c1f8f5a7b301536b4f2658e7ba4034f4a3871280c5563113646244a054e4) |
| 2 | El inquilino firma los términos y deposita S/ 6,712.00 | Evento `Depositada` | [d69129c6…](https://stellar.expert/explorer/testnet/tx/d69129c68737599b1bd342ad64dafc177ed4412eb5ebcea7a2819c740f6f2557) |
| 3 | El inquilino propone la salida | Evento `SalidaPropuestaEv` | [ea4cbcf6…](https://stellar.expert/explorer/testnet/tx/ea4cbcf67f08bf3c121a9ddb448e222497cc2c4edabae7220140a77e9f06c2e4) |
| 4 | El propietario confirma la salida | Evento `Salida` | [5941d165…](https://stellar.expert/explorer/testnet/tx/5941d1652ca18fda0286b07829ed495f0c2881869d0e606ea9a4a14a47e8d041) |
| 5 | **El propietario no reclama.** Vencida la ventana de 180 segundos, **un tercero** (la cuenta del emisor, que no es parte) ejecuta `devolver_sin_reclamo` | **S/ 6,712.00 (el 100%) vuelven al inquilino.** Evento `Cerrada` (motivo `SinReclamo`) | [687a5e68…](https://stellar.expert/explorer/testnet/tx/687a5e68c2441a83159e8a6ffaefa2e5059dafe6a562ab341a262e4f1c22e746) |

## Caso 3. Reclamo, disputa y acuerdo de conciliación

| # | Paso | Resultado | Transacción |
|---|---|---|---|
| 1 | El inquilino pide más PEN de prueba a la canilla | Evento `mint` | [06552f5a…](https://stellar.expert/explorer/testnet/tx/06552f5ab8d9775deae46252670998e4e88fd5330d67bed25efd8898be682344) |
| 2 | El propietario crea la garantía N.º 3 | Evento `Creada` | [4d6aed2b…](https://stellar.expert/explorer/testnet/tx/4d6aed2b526216a85f6519ac68f1821f0ea94ec01f07480511af2101477bb8d2) |
| 3 | El inquilino firma los términos y deposita S/ 6,712.00 | Evento `Depositada` | [d7f8ec1e…](https://stellar.expert/explorer/testnet/tx/d7f8ec1e2b4acd26acbe0c36e7fb8c177be7a2fd4e4eeeb311178b9486c58374) |
| 4 | El inquilino propone la salida | Evento `SalidaPropuestaEv` | [34bc7b17…](https://stellar.expert/explorer/testnet/tx/34bc7b17be44ef759e705b4b77921445af6604b569da259dbed626dcf4448c09) |
| 5 | El propietario confirma la salida | Evento `Salida` | [b3991746…](https://stellar.expert/explorer/testnet/tx/b3991746f61c499d98c15562eb4f527b0eb4bac7849d9842ab2aa31ea49fcd0a) |
| 6 | El propietario reclama S/ 1,000.00 de renta impaga, con prueba | **S/ 5,712.00 vuelven al inquilino en el acto.** Evento `Reclamo` | [515b1118…](https://stellar.expert/explorer/testnet/tx/515b11185326d5040159946d26eb8ca98398aa54ca2a3dc22ffe5c5e934a5963) |
| 7 | El inquilino disputa | Evento `Disputa` | [192f2d47…](https://stellar.expert/explorer/testnet/tx/192f2d471a8f30c91e1f4abe986acb3d5e450f0d8672308b82bd4de860beb4ca) |
| 8 | El inquilino propone **S/ 500.00 para el propietario**, con el hash del acta de conciliación | Evento `AcuerdoPropuesto` | [99cbcc47…](https://stellar.expert/explorer/testnet/tx/99cbcc475211dda3f27acd17bafb48df2e333d0361b1a6c5783afa3d8ca56083) |
| 9 | El propietario acepta **el mismo monto y el mismo hash** | S/ 500.00 al propietario y S/ 500.00 al inquilino. Evento `Cerrada` (motivo `Acuerdo`) | [1d949ca5…](https://stellar.expert/explorer/testnet/tx/1d949ca51a5d481b56e700e7bcebb3e2e0e4f7c5dd4dbc7b7ebb15e4f37e53db) |

## Historial verificable
Después de los tres casos, cualquiera puede consultar `historial(cuenta)`.

| Cuenta | como_inquilino | como_dueno | devueltas_completas | con_reclamo | disputas |
|---|---|---|---|---|---|
| Inquilino | 3 | 0 | 1 | 0 | 2 |
| Propietario | 0 | 3 | 0 | 2 | 2 |

## Transacciones de preparación
La canilla, el SAC y el emisor del PEN de prueba se reutilizan de un despliegue anterior. El contrato de la garantía es nuevo y recibe el SAC del PEN en el constructor.

| Qué | Transacción |
|---|---|
| Subida del wasm de la garantía | [b951e77d…](https://stellar.expert/explorer/testnet/tx/b951e77d5279086baee65de65d222b888d6fe4195410e99421d1eb49eb4cc90f) |
| Despliegue de la garantía (con el token en el constructor) | [55693dec…](https://stellar.expert/explorer/testnet/tx/55693decc182c9208efb28e858fcda33b36d182eb7f2b230c6ce6250538afad2) |
| Líneas de confianza y PEN de prueba para las partes | [136caeaa…](https://stellar.expert/explorer/testnet/tx/136caeaa7aad8e44d6ecb70e0fd0103d11e42c32e7d72f5a14312c2c6cd8acf3) |
