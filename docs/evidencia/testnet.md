# Evidencia en Testnet de la garantía de alquiler

| | |
|---|---|
| **Fecha** | 3/12/2026, hora de Lima (versión 0.4.0) |
| **Script** | [`scripts/garantia-testnet.sh`](../../scripts/garantia-testnet.sh), ejecutado con `bash scripts/contratos.sh script scripts/garantia-testnet.sh` |
| **Versión del contrato** | 0.4.0, revisada internamente y con herramientas (sin auditoría externa). El token y el plazo mínimo quedan fijos al desplegar (120 segundos en Testnet), el inquilino firma los términos completos, quien acepta una propuesta firma los mismos valores la huella del laudo o del acta queda guardada, las propuestas vencen y toda oferta de acuerdo abre la disputa. Incluye las correcciones de la auditoría de Devin |
| **Herramientas** | Workflow oficial de stellar.expert (`stellar-expert/soroban-build-workflow`) con Stellar CLI 28.1.0, Rust estable 1.100.1 y soroban-sdk 28.0.0 |
| **Datos** | Todo es sintético (cuentas, PEN y hashes de archivos de ejemplo) |

## Contratos y cuentas

| Qué | ID | Explorador |
|---|---|---|
| Contrato de la garantía | `CCYHYD6MZ52SONJJWAAXZGETMHC3JQVPEXAQDT6JCQCQMQJLBWURKIFC` | [stellar.expert](https://stellar.expert/explorer/testnet/contract/CCYHYD6MZ52SONJJWAAXZGETMHC3JQVPEXAQDT6JCQCQMQJLBWURKIFC) |
| SAC del PEN de prueba | `CAY3C6CMHGXCGRIBMOL7OFAGALTWRAIQXR7IODKSAVUS7L4MZPGVIDCZ` | [stellar.expert](https://stellar.expert/explorer/testnet/contract/CAY3C6CMHGXCGRIBMOL7OFAGALTWRAIQXR7IODKSAVUS7L4MZPGVIDCZ) |
| Canilla de PEN de prueba (admin del SAC) | `CDKJDZKAE3PDFQER6WH4X4JHE4RIOJVFI4QB4KPKWVROTBVO6ISEL7QD` | [stellar.expert](https://stellar.expert/explorer/testnet/contract/CDKJDZKAE3PDFQER6WH4X4JHE4RIOJVFI4QB4KPKWVROTBVO6ISEL7QD) |
| Emisor del PEN de prueba | `GB25IFHOLW3IIYW6UPJG7VKHCDPCCWMA27W2455JK5HVLUJPKE4HI4JF` | [stellar.expert](https://stellar.expert/explorer/testnet/account/GB25IFHOLW3IIYW6UPJG7VKHCDPCCWMA27W2455JK5HVLUJPKE4HI4JF) |
| Propietario | `GCL2VAK6DYWU7LJQMIGYMPRKNYITU2U2XXNUDXTXD4XY4OF6XQIPZXMJ` | [stellar.expert](https://stellar.expert/explorer/testnet/account/GCL2VAK6DYWU7LJQMIGYMPRKNYITU2U2XXNUDXTXD4XY4OF6XQIPZXMJ) |
| Inquilino | `GCUF24B2PIUPYINBEJWU73QLVEAD3MC3RETY4EPPQMIOMBE2LCDXOF5A` | [stellar.expert](https://stellar.expert/explorer/testnet/account/GCUF24B2PIUPYINBEJWU73QLVEAD3MC3RETY4EPPQMIOMBE2LCDXOF5A) |
| Árbitro | `GA6WU74MYMDAXDKSNYCPIPMZT2ZUTPL5JN7GOKSOHE7K5WTB6ZDWKNCU` | [stellar.expert](https://stellar.expert/explorer/testnet/account/GA6WU74MYMDAXDKSNYCPIPMZT2ZUTPL5JN7GOKSOHE7K5WTB6ZDWKNCU) |

### El código desplegado es el de este repositorio

| Prueba | Resultado |
|---|---|
| Build atestado (SEP-55) | El workflow `.github/workflows/release.yml` llama al workflow oficial de stellar.expert, que compila en GitHub Actions, publica el [release v0.4.0](https://github.com/jfacundoayala/fidedigno/releases/tag/v0.4.0_fidedigno-garantia_cli28.1.0) y firma la atestación. `gh attestation verify <wasm> --repo jfacundoayala/fidedigno --signer-repo stellar-expert/soroban-build-workflow` la valida |
| Hash del wasm | `5d8c333fbd18327d36348278a30d3178ff1b4a33152cf0248f38229d2f8ecd50` en el release y en la red. Una compilación local con otra versión de Rust da otro hash, por eso la prueba de origen es la atestación |
| Stellar Lab | La [ficha del contrato](https://lab.stellar.org/r/testnet/contract/CCYHYD6MZ52SONJJWAAXZGETMHC3JQVPEXAQDT6JCQCQMQJLBWURKIFC) muestra "Verified Build" y enlaza el código fuente `jfacundoayala/fidedigno` |
| stellar.expert | La [ficha del contrato](https://stellar.expert/explorer/testnet/contract/CCYHYD6MZ52SONJJWAAXZGETMHC3JQVPEXAQDT6JCQCQMQJLBWURKIFC) lo marca como código verificado, con enlace al repositorio y al commit `2d21d9e` |

## Caso 1. Salida anticipada con dos firmas, reclamo con prueba, disputa y laudo

El propietario pide una garantía de dos rentas, S/ 6,712.00 con una renta de S/ 3,356.00. El contrato de alquiler termina dentro de un año.

| # | Paso | Resultado | Transacción |
|---|---|---|---|
| 1 | El propietario crea la garantía N.º 1 con el hash del contrato de alquiler y del acta de entrada | Evento `Creada` | [337e1dc3…](https://stellar.expert/explorer/testnet/tx/337e1dc32da5232e271d30e916bb1a4f9e5b5c918e67e03c1e8fa001205e2615) |
| 2 | El inquilino **firma los términos completos** (con la misma acta) y deposita S/ 6,712.00 | Transferencia al contrato y evento `Depositada` | [fbeada19…](https://stellar.expert/explorer/testnet/tx/fbeada1977c701d657695716a0c39271ba5d706fd64191391b6697a003d9387b) |
| 3 | El inquilino **propone** la salida anticipada con el acta de salida | Evento `SalidaPropuestaEv`. **Todavía no hay salida porque falta la otra firma** | [efe25b66…](https://stellar.expert/explorer/testnet/tx/efe25b66a056aa7f4fb07df536ae6096b3b42dba5e88892970f436318ef28b05) |
| 4 | El propietario **confirma** la salida firmando el mismo hash de acta | Evento `Salida`. Empieza la ventana de reclamo | [fba86861…](https://stellar.expert/explorer/testnet/tx/fba8686165878602584584bb821195737b4a733249f688c2c741559e39c4ed0c) |
| 5 | El propietario reclama S/ 620.00 en tres rubros con prueba (daños S/ 380.00, limpieza S/ 120.00 y servicios S/ 120.00) | **S/ 6,092.00 vuelven al inquilino en la misma transacción.** Evento `Reclamo` | [129fc1d3…](https://stellar.expert/explorer/testnet/tx/129fc1d3e9808b36c0564471e7699bea83489b62ecb3b4a42872e30ccb827c5d) |
| 6 | El inquilino disputa el reclamo | Evento `Disputa` | [6ab56d68…](https://stellar.expert/explorer/testnet/tx/6ab56d68b61c19d7ac18a43cfca43650d090bc0aa76f0abd40406c6eb58c6eb3) |
| 7 | El árbitro laudea S/ 300.00 para el propietario | S/ 300.00 al propietario y S/ 320.00 al inquilino. Evento `Cerrada` (motivo `Laudo`) con la huella del laudo | [126d86c0…](https://stellar.expert/explorer/testnet/tx/126d86c092bf5d129d5c4b35e2f13d802b22503ede36eb76e75bdb9852467bff) |

Según `obtener --id 1`, la garantía quedó cerrada con S/ 300.00 para el propietario y S/ 6,412.00 para el inquilino. Su campo `hash_cierre` guarda la huella del laudo, `721f428b…c338`, la misma que trae el evento `Cerrada`.

## Caso 2. Devolución automática

| # | Paso | Resultado | Transacción |
|---|---|---|---|
| 1 | El propietario crea la garantía N.º 2 | Evento `Creada` | [a3d1334d…](https://stellar.expert/explorer/testnet/tx/a3d1334d2f499e02a79196efec25da2b970e91bab4f87aa00da1163a3d7ef1e9) |
| 2 | El inquilino firma los términos y deposita S/ 6,712.00 | Evento `Depositada` | [bbcd8159…](https://stellar.expert/explorer/testnet/tx/bbcd8159cff6a6071b2de73a48d8b8e0f5b2e7171c09c9004c12435bd7ed7102) |
| 3 | El inquilino propone la salida | Evento `SalidaPropuestaEv` | [053410d6…](https://stellar.expert/explorer/testnet/tx/053410d607817ff09f5a199e7de03eacd1c6f03630de492cf27dd4beffdc52f1) |
| 4 | El propietario confirma la salida | Evento `Salida` | [f55481de…](https://stellar.expert/explorer/testnet/tx/f55481dee854ab140824e211eb9969328c991b819949739784b1d39007530484) |
| 5 | **El propietario no reclama.** Vencida la ventana de 180 segundos, **un tercero** (la cuenta del emisor, que no es parte) ejecuta `devolver_sin_reclamo` | **S/ 6,712.00 (el 100%) vuelven al inquilino.** Evento `Cerrada` (motivo `SinReclamo`) | [22c6401b…](https://stellar.expert/explorer/testnet/tx/22c6401bd064cc8d37614dafce7b93e7f51a8154e7c9562648fec61f12d6c5f9) |

## Caso 3. Reclamo, disputa y acuerdo de conciliación

| # | Paso | Resultado | Transacción |
|---|---|---|---|
| 1 | El inquilino pide más PEN de prueba a la canilla | Evento `mint` | [d671635d…](https://stellar.expert/explorer/testnet/tx/d671635df8eed18c5bfc61d9cf21ab7a5f9857d9b068f02d253169186c20a672) |
| 2 | El propietario crea la garantía N.º 3 | Evento `Creada` | [23e2083d…](https://stellar.expert/explorer/testnet/tx/23e2083dca0cf6a8c5dba919ceccbc3cf360935bf1c584e9cad56b7ccbfe63b8) |
| 3 | El inquilino firma los términos y deposita S/ 6,712.00 | Evento `Depositada` | [f98a207f…](https://stellar.expert/explorer/testnet/tx/f98a207f3cb8a646034f0c6277a16174eeffb3318d6bad8efc8d4913ded155b8) |
| 4 | El inquilino propone la salida | Evento `SalidaPropuestaEv` | [93d59be8…](https://stellar.expert/explorer/testnet/tx/93d59be89575a9b8d3e3cdc2d283255816f9bb6c43aa3c2d9377a575676506be) |
| 5 | El propietario confirma la salida | Evento `Salida` | [c5bd9300…](https://stellar.expert/explorer/testnet/tx/c5bd93002c5819644b81769de22f2c1bedd2df0e459f87a9e09e36f12e34978d) |
| 6 | El propietario reclama S/ 1,000.00 de renta impaga, con prueba | **S/ 5,712.00 vuelven al inquilino en el acto.** Evento `Reclamo` | [714dd722…](https://stellar.expert/explorer/testnet/tx/714dd722526414156e0b60a2f1062c239e2bd2904d5d1dfc2f2be75d76b07561) |
| 7 | El inquilino disputa | Evento `Disputa` | [8ed4e157…](https://stellar.expert/explorer/testnet/tx/8ed4e157acc09ee394192008735733f28f352865b352b40c319261592e9818c1) |
| 8 | El inquilino propone **S/ 500.00 para el propietario**, con el hash del acta de conciliación | Evento `AcuerdoPropuesto` | [c4c5af25…](https://stellar.expert/explorer/testnet/tx/c4c5af253d809380455bf12ccd45ecf60390a54f5378a51c545a4c04bbd6481c) |
| 9 | El propietario acepta **el mismo monto y el mismo hash** | S/ 500.00 al propietario y S/ 500.00 al inquilino. Evento `Cerrada` (motivo `Acuerdo`) | [50c2c2c5…](https://stellar.expert/explorer/testnet/tx/50c2c2c589bc8a8fab389b26e50288a0db326bb223ec277d719136d02dedf3d8) |

## Historial verificable
Después de los tres casos, cualquiera puede consultar `historial(cuenta)`.

| Cuenta | como_inquilino | como_dueno | devueltas_completas | con_reclamo | disputas |
|---|---|---|---|---|---|
| Inquilino | 3 | 0 | 1 | 0 | 2 |
| Propietario | 0 | 3 | 0 | 2 | 2 |

## Transacciones de preparación
La canilla, el SAC y el emisor del PEN de prueba se reutilizan de un despliegue anterior. El contrato de la garantía es nuevo, se desplegó con el wasm del release v0.4.0 y recibe en el constructor el SAC del PEN y el plazo mínimo.

| Qué | Transacción |
|---|---|
| Subida del wasm de la garantía | [e7a5139f…](https://stellar.expert/explorer/testnet/tx/e7a5139f7e02f8a4eeab7252351c4be2032c0c6e2f3ed47f3689083bdb3cbdf2) |
| Despliegue de la garantía (con el token y el plazo mínimo en el constructor) | [c98c8d53…](https://stellar.expert/explorer/testnet/tx/c98c8d53a9108303451289ec32ecd410d16021b374bec70c03d0e9d9c3f03280) |
| Líneas de confianza y PEN de prueba para las partes | [1d75b2c8…](https://stellar.expert/explorer/testnet/tx/1d75b2c88bf56edaf74651f1b90a5816c276c0ffba7c9136141c185dd0f93b4a) |
