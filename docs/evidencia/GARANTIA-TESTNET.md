# Evidencia en Testnet de la garantía de alquiler

| | |
|---|---|
| **Fecha** | 3/12/2026, hora de Lima |
| **Script** | [`scripts/garantia-testnet.sh`](../../scripts/garantia-testnet.sh), ejecutado con `bash scripts/contratos.sh script scripts/garantia-testnet.sh` |
| **Versión del contrato** | La revisada internamente y con herramientas (sin auditoría externa). El token queda fijo al desplegar, el inquilino firma los términos completos y quien acepta una propuesta firma los mismos valores |
| **Herramientas** | Rust 1.99.1 y Stellar CLI 30.0.1, fijados en `scripts/contratos.sh` y en el workflow de release |
| **Datos** | Todo es sintético (cuentas, PEN y hashes de archivos de ejemplo) |

## Contratos y cuentas

| Qué | ID | Explorador |
|---|---|---|
| Contrato de la garantía | `CA6TVDNF33U7BFLZWQNEFLJXAPBQ7HZWVTSDDBPYXBWWAIVNK7YEJLWR` | [stellar.expert](https://stellar.expert/explorer/testnet/contract/CA6TVDNF33U7BFLZWQNEFLJXAPBQ7HZWVTSDDBPYXBWWAIVNK7YEJLWR) |
| SAC del PEN de prueba | `CAY3C6CMHGXCGRIBMOL7OFAGALTWRAIQXR7IODKSAVUS7L4MZPGVIDCZ` | [stellar.expert](https://stellar.expert/explorer/testnet/contract/CAY3C6CMHGXCGRIBMOL7OFAGALTWRAIQXR7IODKSAVUS7L4MZPGVIDCZ) |
| Canilla de PEN de prueba (admin del SAC) | `CDKJDZKAE3PDFQER6WH4X4JHE4RIOJVFI4QB4KPKWVROTBVO6ISEL7QD` | [stellar.expert](https://stellar.expert/explorer/testnet/contract/CDKJDZKAE3PDFQER6WH4X4JHE4RIOJVFI4QB4KPKWVROTBVO6ISEL7QD) |
| Emisor del PEN de prueba | `GB25IFHOLW3IIYW6UPJG7VKHCDPCCWMA27W2455JK5HVLUJPKE4HI4JF` | [stellar.expert](https://stellar.expert/explorer/testnet/account/GB25IFHOLW3IIYW6UPJG7VKHCDPCCWMA27W2455JK5HVLUJPKE4HI4JF) |
| Propietario | `GCL2VAK6DYWU7LJQMIGYMPRKNYITU2U2XXNUDXTXD4XY4OF6XQIPZXMJ` | [stellar.expert](https://stellar.expert/explorer/testnet/account/GCL2VAK6DYWU7LJQMIGYMPRKNYITU2U2XXNUDXTXD4XY4OF6XQIPZXMJ) |
| Inquilino | `GCUF24B2PIUPYINBEJWU73QLVEAD3MC3RETY4EPPQMIOMBE2LCDXOF5A` | [stellar.expert](https://stellar.expert/explorer/testnet/account/GCUF24B2PIUPYINBEJWU73QLVEAD3MC3RETY4EPPQMIOMBE2LCDXOF5A) |
| Árbitro | `GA6WU74MYMDAXDKSNYCPIPMZT2ZUTPL5JN7GOKSOHE7K5WTB6ZDWKNCU` | [stellar.expert](https://stellar.expert/explorer/testnet/account/GA6WU74MYMDAXDKSNYCPIPMZT2ZUTPL5JN7GOKSOHE7K5WTB6ZDWKNCU) |

### El código desplegado es el de este repositorio

| Prueba | Resultado |
|---|---|
| Build atestado (SEP-55) | El workflow `.github/workflows/release.yml` compila el contrato en GitHub Actions, publica el [release v0.1.0](https://github.com/jfacundoayala/fidedigno/releases/tag/v0.1.0) y firma una atestación de origen. `gh attestation verify` la valida contra este repositorio |
| Hash del wasm | `4c5613ebb8d7360d646f7af61d4c2329c0c283e6d3f16350a4e972286e4be374` en el release, en la red y en la compilación local con `scripts/contratos.sh` |
| Stellar Lab | La [ficha del contrato](https://lab.stellar.org/r/testnet/contract/CA6TVDNF33U7BFLZWQNEFLJXAPBQ7HZWVTSDDBPYXBWWAIVNK7YEJLWR) muestra "Verified Build" y enlaza el código fuente `jfacundoayala/fidedigno` |
| stellar.expert | Recibió el aviso de verificación desde GitHub Actions (respuesta `{"ok":1}` en Testnet y mainnet). Al 3/12/2026 su ficha sigue en "unverified" porque ese servicio no está procesando validaciones por ahora, según la documentación de Stellar |

## Caso 1. Salida anticipada con dos firmas, reclamo con prueba, disputa y laudo

El propietario pide una garantía de dos rentas, S/ 6,712.00 con una renta de S/ 3,356.00. El contrato de alquiler termina dentro de un año.

| # | Paso | Resultado | Transacción |
|---|---|---|---|
| 1 | El propietario crea la garantía N.º 1 con el hash del contrato de alquiler y del acta de entrada | Evento `Creada` | [b65a6121…](https://stellar.expert/explorer/testnet/tx/b65a61215460065c8ddd8b1b699740f8e9236aa558ca754fb3371df4ae6e7717) |
| 2 | El inquilino **firma los términos completos** (con la misma acta) y deposita S/ 6,712.00 | Transferencia al contrato y evento `Depositada` | [db2aaeff…](https://stellar.expert/explorer/testnet/tx/db2aaeffbde4f9d6c8f8086f9ba1bb98a08e83f8337a3aca8db79b5c4ac48dd7) |
| 3 | El inquilino **propone** la salida anticipada con el acta de salida | Evento `SalidaPropuestaEv`. **Todavía no hay salida porque falta la otra firma** | [2fae3ffa…](https://stellar.expert/explorer/testnet/tx/2fae3ffa4fb6b608a61f49389ce99e7d0cae0d2c304149ae2f846feb0514b69c) |
| 4 | El propietario **confirma** la salida firmando el mismo hash de acta | Evento `Salida`. Empieza la ventana de reclamo | [b579355d…](https://stellar.expert/explorer/testnet/tx/b579355d3728f99e450dadc7df1027814b404ca1aa3478441975a7074b02c8fc) |
| 5 | El propietario reclama S/ 620.00 en tres rubros con prueba (daños S/ 380.00, limpieza S/ 120.00 y servicios S/ 120.00) | **S/ 6,092.00 vuelven al inquilino en la misma transacción.** Evento `Reclamo` | [5b13abda…](https://stellar.expert/explorer/testnet/tx/5b13abda9078f071885155df02b3491f7a439f4d9501340c058e7b651a8ab138) |
| 6 | El inquilino disputa el reclamo | Evento `Disputa` | [c73d045b…](https://stellar.expert/explorer/testnet/tx/c73d045b3cc41dd4ef2d3dd5d33454313c296ba690be90d8a6494ceb6e29f91e) |
| 7 | El árbitro laudea S/ 300.00 para el propietario | S/ 300.00 al propietario y S/ 320.00 al inquilino. Evento `Cerrada` (motivo `Laudo`) | [4237add4…](https://stellar.expert/explorer/testnet/tx/4237add4065d0a0e26eeaceda0c436abc6c76476db0243442232396761275067) |

Según `obtener --id 1`, la garantía quedó cerrada con S/ 300.00 para el propietario y S/ 6,412.00 para el inquilino.

## Caso 2. Devolución automática

| # | Paso | Resultado | Transacción |
|---|---|---|---|
| 1 | El propietario crea la garantía N.º 2 | Evento `Creada` | [ac654907…](https://stellar.expert/explorer/testnet/tx/ac65490717b66108f175351ff65dcbede797729a4841c41e16ec81411cbb3f54) |
| 2 | El inquilino firma los términos y deposita S/ 6,712.00 | Evento `Depositada` | [f29c1cb3…](https://stellar.expert/explorer/testnet/tx/f29c1cb37b2d7e9cb26c069b3b7a37bc32677876ed3056634eb9471cfc368690) |
| 3 | El inquilino propone la salida | Evento `SalidaPropuestaEv` | [f774100e…](https://stellar.expert/explorer/testnet/tx/f774100eca6e93a7ff5e70f99510042d26233edb8ba9e828a1a4ae96ffd4c9be) |
| 4 | El propietario confirma la salida | Evento `Salida` | [f6012198…](https://stellar.expert/explorer/testnet/tx/f601219812bbcdf81c64f627acf4124346b8f5d35efc132f9990f1b83eca177e) |
| 5 | **El propietario no reclama.** Vencida la ventana de 180 segundos, **un tercero** (la cuenta del emisor, que no es parte) ejecuta `devolver_sin_reclamo` | **S/ 6,712.00 (el 100%) vuelven al inquilino.** Evento `Cerrada` (motivo `SinReclamo`) | [9c7f17c4…](https://stellar.expert/explorer/testnet/tx/9c7f17c49bc190528bc4b24e3e2606fbb481cb3e35c7d001ef5ae65d88863254) |

## Caso 3. Reclamo, disputa y acuerdo de conciliación

| # | Paso | Resultado | Transacción |
|---|---|---|---|
| 1 | El inquilino pide más PEN de prueba a la canilla | Evento `mint` | [b8e13054…](https://stellar.expert/explorer/testnet/tx/b8e13054c95aa9009f796fb22bb313b56dd1ed7ad3298dcb8180b25892bbf2b0) |
| 2 | El propietario crea la garantía N.º 3 | Evento `Creada` | [1ff1cf42…](https://stellar.expert/explorer/testnet/tx/1ff1cf42ab8249af5a27e99ac5da6cbd0edb40813133fad36d425494d3a5b1fb) |
| 3 | El inquilino firma los términos y deposita S/ 6,712.00 | Evento `Depositada` | [8706010c…](https://stellar.expert/explorer/testnet/tx/8706010c65ddb81edfd443a02ba47f6b33eb3657d4e14e5905c85d11a7faf114) |
| 4 | El inquilino propone la salida | Evento `SalidaPropuestaEv` | [1535510c…](https://stellar.expert/explorer/testnet/tx/1535510c3565517a3bbef0118f0aa97b52225355dd5a5232a284746e65168672) |
| 5 | El propietario confirma la salida | Evento `Salida` | [3a73d2d3…](https://stellar.expert/explorer/testnet/tx/3a73d2d3f4341a767846f8335e75d94c3771791f60de0dad30338bd4ef7187ae) |
| 6 | El propietario reclama S/ 1,000.00 de renta impaga, con prueba | **S/ 5,712.00 vuelven al inquilino en el acto.** Evento `Reclamo` | [4a338dae…](https://stellar.expert/explorer/testnet/tx/4a338daeb48abe6b0f29296bb17efd6c6873562702d7191ddf21dbb3420f082f) |
| 7 | El inquilino disputa | Evento `Disputa` | [ec8634e8…](https://stellar.expert/explorer/testnet/tx/ec8634e8ea6d4b0fe06a1cbe90515608c1b335f95a96cd034567d41b03c4a993) |
| 8 | El inquilino propone **S/ 500.00 para el propietario**, con el hash del acta de conciliación | Evento `AcuerdoPropuesto` | [8a5c2cc7…](https://stellar.expert/explorer/testnet/tx/8a5c2cc789725c04fbe0bc0bd89bb7111724270b08e0166d4d8bb539c3151880) |
| 9 | El propietario acepta **el mismo monto y el mismo hash** | S/ 500.00 al propietario y S/ 500.00 al inquilino. Evento `Cerrada` (motivo `Acuerdo`) | [f9d678ff…](https://stellar.expert/explorer/testnet/tx/f9d678ff3342bdddd4e30e99810e7c4c683f67615261a809f73a99b5993b175e) |

## Historial verificable
Después de los tres casos, cualquiera puede consultar `historial(cuenta)`.

| Cuenta | como_inquilino | como_dueno | devueltas_completas | con_reclamo | disputas |
|---|---|---|---|---|---|
| Inquilino | 3 | 0 | 1 | 0 | 2 |
| Propietario | 0 | 3 | 0 | 2 | 2 |

## Transacciones de preparación
La canilla, el SAC y el emisor del PEN de prueba se reutilizan de un despliegue anterior. El contrato de la garantía es nuevo, se desplegó con el wasm del release v0.1.0 y recibe el SAC del PEN en el constructor.

| Qué | Transacción |
|---|---|
| Subida del wasm de la garantía | [9b61abd4…](https://stellar.expert/explorer/testnet/tx/9b61abd434abeab5363a83ba97f131820fec74f860de4e2544ca988a81f089eb) |
| Despliegue de la garantía (con el token en el constructor) | [7cf58db8…](https://stellar.expert/explorer/testnet/tx/7cf58db89825eb22922c63786198ffc6e5f380470b9730f95af2cb4eb7e7f79e) |
| Líneas de confianza y PEN de prueba para las partes | [7c7ab5d8…](https://stellar.expert/explorer/testnet/tx/7c7ab5d817231bd2606ee7bf5c0b35b59c53356429f38b0da92c8d3c05102714) |
