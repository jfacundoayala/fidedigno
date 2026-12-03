# Evidencia en Stellar Testnet

Corrida del 26/11/2026 con [`scripts/demo-testnet.sh`](../../scripts/demo-testnet.sh). Usa cuentas de prueba, XLM de Testnet y datos sintéticos.

## Contratos
| Contrato | ID | Hash del wasm |
|---|---|---|
| Verificación | [`CBHRZ6DBDJNG2T2D2DZCU2BLFI5664DWG5OAI5M33HUVEDO2CC6VNMBM`](https://stellar.expert/explorer/testnet/contract/CBHRZ6DBDJNG2T2D2DZCU2BLFI5664DWG5OAI5M33HUVEDO2CC6VNMBM) | `5f752146285bd26d15da65e6e9cf9b37cc5abf7f3b6fd0102dc3f29e988534e9` |
| Escrow de ejemplo | [`CDHNNZMIFBYIIPCIRQVD4WC3BRWH6AMU5LHWPBXDM45JM7RJHYBAST3G`](https://stellar.expert/explorer/testnet/contract/CDHNNZMIFBYIIPCIRQVD4WC3BRWH6AMU5LHWPBXDM45JM7RJHYBAST3G) | `c08f1ce2c0bbc2e02f31924324055d0f47dd5ef153cb01c18b45ef7cf486f982` |

Token de las fianzas y del pago: XLM nativo (`CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`).

## Cuentas de prueba
| Rol | Cuenta |
|---|---|
| Admin | `GCJ24M745K64LRZOQYHKEFDZPTCVKPKO4FBW2GJYNBO5VMN342NBL5MZ` |
| Emisor y beneficiario del escrow | `GBOGRXOG7WAUPHOGFD5Z2UDDXHBQOLY3E2UHTHYFJZMUV6SIQKDEBUOF` |
| Verificador | `GAYHTB2CQATH7LSA676CTXMAFJQPCIFK3N4LF2UJTQ5I4DBOLPRKVKIQ` |
| Pagador del escrow | `GCSHL3XQP3VYXOEUODCGC52SV6VASCSZTPXPWLQGF3GA63XIB74WRPGU` |

## Parámetros de la corrida
| Parámetro | Valor |
|---|---|
| Nivel de riesgo | Medio (ICE mínimo 0,80; k = 2; captura firmada obligatoria) |
| Plazo de disputa | 60 segundos (valor de demostración) |
| Monto del hito | 10 XLM |
| ICE enviado | 0,9677 |
| Huella de la evidencia | `584937c9572edbe443fbd82e7c1dcb9538a4dadefba919556aebdaf4c3ad093c` |
| Ancla | Ledger 5929887 |
| Firma de la captura | `58df90ceb440d8b54f536f5a7b25293583c541068a9d712826e31d691dbfe8393bf173328b00e725a33fc9fcd564e8c0a7e99b6b484ae4190e176ef07fca6b03` |

## Recorrido
| Paso | Resultado | Transacción |
|---|---|---|
| Despliegue del contrato de verificación | Desplegado | [`ff52bce7…`](https://stellar.expert/explorer/testnet/tx/ff52bce78ff1eb1c9ec5a818cc2b955f0b1e342d66fd011043122bcf10174cf0) |
| Alta del emisor, con su clave de captura | Hecha | [`8e440bb2…`](https://stellar.expert/explorer/testnet/tx/8e440bb2d4ad675cc97abc10ff20fe1e3b5e9559e2e09ae0689779870ca96798) |
| Alta del verificador | Hecha | [`f9a1a0b7…`](https://stellar.expert/explorer/testnet/tx/f9a1a0b75a50b7ca53e52f542389bedf30cd551d359ed620ce7f869aa08acadb) |
| Política del nivel medio | Guardada | [`c4a8c9fe…`](https://stellar.expert/explorer/testnet/tx/c4a8c9fe1ed803603e819ecc000d4bc371bb5d63405375010a341ae06b394b9c) |
| Despliegue del escrow | Desplegado | [`f80a10b9…`](https://stellar.expert/explorer/testnet/tx/f80a10b9d675cf802eb3f498425641bd45c66cc9e366f99f7285a31559ec0efe) |
| Fondeo del escrow | 10 XLM depositados | [`091a0586…`](https://stellar.expert/explorer/testnet/tx/091a058680f6cef1e0d17608c2fe561e467d68548b7bd6c5b5266b3c31db963a) |
| Envío de la evidencia con la captura firmada | Firma comprobada por el contrato. Fianza retenida: 0,646 XLM | [`0899aa1e…`](https://stellar.expert/explorer/testnet/tx/0899aa1e02dccf3cc50b1bc3dedc154958fd12083302f09717cb99322fcee38d) |
| Consulta con el plazo abierto | `false` | Solo lectura |
| Pago del escrow con el plazo abierto | Rechazado (error 4, evidencia no verificada) | No se envía |
| Cierre después del plazo | Evidencia verificada, fianza devuelta | [`602ee003…`](https://stellar.expert/explorer/testnet/tx/602ee0035a68a188451294aeb63f4ffd36831de8d99f2e7026b682c9174b0199) |
| Consulta después del cierre | `true` | Solo lectura |
| Pago del escrow | 10 XLM al beneficiario | [`52a08bdb…`](https://stellar.expert/explorer/testnet/tx/52a08bdbdfc457c83a3bfdf544aec74258980a07be953a94d3d3fa13698dda24) |

La fianza coincide con la fórmula: `2 × (1 − 0,9677) × 10 XLM = 0,646 XLM`.

## Firma de la captura
El emisor firmó el registro de captura con el CLI de Stellar (`stellar message sign`), que sigue SEP-53 igual que las wallets. El contrato comprobó esa firma en el envío. La misma firma también se comprobó fuera de la red con las funciones del módulo de verificación: es válida para este registro y deja de serlo si se cambia el ledger ancla.

## Qué no cubre esta corrida
- La disputa y su resolución. Están cubiertas por las pruebas automáticas, no por una corrida en Testnet.
- El cálculo del ICE. El valor se envió como dato, sin pasar por el módulo que lo calcula.
- Una imagen real. La huella es de un texto sintético y la firma se hizo con el CLI, no con una wallet en el navegador.

## Despliegue anterior
La primera versión del contrato, que no comprobaba la firma de la captura, quedó en [`CAWLRO5ND3ZUSVISVWN5OZB4PTVGZ2AUOSGOGZVTYE7N6W7IYWFYXSAV`](https://stellar.expert/explorer/testnet/contract/CAWLRO5ND3ZUSVISVWN5OZB4PTVGZ2AUOSGOGZVTYE7N6W7IYWFYXSAV) (verificación) y [`CA34LHQIDUJYYSMEQIRJZ6U6P662IWFPPJCFBSXOIXGYBQ2AKD6SITJX`](https://stellar.expert/explorer/testnet/contract/CA34LHQIDUJYYSMEQIRJZ6U6P662IWFPPJCFBSXOIXGYBQ2AKD6SITJX) (escrow).
