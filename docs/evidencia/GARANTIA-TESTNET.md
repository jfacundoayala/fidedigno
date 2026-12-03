# Evidencia en Testnet: la garantía de alquiler

- **Fecha:** 3/12/2026 (hora de Lima).
- **Script:** [`scripts/garantia-testnet.sh`](../../scripts/garantia-testnet.sh), ejecutado con `bash scripts/contratos.sh script scripts/garantia-testnet.sh`.
- **Datos:** todo es sintético (cuentas de prueba, PEN de prueba y hashes de archivos de ejemplo).

## Contratos y cuentas

| Qué | ID | Explorador |
|---|---|---|
| Contrato de la garantía | `CBCM35I5KHBO5QJNWQVAHCULVOCO6XIAGV4LVIC2A3MTNY7KBS2OF2K5` | [stellar.expert](https://stellar.expert/explorer/testnet/contract/CBCM35I5KHBO5QJNWQVAHCULVOCO6XIAGV4LVIC2A3MTNY7KBS2OF2K5) |
| SAC del PEN de prueba | `CAY3C6CMHGXCGRIBMOL7OFAGALTWRAIQXR7IODKSAVUS7L4MZPGVIDCZ` | [stellar.expert](https://stellar.expert/explorer/testnet/contract/CAY3C6CMHGXCGRIBMOL7OFAGALTWRAIQXR7IODKSAVUS7L4MZPGVIDCZ) |
| Canilla de PEN de prueba (admin del SAC) | `CDKJDZKAE3PDFQER6WH4X4JHE4RIOJVFI4QB4KPKWVROTBVO6ISEL7QD` | [stellar.expert](https://stellar.expert/explorer/testnet/contract/CDKJDZKAE3PDFQER6WH4X4JHE4RIOJVFI4QB4KPKWVROTBVO6ISEL7QD) |
| Emisor del PEN de prueba | `GB25IFHOLW3IIYW6UPJG7VKHCDPCCWMA27W2455JK5HVLUJPKE4HI4JF` | [stellar.expert](https://stellar.expert/explorer/testnet/account/GB25IFHOLW3IIYW6UPJG7VKHCDPCCWMA27W2455JK5HVLUJPKE4HI4JF) |
| Dueño | `GCL2VAK6DYWU7LJQMIGYMPRKNYITU2U2XXNUDXTXD4XY4OF6XQIPZXMJ` | [stellar.expert](https://stellar.expert/explorer/testnet/account/GCL2VAK6DYWU7LJQMIGYMPRKNYITU2U2XXNUDXTXD4XY4OF6XQIPZXMJ) |
| Inquilino | `GCUF24B2PIUPYINBEJWU73QLVEAD3MC3RETY4EPPQMIOMBE2LCDXOF5A` | [stellar.expert](https://stellar.expert/explorer/testnet/account/GCUF24B2PIUPYINBEJWU73QLVEAD3MC3RETY4EPPQMIOMBE2LCDXOF5A) |
| Árbitro | `GA6WU74MYMDAXDKSNYCPIPMZT2ZUTPL5JN7GOKSOHE7K5WTB6ZDWKNCU` | [stellar.expert](https://stellar.expert/explorer/testnet/account/GA6WU74MYMDAXDKSNYCPIPMZT2ZUTPL5JN7GOKSOHE7K5WTB6ZDWKNCU) |

**El código desplegado es el de este repositorio:**
- el wasm de la garantía en la red tiene el hash `f00ac9ecab4d6d9c6a3607f46913613a71fd5bb0d64ad018338706beab6fccf6` (lo muestra stellar.expert en la ficha del contrato);
- es el mismo que da `sha256sum wasm/fidedigno_garantia.wasm` después de `bash scripts/contratos.sh build`.

## Caso 1: salida anticipada con las dos firmas, reclamo con prueba, disputa y laudo
El dueño pide una garantía de 2 rentas: S/ 6.712, con una renta de S/ 3.356. El contrato de alquiler termina dentro de un año.

| # | Paso | Resultado | Transacción |
|---|---|---|---|
| 1 | El dueño crea la garantía N.º 1 con el hash del contrato de alquiler y del acta de entrada | Evento `Creada` | [8b4bdc5c…](https://stellar.expert/explorer/testnet/tx/8b4bdc5cb8d67b556786b2ee9365bce2c4f71546e86342507fb6c0266fcd5da2) |
| 2 | El inquilino confirma la misma acta y deposita S/ 6.712 | Transferencia al contrato y evento `Depositada` | [8a0a1384…](https://stellar.expert/explorer/testnet/tx/8a0a138461e5689c0b8315dd6b9a14d9a2484ccaf71e6873ec9e6070efe76d79) |
| 3 | El inquilino **propone** la salida anticipada con el acta de salida | Evento `SalidaPropuestaEv`. **Todavía no hay salida: falta la otra firma** | [ce489b7b…](https://stellar.expert/explorer/testnet/tx/ce489b7b010ffe5574c37b65f0d0583efd1eff8d16813d83fa5708a54996013e) |
| 4 | El dueño **confirma** la salida y firma la misma acta | Evento `Salida`. Empieza la ventana de reclamo | [7bfead16…](https://stellar.expert/explorer/testnet/tx/7bfead16332f0dec095a28f7d7ca9a386a86e79aedd1c682a0f3a9100c5c987d) |
| 5 | El dueño reclama S/ 620 en 3 rubros con prueba: daños S/ 380, limpieza S/ 120 y servicios S/ 120 | **S/ 6.092 vuelven al inquilino en la misma transacción.** Evento `Reclamo` | [6dcfbe9f…](https://stellar.expert/explorer/testnet/tx/6dcfbe9f66f230a86136004891a1ade92e51f008dc35a0b58d400ca528518d8a) |
| 6 | El inquilino disputa el reclamo | Evento `Disputa` | [4ad46765…](https://stellar.expert/explorer/testnet/tx/4ad467659aa4ad88e6ac6b11cb9852469b1f32e0780003dcfac6040900bd57c1) |
| 7 | El árbitro laudea S/ 300 para el dueño | S/ 300 al dueño y S/ 320 al inquilino. Evento `Cerrada` (motivo `Laudo`) | [5e6c2f26…](https://stellar.expert/explorer/testnet/tx/5e6c2f26de9249a5228a4ccb953dd32044b1732d77cfbabe8a22f25b1f78bfa5) |

**Estado final** (`obtener --id 1`): `estado: Cerrada`, `saldo: 0`, `pagado_dueno`: S/ 300, `devuelto_inquilino`: S/ 6.412.

## Caso 2: "vuelve sola"

| # | Paso | Resultado | Transacción |
|---|---|---|---|
| 1 | El dueño crea la garantía N.º 2 | Evento `Creada` | [1a5ee667…](https://stellar.expert/explorer/testnet/tx/1a5ee667e7a5be9f0eef4cffd924d5ee10a0a41b493a7622c7466f307f981628) |
| 2 | El inquilino deposita S/ 6.712 | Evento `Depositada` | [154380b4…](https://stellar.expert/explorer/testnet/tx/154380b41d34052722617a7d5dca731442a5d42939fb3f60c2ba2cb5fa33e107) |
| 3 | El inquilino propone la salida | Evento `SalidaPropuestaEv` | [544cc929…](https://stellar.expert/explorer/testnet/tx/544cc92912a08986f484052dbdb1b3cb3b5a38f6298d79fd94fa2a66eaa6cb14) |
| 4 | El dueño confirma la salida | Evento `Salida` | [b055732e…](https://stellar.expert/explorer/testnet/tx/b055732e145d38547b468c7f34f3ecf72eb5153df4cf166f27bd5d8ea5bbfc56) |
| 5 | **El dueño no reclama.** Vencida la ventana de 180 segundos, **un tercero** (la cuenta del emisor, que no es parte) ejecuta `devolver_sin_reclamo` | **S/ 6.712 (el 100%) vuelven al inquilino.** Evento `Cerrada` (motivo `SinReclamo`) | [241c560a…](https://stellar.expert/explorer/testnet/tx/241c560a0a902abe320afbc0163f36db8d79e775334a3f8645691069f6ba8491) |

## Historial verificable
Después de los dos casos, cualquiera puede consultar `historial(cuenta)`:

| Cuenta | como_inquilino | como_dueno | devueltas_completas | con_reclamo | disputas |
|---|---|---|---|---|---|
| Inquilino | 2 | 0 | 1 | 0 | 1 |
| Dueño | 0 | 2 | 0 | 1 | 1 |

## Transacciones de preparación
La canilla, el SAC y el emisor del PEN de prueba se reutilizan de un despliegue anterior del mismo día. El contrato de la garantía es nuevo.

| Qué | Transacción |
|---|---|
| Subida del wasm de la garantía | [daa5eff9…](https://stellar.expert/explorer/testnet/tx/daa5eff95fb2eef6f134abf51b85d826356b4eb867dd4024d59d63c4cb8694f7) |
| Despliegue de la garantía | [382bb6d6…](https://stellar.expert/explorer/testnet/tx/382bb6d695e0f1b3d845ec8075018ca4ff426bc3649584f0ba38da3dcb2ab2c3) |
| El inquilino pide 10.000 PEN de prueba a la canilla | [7346a78d…](https://stellar.expert/explorer/testnet/tx/7346a78d61c0df8b0356695ce220008600601ceb44f48fbf6873c412e75a4abc) |
