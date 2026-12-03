# Evidencia en Testnet: la garantía de alquiler

- **Fecha:** 4/12/2026 (hora de Lima).
- **Script:** [`scripts/garantia-testnet.sh`](../../scripts/garantia-testnet.sh), ejecutado con `bash scripts/contratos.sh script scripts/garantia-testnet.sh`.
- **Datos:** todo es sintético (cuentas de prueba, PEN de prueba y hashes de archivos de ejemplo).

## Contratos y cuentas

| Qué | ID | Explorador |
|---|---|---|
| Contrato de la garantía | `CDX6XEBO3EIU5VWOQH5C4AIQRHZ54FYCYJ3LQFLQCYJ3SQOENRZ7YBF7` | [stellar.expert](https://stellar.expert/explorer/testnet/contract/CDX6XEBO3EIU5VWOQH5C4AIQRHZ54FYCYJ3LQFLQCYJ3SQOENRZ7YBF7) |
| SAC del PEN de prueba | `CAY3C6CMHGXCGRIBMOL7OFAGALTWRAIQXR7IODKSAVUS7L4MZPGVIDCZ` | [stellar.expert](https://stellar.expert/explorer/testnet/contract/CAY3C6CMHGXCGRIBMOL7OFAGALTWRAIQXR7IODKSAVUS7L4MZPGVIDCZ) |
| Canilla de PEN de prueba (admin del SAC) | `CDKJDZKAE3PDFQER6WH4X4JHE4RIOJVFI4QB4KPKWVROTBVO6ISEL7QD` | [stellar.expert](https://stellar.expert/explorer/testnet/contract/CDKJDZKAE3PDFQER6WH4X4JHE4RIOJVFI4QB4KPKWVROTBVO6ISEL7QD) |
| Emisor del PEN de prueba | `GB25IFHOLW3IIYW6UPJG7VKHCDPCCWMA27W2455JK5HVLUJPKE4HI4JF` | [stellar.expert](https://stellar.expert/explorer/testnet/account/GB25IFHOLW3IIYW6UPJG7VKHCDPCCWMA27W2455JK5HVLUJPKE4HI4JF) |
| Dueño | `GCL2VAK6DYWU7LJQMIGYMPRKNYITU2U2XXNUDXTXD4XY4OF6XQIPZXMJ` | [stellar.expert](https://stellar.expert/explorer/testnet/account/GCL2VAK6DYWU7LJQMIGYMPRKNYITU2U2XXNUDXTXD4XY4OF6XQIPZXMJ) |
| Inquilino | `GCUF24B2PIUPYINBEJWU73QLVEAD3MC3RETY4EPPQMIOMBE2LCDXOF5A` | [stellar.expert](https://stellar.expert/explorer/testnet/account/GCUF24B2PIUPYINBEJWU73QLVEAD3MC3RETY4EPPQMIOMBE2LCDXOF5A) |
| Árbitro | `GA6WU74MYMDAXDKSNYCPIPMZT2ZUTPL5JN7GOKSOHE7K5WTB6ZDWKNCU` | [stellar.expert](https://stellar.expert/explorer/testnet/account/GA6WU74MYMDAXDKSNYCPIPMZT2ZUTPL5JN7GOKSOHE7K5WTB6ZDWKNCU) |

**El código desplegado es el de este repositorio:**
- el wasm de la garantía en la red tiene el hash `9e0a998c1a3673118a5161746beb5f84253dafd6f50e75125607d184356c66f8`;
- es el mismo que da `bash scripts/contratos.sh build` en `wasm/fidedigno_garantia.wasm`.

## El caso completo, paso a paso
El dueño pide una garantía de 2 rentas: S/ 6.712, con una renta de S/ 3.356.

| # | Paso | Resultado | Transacción |
|---|---|---|---|
| 1 | El dueño crea la garantía N.º 1 con el hash del contrato de alquiler y del acta de entrada | Evento `Creada` | [59b68a30…](https://stellar.expert/explorer/testnet/tx/59b68a30b2ce894e069598d6357ed37d138e7259c381c76b40bba7ef4686eaa6) |
| 2 | El inquilino confirma la misma acta y deposita S/ 6.712 | Transferencia al contrato y evento `Depositada` | [c2eb0d30…](https://stellar.expert/explorer/testnet/tx/c2eb0d30c50379712dc1aafc52a40f14d455adc6ee6aeff8f5f43b450e3eaf77) |
| 3 | El inquilino registra la salida con el acta de salida | Evento `Salida`. Empieza la ventana de reclamo | [22a75a6e…](https://stellar.expert/explorer/testnet/tx/22a75a6e33d027c3f7088e6de92709d2ffbcd0e440ed258d25a1e047bae1558a) |
| 4 | El dueño reclama S/ 620 en 3 rubros con prueba: daños S/ 380, limpieza S/ 120 y servicios S/ 120 | **S/ 6.092 vuelven al inquilino en la misma transacción.** Evento `Reclamo` | [97052cfb…](https://stellar.expert/explorer/testnet/tx/97052cfb2e27ff570f344505b7086ba3ba78bffa35f62d987ed3cdb24ef651ea) |
| 5 | El inquilino disputa el reclamo | Evento `Disputa` | [199ecbda…](https://stellar.expert/explorer/testnet/tx/199ecbda63cdedcd08bba444bc445f4ce70046d038c46290e8dd26883ee4bb09) |
| 6 | El árbitro laudea S/ 300 para el dueño | S/ 300 al dueño y S/ 320 al inquilino. Evento `Cerrada` (motivo `Laudo`) | [c344ca03…](https://stellar.expert/explorer/testnet/tx/c344ca035b6337ceac1fa6352a3e79a51ffb1c4247224d888f089ddd24dc844e) |

**Estado final** (`obtener --id 1`):
- `estado: Cerrada`, `saldo: 0`;
- `pagado_dueno`: S/ 300;
- `devuelto_inquilino`: S/ 6.412.

## Transacciones de preparación

| Qué | Transacción |
|---|---|
| Subida del wasm de la canilla | [b0b11638…](https://stellar.expert/explorer/testnet/tx/b0b116382abbba77dcc030b457a160bfe18a1f2f74fadaa23b4059a2910838a1) |
| Despliegue de la canilla | [970fd9f3…](https://stellar.expert/explorer/testnet/tx/970fd9f346673ea7e2a2ae682604374703a13189b579fc5c532313d05857165e) |
| `set_admin` del SAC a la canilla | [7b0a3f7c…](https://stellar.expert/explorer/testnet/tx/7b0a3f7c2ac23460a288466b9f9719c96a6221fa57e26bcfaa3458a44fd7dfc7) |
| Subida del wasm de la garantía | [5cd4d5e1…](https://stellar.expert/explorer/testnet/tx/5cd4d5e1cbdb7bbaf05f20bce8e6f4cf32a7075317a4a6d19c33ade55aa8aab3) |
| Despliegue de la garantía | [8a4c3b0e…](https://stellar.expert/explorer/testnet/tx/8a4c3b0e6b8520eb2c876eb251066626cded6f903a454d14e9aeefb8227726be) |
| El inquilino pide 10.000 PEN de prueba a la canilla | [19ac7019…](https://stellar.expert/explorer/testnet/tx/19ac7019eaf514660176210129e3768abc9340114cf51d24c53f52b68ec24176) |
