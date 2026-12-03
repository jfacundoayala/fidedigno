# Fidedigno: investigación de redes, plata y ganadores en Stellar

Fecha de consulta de todas las fuentes: 26/11/2026. Solo investigación: no se tocó código ni se publicó nada.

**Etiquetas.** **Confirmado**: abrí la fuente yo. **Confirmado (subagente)**: la abrió un subagente de Claude y yo no la repetí. **Sin confirmar**: solo lo dijo un agente gratis o una fuente de terceros. **No encontrado**: se buscó y no apareció.

**Datos crudos:** [GANADORES-REPOS-2026-11-26.csv](GANADORES-REPOS-2026-11-26.csv), 243 repos, una fila por repo.

---

## 0. Aviso urgente antes de leer el resto

Las bases del Codember Perú dicen tres cosas que pueden dejar afuera a Fidedigno. **Confirmado** en https://stellar.mintedinpe.com/codember/bases

- **La inscripción cerró el 24/11 y el registro obligatorio del repositorio cerró el 25/11 a las 23:59 de Lima.** "Los equipos que no lo registren no podrán hacer la entrega final." No sé si ya lo hiciste: es lo primero a revisar.
- **Cada equipo necesita al menos un integrante peruano o residente en Perú.** La organización lo valida antes de premiar.
- **Solo se evalúa el trabajo hecho entre el 14/11 y el 4/12.** El código previo se permite si se declara en el README. No son elegibles proyectos que ya ganaron un premio, un Instaward o fondos del SCF.
- **El repo debe tener historial de commits durante el período.** Presentar trabajo previo sin declararlo es causal de descalificación. La organización revisa cada inscripción.

Otros datos de las bases: premios de **300, 200 y 100 USD** en XLM; entrega el 4/12 en APEX con repo público, README, ID de contrato o direcciones en testnet con link al explorador, y video de hasta 3 minutos; el jurado no puntúa el Demo Day; los jurados con relación personal o profesional con un equipo se abstienen. "Herramientas para desarrolladores" figura entre las líneas temáticas.

---

## 1. Resumen en 10 líneas

1. El Codember paga poco (300 USD el primero). Inferencia: su valor principal sería la visibilidad ante el capítulo de embajadores de Perú, que es por donde pasan los Instawards (1.000 a 5.000 USD; los aprueba la SDF y las bases aclaran que no hay garantía).
2. Medí 243 repos de ganadores y financiados (234 accesibles). La mediana de un ganador de hackathon es 28 commits y 1 colaborador; el 53 % tiene contratos Soroban y el 39 % pone el ID de contrato en el README.
3. Indicio débil: en hackathons la categoría SDK aparece en el 7 % de los ganadores y en el 13 % del resto (5 ganadores sobre 68, clasificación automática). Pagos es lo más común, sin ventaja; educación y juegos salen por encima, con muestras chicas.
4. El SCF clasificó 49 de 310 proyectos como "Tooling" en las rondas 33 a 45 (incluye infraestructura y kits que no son herramientas de dev), con mediana de 108.000 USD. No hay tasa de aprobación para comparar con los hackathons. De 7 leídos a mano, 3 declaran equipo de una persona.
5. Ninguna rúbrica de hackathon puntúa Discord, X o ser embajador. Pero el SCF "se apoya mucho" en referidos: en la ronda 45, el 63 % de los premiados vino referido (no hay dato de cuántos postulantes venían referidos).
6. No encontré ninguna extensión de navegador para desarrolladores de Stellar. El nicho está libre.
7. Mala señal: las extensiones equivalentes en Ethereum y Polkadot tienen 19 y 7 usuarios. Que esté libre no prueba que haya demanda.
8. El dolor con más menciones entre los que encajan en la extensión son los errores ilegibles (140 issues con "Error(Contract", en su mayoría de mantenedores), después red y trustlines, TTL y restore, y autorización.
9. Ninguna de las tres ideas de agregado cumple a la vez sostenible, rentable y ganadora. La que mejor da, a mi juicio, es traducir errores de simulación en vivo.
10. Inferencia: la plata realista para una herramienta de un dev solo en Stellar son grants (Instawards y después SCF Build), no ventas.

---

## 2. Pendientes A

| # | Pendiente | Resultado | Etiqueta y fuente |
|---|---|---|---|
| 1 | Galxe: cuánto cobra | Business+ Essentials 999 USD/mes y Growth 1.699 USD/mes (pago anual). Ya no vende suscripciones nuevas. | Confirmado (subagente): https://help.galxe.com/en/articles/11568587-business-overview |
| 1 | Galxe: Verified Space 350 USD/año y 0,08 USD por reclamo | Lo dice un competidor. | Sin confirmar: https://zealy.io/blog/zealy-vs-galxe-vs-layer3 |
| 1 | Layer3: cuánto cobra | Sin precio en dólares; el proyecto bloquea tokens L3 por 12 meses. | Sin confirmar (misma fuente de Zealy) |
| 1 | Layer3: cómo verifica por dentro | La documentación lista "Advanced Onchain Action" y "Custom API", sin explicar el mecanismo. | No encontrado: https://layer3xyz.gitbook.io/layer3-updated-docs/builder/guides/guides--action-types-reference |
| 2 | Comisión de Pocket Universe | 1,6 % del valor de la transacción en swaps cubiertos; cobertura hasta 30.000 USD. | Confirmado (subagente): https://www.kerberus.com/mobile/terms-of-use |
| 3 | Stellar Quest | Cada reto revisa el estado de una cuenta de Stellar. Paga con insignias NFT y XLM (el XLM pide KYC). El mecanismo exacto no está publicado. | Confirmado (subagente) en general: https://stellar.org/blog/developers/stellar-quest-series-4-is-now-live |
| 4 | OpenZeppelin Defender | Anunciado el 30/6/2025, cierre el 1/7/2026. Lo reemplazan Relayer y Monitor, de código abierto y para instalar uno mismo. Relayer soporta Stellar. | Confirmado (subagente): https://www.openzeppelin.com/news/defender-sunset-faq . Monitor con Stellar: Sin confirmar |
| 5 | Monto de GrantFox | 60.000 USD en la ronda 40 del SCF. | Confirmado en el índice de Stellar Light (https://stellarlight.xyz/project/grantfox). No abierto en communityfund.stellar.org |

---

## 3. Qué le falta a un dev de Stellar en el navegador

### Lo que ya existe

| Herramienta | Qué hace | Qué no hace | Etiqueta |
|---|---|---|---|
| Stellar Lab | Simula, arma y decodifica transacciones (XDR a JSON), explorador de contratos con código, almacenamiento e info de build | No mira la dApp del dev mientras corre | Confirmado (subagente): https://developers.stellar.org/docs/tools/lab/index |
| Stellar CLI | `stellar tx simulate`, despliegue, bindings | No es de navegador | Confirmado (subagente) |
| contract-explorer de The Aha Company | Panel de React que se mete dentro de la dApp (1.836 descargas npm por mes) | Hay que instalarlo en el proyecto; no avisa de TTL ni de build | Confirmado (subagente): https://github.com/theahaco/contract-explorer |
| soroban-sim (The Aha Company) | Simula comisiones y renta como mainnet, 122 archivos de test. El premio de 150.000 USD de The Aha figura por otro entregable (onboarding de smart accounts) | Es un motor, no una interfaz | Confirmado (subagente) |
| Stellar Transaction Visualizer (50.000 USD del SCF) | Muestra TTL, comisiones y llamadas de una transacción por su hash | No trabaja sobre la dApp en vivo; 16 commits, 1 persona | Confirmado (subagente) |
| Soroban Scan de Rumble Fish (131.200 USD; los 264.200 de la tabla 7.2 suman otros entregables) | Explorador de bloques para Soroban | Es explorador general | Confirmado (subagente) |
| Extensiones de VS Code | "Stellar Debugger" de Runtime Verification (14 instalaciones en VS Code, 761 en Open VSX) y "Stellar Suite" (312) | Son de editor, no de navegador | Confirmado (subagente) |
| Stellar IDE del Build Hub de Perú | Escribe Rust o JavaScript, compila Soroban en la nube y envía transacciones desde el navegador | Lo hicieron los organizadores del Codember: no repetirlo | Confirmado: https://stellar.mintedinpe.com/ |
| stellar.expert, StellarChain, Freighter con Blockaid, Sorolens, Sorokeep, Evergreen, NafuSec | Ya verificados en la tanda anterior | En esta tanda no se volvieron a abrir | Sin confirmar hoy |

**Extensión de navegador pensada para el dev de dApps de Stellar: No encontrado.** Se buscó en la web, en la documentación oficial, en los marketplaces de VS Code y Open VSX, en los repos de Scaffold, Freighter y Lab, y en las propuestas del SCF. No se pudo buscar dentro de la Chrome Web Store (pide JavaScript), así que el "no encontré" es fuerte pero no definitivo. Ninguno de los 14 proyectos financiados que leímos a mano es una extensión de navegador.

### Dolores con evidencia (Confirmado por subagente, conteos por palabra clave en issues de GitHub, con ruido)

| Dolor | Issues 2025–2026 | Ejemplos |
|---|---|---|
| Errores y diagnósticos ilegibles | "Error(Contract" 140; HostError 18 | stellar/rs-soroban-sdk#1578, stellar/js-stellar-sdk#1905, stellar/stellar-docs#3001 |
| Autorización y auth entries | unos 19 | stellar/rs-soroban-sdk#1738, stellar/js-stellar-sdk#1681, stellar/laboratory#1676 y #1715 |
| TTL, archivado, restore y comisiones de recursos | restore 65, TTL 39, resource fee 35 | stellar/stellar-cli#2145, #2655, #2314 |
| Red o passphrase equivocada y trustlines | passphrase 81, trustline 72 | stellar/laboratory#1712, stellar/js-stellar-sdk#1601 |
| API de wallet inconsistente | pocos | Creit-Tech/Stellar-Wallets-Kit#65, stellar/freighter#3034 |

Límites: Stack Exchange de Stellar casi no tiene uso (19 preguntas desde 2025). El dolor crudo de los principiantes probablemente esté en Discord, que no se revisó. Los conteos mezclan pedidos de mejora con bugs, la mayoría los abren mantenedores y muchos ya se arreglaron del lado de la CLI, el SDK y el Lab. Otros términos tienen conteos más altos (XDR 343, eventos 144), así que el orden es un juicio, no un ranking.

### Qué pide la comunidad

- RFP abiertos del SCF hoy: solo dos, "Web and API Analytics" y "XDR/CAP-Coverage Audit Tool". Ninguno encaja con Fidedigno. Confirmado (subagente): https://stellar.gitbook.io/scf-handbook/scf-awards/build-award/rfp-track
- RFP ya cerrados y relacionados: explorador Soroban legible, verificación de contratos, ingeniería inversa de WASM, IDE web con IA. Confirmado (subagente).
- La guía dice que una idea de herramienta sin RFP activo debe esperar un RFP futuro o proponerse en https://ideas.stellarlight.xyz/

### Tamaño del público

- 3.922 desarrolladores activos por mes al 30/9/2026 (informe del tercer trimestre de la SDF, leído por un medio). Sin confirmar: no se abrió el original.
- 2.968 al 30/6/2026. Confirmado (subagente): blog de la SDF del segundo trimestre.
- Cantidad de contratos e invocaciones Soroban: No encontrado.

---

## 4. Tabla comparativa por red

Usuarios tomados de la Chrome Web Store el 26/11/2026: Confirmado (subagente). También Tenderly, Phalcon y el depurador de Sui. Sin confirmar: Etherscan, Sourcify, anvil, OpenChain, Chopsticks, TON Verifier, y que OpenZeppelin Monitor soporte Stellar. El cierre efectivo de Defender lo confirman solo terceros; la fecha anunciada es de la fuente oficial.

| Necesidad | Ethereum / EVM | Solana | Otras | ¿Cubierta en Stellar? |
|---|---|---|---|---|
| Depurar paso a paso una transacción con el código | Tenderly (gratis para individuos), Phalcon | Phalcon (nuevo) | Sui Move Trace Debugger en VS Code | **Parcial**: Lab muestra errores; depuradores en pre-alfa |
| Simular antes de firmar, en lenguaje claro | Rabby 800.000 usuarios, Pocket Universe 100.000, Wallet Guard 60.000, Revoke 30.000 | Phantom (Sin confirmar) | Sui simulate | **Parcial**: existe en RPC, Lab y CLI; es producto de usuario final |
| Inspeccionar las llamadas RPC de la dApp (DevTools) | DApp Inspector **19 usuarios**; ETH JSON-RPC Analyzer sin cifra; ethdevtools 23 estrellas | No investigado | Polkadot JSON-RPC DevTools **7 usuarios** | **No** |
| Fork local o repetir con estado real | anvil, Tenderly | No investigado | Chopsticks, `sui replay` | **Parcial**: Quickstart local |
| Decodificar errores y datos | Etherscan, OpenChain | No investigado | — | **Parcial**: Lab pasa XDR a JSON |
| Verificar código fuente | Etherscan, Sourcify (Sin confirmar) | Sin confirmar | TON Verifier | **Sí**: explorador de contratos del Lab |
| Monitoreo y alertas como servicio | Tenderly; Defender cerró el 1/7/2026 | No investigado | — | **Parcial**: solo OpenZeppelin Monitor para instalar uno mismo |
| Revocar permisos | Revoke.cash 30.000 | No investigado | — | Sin confirmar |
| Ver el almacenamiento de un contrato | Tenderly, Etherscan | No investigado | — | **Sí**: Lab |

Cómo ganan plata: Tenderly con plan gratis y plan de equipo sin precio público; Pocket Universe con el 1,6 % por cobertura y vendida a Kerberus el 21/8/2025 con unos 200.000 usuarios (Confirmado por subagente: The Block); Wallet Guard comprada por Consensys; las extensiones de DevTools no muestran modelo de negocio.

Lo que quedó flojo: Solana, Bitcoin, Hedera, TON, Cardano, NEAR y Avalanche casi no se investigaron. Los agentes gratis devolvieron muy poco.

---

## 5. Necesidades vacías en Stellar, ordenadas

Orden por: dolor real, que nadie lo tenga, que se muestre en 3 minutos, que encaje en la extensión y en el dev solo.

| # | Necesidad | Dolor real | ¿Alguien lo tiene? | ¿Se muestra en 3 min? | ¿Encaja? |
|---|---|---|---|---|---|
| 1 | Explicar en claro por qué falló una simulación o un envío, en el momento | Medio (140 menciones, sobre todo de mantenedores; el ecosistema lo va arreglando) | Lab lo hace a mano, pegando la transacción | Sí | Sí |
| 2 | Avisar de red o passphrase equivocada y trustline faltante antes de firmar | Medio-alto (81 y 72 issues) | Nadie en vivo | Sí | Sí |
| 3 | Mostrar autorizaciones que faltan o sobran en una llamada | Medio (19 issues) | Lab, parcial | Sí | Sí, pero es más difícil |
| 4 | TTL, restore y comisiones de recursos de los contratos de la página | Medio (hay monitores de TTL) | Sorolens y otros, pero no sobre la dApp en vivo | Sí | Sí: ya es parte de Fidedigno |
| 5 | Depurador paso a paso con código fuente | Alto | Pre-alfa; Simbolik para Soroban financiado y no publicado | No | No: es para un equipo |
| 6 | Monitoreo y alertas como servicio | Medio | Solo para instalar uno mismo | No | No: es un servicio, no una extensión |

Advertencia que vale para toda la lista: "inspeccionar el RPC de la dApp desde una extensión" tiene 19 y 7 usuarios en redes mucho más grandes. La apuesta solo cierra si lo que se vende es la **explicación del error**, no el inspector.

---

## 6. Hasta tres ideas de agregado

Las tres son mi propuesta (inferencia), no datos.

### Idea 1. Traductor de errores en vivo
La extensión ya ve las llamadas al RPC. El agregado: cuando una simulación o un envío falla, mostrar en claro qué pasó (el nombre del error del contrato sacado de su spec en vez de `Error(Contract, #7)`, la autorización que falta, el dato archivado, el límite superado, la red equivocada, la trustline faltante) y qué hacer.
- **Sostenible:** a medias. Se mantiene sola una persona, pero hay que seguir los cambios de protocolo.
- **Rentable:** no. No hay evidencia de que un dev de Stellar pague por esto. Solo grants.
- **Buena para el Codember:** sí, la mejor de las tres. Dolor documentado, demo clara en 3 minutos, usa RPC y contratos (25 % del puntaje es uso de Stellar).

### Idea 2. Chequeo previo a la entrega
Un botón que revisa la dApp y arma el bloque que piden las bases de casi todos los hackathons: contratos usados con su ID y link al explorador, red, TTL, build verificado o no, contrato actualizable. Listo para pegar en el README.
- **Sostenible:** sí, es chico.
- **Rentable:** no.
- **Buena para el Codember:** media. Es útil para los otros participantes y para los organizadores, pero poco original y con poco "uso de Stellar" propio.

### Idea 3. Guardián de red y trustlines
Avisos antes de firmar: la dApp apunta a testnet y la wallet a mainnet, la cuenta destino no tiene trustline, la passphrase no coincide.
- **Sostenible:** sí.
- **Rentable:** no.
- **Buena para el Codember:** media-baja. Se parece a lo que hacen las wallets y es fácil de copiar.

**Conclusión honesta: ninguna cumple las tres.** Todas fallan en "rentable". La Idea 1 cumple dos a medias y es la que tiene el conteo más alto de issues; la Idea 3 también tiene dolor medido (81 y 72). Si la condición de "rentable" no se puede soltar, con estos datos no hay idea que construir.

---

## 7. Quién gana y quién recibe fondos en Stellar

### 7.1 La muestra

- **Hackathons:** 93 ganadores de 29 eventos de 2025–2026, según el índice de Stellar Light, que copia DoraHacks. 67 traían link a GitHub; 59 repos quedaron accesibles y medidos. 26 ganadores no tienen repo público. Confirmado: https://stellarlight.xyz/api/hackathons/builds?winnersOnly=1&limit=100
- **SCF:** 310 proyectos con Build Award en las rondas 33 a 45. 175 con repo público medido; 134 sin repo utilizable en el índice. Confirmado: https://stellarlight.xyz/api/projects/search?scfAwarded=true
- **Total medido:** 243 repos, 234 accesibles. El pedido eran 100.
- **Huecos:** no hay ganadores publicados de Stellar Hack+ Buenos Aires 2025, Código Raíz México 2025, GIVE Argentina 2025 ni del primer ideatón de Tellus. No encontré ediciones anteriores de Stellar Codember.
- **País y tamaño de equipo:** no se relevaron por proyecto. Uso "colaboradores del repo" como aproximación del tamaño.

Límites del método: en el SCF se midió un repo por proyecto (el de Rust si había, si no el mejor puntuado), así que el porcentaje con contratos está subestimado. "Tests" cuenta archivos con nombre de test, lo que puede inflar. Tomé las rondas 33 a 45 como "recientes"; la 39 cerró el 21/9/2025, así que la 33 es probablemente de 2024. Un repo (alex0tico/kuyfi-landing) figura en dos ganadores: son 58 repos únicos de hackathon.

### 7.2 Tabla de proyectos

### Ganadores de hackathons con repo público (59)

| Proyecto | Programa | Puesto o rondas · monto | Tipo | Commits | Colab. | Contratos Soroban | Tests | ID de contrato en README | Repo |
|---|---|---|---|---|---|---|---|---|---|
| ZKross | HackMeridian 2026 | Runner-up | Stablecoin/Payments/Anchor | 84 | 3 | sí | sí | sí | [enzoblain/ZKross](https://github.com/enzoblain/ZKross) |
| TroqPay Private Yield | HackMeridian 2026 | Runner-up | Payments | 12 | 1 | no | sí | no | [troqpay/private-yield](https://github.com/troqpay/private-yield) |
| Nest | HackMeridian 2026 | First place | - | 89 | 1 | no | sí | no | [ethan-r13n/nest](https://github.com/ethan-r13n/nest) |
| BookerBob: Proof of Loyalty | HackMeridian 2026 | Runner-up | - | 301 | 2 | sí | sí | sí | [hustle1hustle/bookerbob-hackmeridian-2026](https://github.com/hustle1hustle/bookerbob-hackmeridian-2026) |
| Alloy on Stellar | HackMeridian 2026 | First place | RWA | 169 | 1 | sí | sí | sí | [0xDanomite/alloy-stellar](https://github.com/0xDanomite/alloy-stellar) |
| 4ward | HackMeridian 2026 | Runner-up | Stablecoin | 179 | 4 | sí | sí | sí | [ygk94/4ward](https://github.com/ygk94/4ward) |
| Wraith | Stellar Hacks: Real-World ZK | 1st Place - $5,000 in XLM · USD 5.000 | Security | 77 | 2 | sí | sí | sí | [poki-tcg/wraith](https://github.com/poki-tcg/wraith) |
| ANCHORSHIELD | Stellar Hacks: Real-World ZK | 2nd Place - $2,000 in XLM · USD 2.000 | Security | 109 | 1 | sí | sí | sí | [Ridwannurudeen/anchorshield](https://github.com/Ridwannurudeen/anchorshield) |
| Tukar | Stellar Hacks: Real-World ZK | 5th Place - $750 in XLM · USD 750 | Payments | 325 | 1 | sí | sí | sí | [PugarHuda/tukar](https://github.com/PugarHuda/tukar) |
| zkProofofReserve | Stellar Hacks: Real-World ZK | 4th Place - $1,000 in XLM · USD 1.000 | Security | 23 | 1 | sí | sí | sí | [aarav1656/zkpos](https://github.com/aarav1656/zkpos) |
| x402-mcp-stellar-template | Stellar Hacks: Agents | 4th Place | SDK/Payments | 9 | 1 | sí | sí | sí | [ffarinas/x402-mcp-stellar-template](https://github.com/ffarinas/x402-mcp-stellar-template) |
| TollPay | Stellar Hacks: Agents | 5th Place | SDK/Payments | 56 | 1 | no | sí | no | [rajkaria/toll](https://github.com/rajkaria/toll) |
| clevercon | Stellar Hacks: Agents | 2nd Place | AI/Payments | 669 | 32 | sí | sí | no | [Bosun-Josh121/clevercon](https://github.com/Bosun-Josh121/clevercon) |
| RenderGate | Stellar Hacks: Agents | 3rd Place | Payments | 16 | 1 | no | no | no | [tantk/rendergate](https://github.com/tantk/rendergate) |
| Cards402.com | Stellar Hacks: Agents | 1st Place | Payments | 353 | 2 | sí | sí | no | [CTX-com/Cards402](https://github.com/CTX-com/Cards402) |
| GIBBOR | Hack+ Alebrije | CDMX 2026 | Winner | - | 3 | 1 | sí | sí | no | [EliaquimI/GibborHackaton](https://github.com/EliaquimI/GibborHackaton) |
| MañanaSeguro | Hack+ Alebrije | CDMX 2026 | Winner | Payments | 251 | 37 | sí | sí | no | [davz7/MananaSeguro](https://github.com/davz7/MananaSeguro) |
| TicketReal | Build on Stellar Chile Ideatón: Id | Winners | Education | 1 | 1 | no | no | no | [jorgecarvallo/ticketreal](https://github.com/jorgecarvallo/ticketreal) |
| Hive | Build on Stellar Chile Ideatón: Id | Winners | Payments | 43 | 2 | no | sí | no | [Cbiux/Cbiux-Suitecase](https://github.com/Cbiux/Cbiux-Suitecase) |
| Amaru ID | Build on Stellar Chile Ideatón: Id | Winners | Payments | 8 | 1 | no | no | no | [Amaru-ID/demo-repository](https://github.com/Amaru-ID/demo-repository) |
| WanderQuest | Build on Stellar Chile Ideatón: Id | Winners | - | 11 | 2 | sí | sí | sí | [Sen-Elsecaller/wanderquest](https://github.com/Sen-Elsecaller/wanderquest) |
| Mycoregen | Build on Stellar Chile Ideatón: Id | Winners | Payments/RWA | 4 | 1 | no | no | no | [Micoh18/mycoregenera](https://github.com/Micoh18/mycoregenera) |
| Vaquitas | Build on Stellar Chile Ideatón: Id | Winners | Payments | 48 | 5 | no | no | no | [DNO8/vaquitas](https://github.com/DNO8/vaquitas) |
| Kuy-fi | Build on Stellar Chile Ideatón: Id | Winners | - | 28 | 1 | no | sí | no | [alex0tico/kuyfi-landing](https://github.com/alex0tico/kuyfi-landing) |
| BetSocial | Build on Stellar Chile Ideatón: Id | Winners | Payments | 2 | 1 | no | no | no | [Zekons/betsocial](https://github.com/Zekons/betsocial) |
| EcoXport | Build on Stellar Chile Ideatón: Id | Winners | Payments | 13 | 3 | no | no | no | [KelerMC/v0-star-remit-web3-app-2](https://github.com/KelerMC/v0-star-remit-web3-app-2) |
| xray.games – The Arcade Evolved | skil | Stellar Hacks: ZK Gaming | Winners | Gaming | 5 | 1 | sí | sí | sí | [fredericrezeau/xray-games](https://github.com/fredericrezeau/xray-games) |
| Cosmic Coders | Stellar Hacks: ZK Gaming | Winners | Gaming | 134 | 3 | sí | sí | sí | [Klorenn/Cosmic-Coder-](https://github.com/Klorenn/Cosmic-Coder-) |
| Stellar Poker | Stellar Hacks: ZK Gaming | Winners | Security | 21 | 1 | sí | sí | sí | [catmcgee/stellar-poker-cosnarks](https://github.com/catmcgee/stellar-poker-cosnarks) |
| Chickenz.io - Real Time Competitive Pl | Stellar Hacks: ZK Gaming | Winners | Gaming | 178 | 1 | sí | sí | sí | [ashfrancis/chickenz](https://github.com/ashfrancis/chickenz) |
| Oppia zkArcade | Stellar Hacks: ZK Gaming | Winners | Gaming | 98 | 4 | sí | sí | sí | [Oppia-Software-Labs/zkArcade](https://github.com/Oppia-Software-Labs/zkArcade) |
| Stellar como el facebook de 2026 | Ideatón Fin de Año – Powered by St | Winners | Education | 24 | 2 | no | sí | no | [Villarley/medicitas](https://github.com/Villarley/medicitas) |
| Centro Integral Diverge | Ideatón Fin de Año – Powered by St | Winners | Security | 14 | 1 | sí | sí | no | [Micoh18/diverge-hacka](https://github.com/Micoh18/diverge-hacka) |
| GlobalCare | Ideatón Fin de Año – Powered by St | Winners | Payments | 1 | 1 | no | no | no | [Sen-Elsecaller/GlobalCare-w9](https://github.com/Sen-Elsecaller/GlobalCare-w9) |
| Stellar Map | Ideatón Fin de Año – Powered by St | Winners | SDK | 11 | 2 | no | sí | no | [mariaelisaaraya/stellar-map](https://github.com/mariaelisaaraya/stellar-map) |
| Splicers | Scaffold Stellar Hackathon | 1st Place | Gaming | 90 | 1 | sí | sí | sí | [AshFrancis/splicers](https://github.com/AshFrancis/splicers) |
| No Loss Lottery | Scaffold Stellar Hackathon | 2nd Place | - | 58 | 1 | sí | sí | no | [Teolhyn/no-loss-lottery](https://github.com/Teolhyn/no-loss-lottery) |
| SAMPLED - The Producer and Music Martk | Scaffold Stellar Hackathon | 4th Place | SDK | 50 | 1 | sí | no | sí | [osas2211/sampled](https://github.com/osas2211/sampled) |
| Secureflow | Scaffold Stellar Hackathon | 5th Place | Payments/Security | 129 | 1 | sí | sí | sí | [Gbangbolaoluwagbemiga/SecureFlow-scaffold](https://github.com/Gbangbolaoluwagbemiga/SecureFlow-scaffold) |
| Streamr | Scaffold Stellar Hackathon | 3rd Place | Payments | 7 | 1 | sí | no | no | [sam-thetutor/streamr](https://github.com/sam-thetutor/streamr) |
| ByeSiduos ♻️⚡ — Blockchain para un pla | Stellar LATAM Ideathon 2 – Track U | Winners | Payments/RWA | 28 | 1 | no | sí | no | [alex0tico/kuyfi-landing](https://github.com/alex0tico/kuyfi-landing) |
| Stratum | Stellar Hacks: KALE x Reflector | 7th Place | - | 996 | 6 | no | sí | no | [tupui/stellar-stratum](https://github.com/tupui/stellar-stratum) |
| Kale Grab Rush | Stellar Hacks: KALE x Reflector | 4th Place | Gaming | 3 | 1 | no | no | no | [JDewbey/KaleGrabRush](https://github.com/JDewbey/KaleGrabRush) |
| xbid.ai | Stellar Hacks: KALE x Reflector | 1st Place | - | 29 | 1 | no | no | no | [xbid-ai/xbid-ai](https://github.com/xbid-ai/xbid-ai) |
| Top Kale | Stellar Hacks: KALE x Reflector | 6th Place | - | 34 | 2 | no | no | sí | [Klorenn/topkale](https://github.com/Klorenn/topkale) |
| Not Circle of Trust | Stellar Hacks: KALE x Reflector | 3rd Place | Gaming | 3 | 1 | sí | sí | no | [MatejMecka/notcircleoftrust](https://github.com/MatejMecka/notcircleoftrust) |
| ARS Price Arena | Stellar Hacks: KALE x Reflector | 9th Place | - | 24 | 1 | sí | sí | sí | [dpinones/hackathon-stellar](https://github.com/dpinones/hackathon-stellar) |
| Kale on Zenex | Stellar Hacks: KALE x Reflector | 8th Place | - | 8 | 1 | no | sí | sí | [KBenster/kale-perps](https://github.com/KBenster/kale-perps) |
| Kale Farmers Market | Stellar Hacks: KALE x Reflector | 2nd Place | Gaming | 44 | 1 | sí | sí | no | [FrankiePower/kale-farmers-market](https://github.com/FrankiePower/kale-farmers-market) |
| CouvePIX | Stellar Hacks: KALE x Reflector | 10th Place | Payments | 22 | 1 | no | no | no | [olivmath/couve](https://github.com/olivmath/couve) |
| DeFi Quest - From Zero to DeFi in Minu | Stellar Hacks: Swaps and Vaults wi | 1st Place | - | 21 | 2 | sí | sí | sí | [wmendes/soroswap-quests](https://github.com/wmendes/soroswap-quests) |
| Soroswap Pro Trader | Stellar Hacks: Swaps and Vaults wi | 3rd Place | - | 16 | 1 | no | no | no | [murat48/soroswap-quote-traders](https://github.com/murat48/soroswap-quote-traders) |
| Pacto | Stellar LATAM Hackathon | Winners | Payments | 413 | 37 | no | sí | no | [PACTO-LAT/pacto-p2p](https://github.com/PACTO-LAT/pacto-p2p) |
| Stellar Onboarding Hub | Stellar LATAM Hackathon | Winners | Security/Payments | 12 | 2 | no | no | no | [Onchaintools/StellarOnboardingHub](https://github.com/Onchaintools/StellarOnboardingHub) |
| Kredible | Stellar LATAM Hackathon | Winners | - | 28 | 1 | no | no | no | [Kredible-Inc/Kredible-Frontend](https://github.com/Kredible-Inc/Kredible-Frontend) |
| GoLazy | Stellar LATAM Hackathon | Winners | - | 7 | 2 | sí | sí | sí | [mariaelisaaraya/GoLazyStellar](https://github.com/mariaelisaaraya/GoLazyStellar) |
| Blend Pool Creator | Stellar Hacks: Blend | 1st Place | Lending | 5 | 1 | no | no | no | [ELDEVODE/blend-pool-creator](https://github.com/ELDEVODE/blend-pool-creator) |
| Comet x Hoops Finance | Stellar Hacks: Blend | 2nd Place | - | 8 | 2 | no | no | no | [hoops-finance/cometswap](https://github.com/hoops-finance/cometswap) |
| Soroban to MCP Server in seconds + Pol | Stellar Build Better Hackathon | Third Place | SDK | 1097 | 56 | sí | sí | no | [JoseCToscano/stellar-cli](https://github.com/JoseCToscano/stellar-cli) |

### Herramientas de desarrollador financiadas por el SCF, rondas 33–45 (36 con repo)

| Proyecto | Programa | Puesto o rondas · monto | Tipo | Commits | Colab. | Contratos Soroban | Tests | ID de contrato en README | Repo |
|---|---|---|---|---|---|---|---|---|---|
| Rumble Fish | SCF Build Award | rondas 41,42,45 · USD 264.200 | Tooling: Explorer/Infrastruc | 5180 | 10 | no | sí | no | [rumblefishdev/soroban-block-explorer](https://github.com/rumblefishdev/soroban-block-explorer) |
| Beamable | SCF Build Award | rondas 38 · USD 150.000 | Tooling: Gaming/SDK | 119 | 2 | no | sí | no | [beamable/Stellar-Project](https://github.com/beamable/Stellar-Project) |
| Simbolik | SCF Build Award | rondas 41 · USD 150.000 | Tooling: Security | 264 | 8 | no | sí | no | [runtimeverification/simbolik-vscode](https://github.com/runtimeverification/simbolik-vscode) |
| The Aha Company | SCF Build Award | rondas 41 · USD 150.000 | Tooling: SDK | 25 | 4 | sí | sí | no | [theahaco/soroban-sim](https://github.com/theahaco/soroban-sim) |
| Trustless Work | SCF Build Award | rondas 31,41 · USD 150.000 | Tooling: Payments | 396 | 18 | sí | sí | no | [Trustless-Work/trustlesswork-smart-contract-stellar](https://github.com/Trustless-Work/trustlesswork-smart-contract-stellar) |
| WarpDrive | SCF Build Award | rondas 41 · USD 150.000 | Tooling: Infrastructure | 58 | 1 | sí | sí | no | [warp-driver/Phoenix-Blend-Pool](https://github.com/warp-driver/Phoenix-Blend-Pool) |
| Inference | SCF Build Award | rondas 39 · USD 149.730 | Tooling: Security | 527 | 9 | no | sí | no | [Inferara/inference](https://github.com/Inferara/inference) |
| DappRadar | SCF Build Award | rondas 27,34 · USD 145.000 | Tooling: Analytics | 59645 | 20 | no | no | no | [dappradar/tokens](https://github.com/dappradar/tokens) |
| Trustline | SCF Build Award | rondas 44 · USD 133.600 | Tooling: Security/SDK/Infras | 8 | 1 | sí | sí | no | [TrustLine-id/stellar-validation-engine](https://github.com/TrustLine-id/stellar-validation-engine) |
| Rail402 | SCF Build Award | rondas 45 · USD 125.000 | Tooling: Payments/SDK/AI | 131 | 2 | sí | sí | no | [tolgayayci/rail402](https://github.com/tolgayayci/rail402) |
| Agnostic | SCF Build Award | rondas 38 · USD 121.000 | Tooling: Analytics/AI | 26 | 1 | no | sí | no | [agnosticeng/ch-stellar](https://github.com/agnosticeng/ch-stellar) |
| LumenWipe | SCF Build Award | rondas 44 · USD 120.000 | Tooling: SDK/Security | 634 | 4 | no | sí | no | [LumenWipe/lumenwipe](https://github.com/LumenWipe/lumenwipe) |
| Soroban Decompiler | SCF Build Award | rondas 41 · USD 120.000 | Tooling: Security | 1 | 1 | no | no | no | [salaheldinsoliman/soroban-decompiler](https://github.com/salaheldinsoliman/soroban-decompiler) |
| Swift Wallet SDK | SCF Build Award | rondas 31,36 · USD 111.800 | Tooling: SDK | 105 | 2 | no | sí | no | [Soneso/stellar-swift-wallet-sdk](https://github.com/Soneso/stellar-swift-wallet-sdk) |
| Stellar AI Agent Kit | SCF Build Award | rondas 37 · USD 108.000 | Tooling: AI/SDK | 125 | 2 | no | sí | sí | [JoseCToscano/stellar-mcp](https://github.com/JoseCToscano/stellar-mcp) |
| Fuul | SCF Build Award | rondas 44 · USD 105.000 | Tooling: Analytics | 5 | 1 | sí | sí | no | [fuul-protocol/protocol-contracts-stellar](https://github.com/fuul-protocol/protocol-contracts-stellar) |
| Bevor | SCF Build Award | rondas 40 · USD 102.000 | Tooling: Security/AI | 19 | 2 | no | sí | no | [Bevor-Protocol/Bevor-Skills](https://github.com/Bevor-Protocol/Bevor-Skills) |
| soroban-ret | SCF Build Award | rondas 41 · USD 100.000 | Tooling: Security | 93 | 3 | sí | sí | no | [Inferara/soroban-ret](https://github.com/Inferara/soroban-ret) |
| Soropass | SCF Build Award | rondas 44 · USD 95.000 | Tooling: SDK/Security | 143 | 2 | sí | sí | sí | [justmert/soropass](https://github.com/justmert/soropass) |
| DeFarm | SCF Build Award | rondas 40 · USD 90.000 | Tooling: RWA | 363 | 3 | sí | sí | no | [defarm-repo/engines-rust-public](https://github.com/defarm-repo/engines-rust-public) |
| Pollar | SCF Build Award | rondas 45 · USD 89.500 | Tooling: SDK/Payments | 723 | 7 | no | sí | no | [pollar-xyz/pollar](https://github.com/pollar-xyz/pollar) |
| Blux | SCF Build Award | rondas 36 · USD 81.000 | Tooling: SDK | 247 | 3 | no | sí | no | [bluxcc/core](https://github.com/bluxcc/core) |
| DevAsign | SCF Build Award | rondas 39 · USD 80.000 | Tooling: AI | 60 | 2 | sí | sí | no | [devasignhq/bounty-escrow](https://github.com/devasignhq/bounty-escrow) |
| Authline | SCF Build Award | rondas 44 · USD 75.000 | Tooling: SDK/RWA | 51 | 3 | sí | sí | no | [theahaco/authline](https://github.com/theahaco/authline) |
| Strata | SCF Build Award | rondas 45 · USD 69.000 | Tooling: RWA/Yield | 1049 | 5 | sí | sí | sí | [BootNodeDev/strata-vault-kit](https://github.com/BootNodeDev/strata-vault-kit) |
| WebSoroban IDE | SCF Build Award | rondas 38 · USD 60.000 | Tooling: SDK | 26 | 3 | sí | sí | sí | [WebSoroban/payloop](https://github.com/WebSoroban/payloop) |
| Soroban SDK Tools | SCF Build Award | rondas 39 · USD 60.000 | Tooling: SDK | 148 | 3 | sí | sí | no | [BlaineHeffron/soroban-sdk-tools](https://github.com/BlaineHeffron/soroban-sdk-tools) |
| SorobanHooks | SCF Build Award | rondas 33,37 · USD 55.000 | Tooling: Infrastructure/Anal | 13 | 1 | no | no | no | [sorobanhooks/stellar-wallet-sdk](https://github.com/sorobanhooks/stellar-wallet-sdk) |
| Policywright | SCF Build Award | rondas 44 · USD 55.000 | Tooling: AI/Security | 74 | 2 | sí | sí | sí | [kunaldrall29/policywright](https://github.com/kunaldrall29/policywright) |
| Paykit | SCF Build Award | rondas 40 · USD 53.450 | Tooling: SDK/Payments | 1137 | 8 | sí | sí | no | [payrouteshq/stellartools](https://github.com/payrouteshq/stellartools) |
| Stellar Transaction Visualizer | SCF Build Award | rondas 37 · USD 50.000 | Tooling: Analytics | 16 | 1 | no | sí | no | [NibrasD/stellar-transaction-visualizer](https://github.com/NibrasD/stellar-transaction-visualizer) |
| Stellar Unity Developer Kit | SCF Build Award | rondas 40 · USD 47.000 | Tooling: SDK/Gaming | 45 | 1 | sí | sí | no | [towa-hi/StellarUnityDevToolkit](https://github.com/towa-hi/StellarUnityDevToolkit) |
| Stellar Security Portal | SCF Build Award | rondas 36 · USD 44.190 | Tooling: Security | 153 | 30 | no | sí | no | [Inferara/soroban-security-portal](https://github.com/Inferara/soroban-security-portal) |
| Solang | SCF Build Award | rondas 20,23,33 · USD 42.000 | Tooling: SDK | 2425 | 65 | sí | sí | sí | [hyperledger-solang/solang](https://github.com/hyperledger-solang/solang) |
| NebulaVRF | SCF Build Award | rondas 34 · USD 34.000 | Tooling: Gaming/NFT/SDK | 8 | 1 | sí | sí | sí | [NebulaVRF/vrf-contract](https://github.com/NebulaVRF/vrf-contract) |
| KMP Stellar SDK | SCF Build Award | rondas 41 · USD 14.000 | Tooling: SDK | 754 | 8 | sí | sí | sí | [Soneso/kmp-stellar-sdk](https://github.com/Soneso/kmp-stellar-sdk) |


Las 175 filas del SCF y todas las columnas están en el CSV.

### 7.3 Qué tipos ganan

**Hackathons** (93 ganadores; 40 sin categoría): pagos 27, seguridad 8, juegos 8, RWA 5, SDK 5, educación 4.

Comparado con lo que se presenta (1.344 envíos, 68 ganadores en el subconjunto analizado; no incluye HackMeridian 2026). La clasificación es automática y la propia API avisa que los conteos chicos son ruido: es un indicio, no una medida. Confirmado: https://stellarlight.xyz/api/hackathons/analyze

| Tipo | % de ganadores | % del resto | Relación |
|---|---|---|---|
| Educación | 5,9 | 2,8 | 2,11 |
| Juegos | 11,8 | 6,5 | 1,82 |
| Préstamos | 2,9 | 2,1 | 1,38 |
| RWA | 5,9 | 4,5 | 1,31 |
| Pagos | 36,8 | 36,4 | 1,01 |
| Seguridad | 11,8 | 15,0 | 0,79 |
| **SDK y herramientas** | **7,4** | **13,2** | **0,56** |
| IA | 1,5 | 8,5 | 0,18 |

Herramientas de desarrollador que ganaron, elegidas a mano (no es el mismo conjunto que la categoría SDK): Blend Pool Creator (1.º en Stellar Hacks: Blend), Soroban to MCP Server (3.º en Build Better, un hackathon general), x402-mcp-stellar-template (4.º) y TollPay (5.º) en Stellar Hacks: Agents, y Stellar Map (ideatón de contenido). Cinco sobre 93.

**SCF, rondas 33 a 45** (310 proyectos; unos 32,6 millones de USD en esas rondas, 34,5 contando premios previos de los mismos proyectos; las medianas usan el total por proyecto): apps para usuarios 149, protocolos 73, **herramientas 49** (la categoría incluye cosas que no son herramientas de dev, como escrow, bóvedas RWA o DappRadar; 36 tienen repo), infraestructura 36. Por tipo: pagos 118, SDK 41, RWA 36, seguridad 34, IA 24, wallets 24. Mediana por proyecto: 111.000 USD; en herramientas, 108.000 USD.

Ronda 45, Confirmado en https://medium.com/stellar-community/scf-45-round-recap-1ecf281821ab : 40 proyectos y unos 4,04 millones de USD. Open 8 proyectos, Integration 28, RFP de herramientas 4 proyectos por 445.000 USD.

**Lectura (inferencia):** el hackathon premia algo que un jurado entiende en tres minutos y que tiene un usuario final. El SCF también financia infraestructura y herramientas con un plan de hitos. Fidedigno se parece más a eso que a lo que suele ganar un hackathon.

### 7.4 Cómo lo encaran los que ganan (33 repos leídos a mano por subagentes)

- **Arriba (nivel 4 a 5):** Alloy on Stellar (5 contratos en mainnet, 46 tests, builds atestadas), Wraith y AnchorShield (ZK verificado en cadena, transacciones enlazadas, tabla "real vs. simulado"), Cards402 (producto en mainnet con SDK en npm), MañanaSeguro (contrato de 553 líneas, 27 tests, CI).
- **Medio (nivel 3):** Splicers, SecureFlow, Nest, TollPay, soroswap-quests. Funcionan en testnet, con atajos: errores con `panic!`, pocos tests, sin TTL.
- **Abajo (nivel 1 a 2):** StellarOnboardingHub (funciones simuladas con `setTimeout`), GoLazy (un bug que paga de más), vaquitas (datos fijos, pide la clave secreta en la pantalla), stellar-map (un HTML y un video), Blend Pool Creator (pide la clave secreta en un formulario; ganó un 1.er puesto).
- **Latinoamérica:** 4 de 5 leídos son nivel 1 a 2. Inferencia: parecen ganar por idea y presentación.
- **Lo que repiten los de arriba:** ID de contrato o transacciones enlazadas en el README, demo en vivo, decir con honestidad qué es real y qué es simulado, y usar una pieza propia de Stellar (passkeys, x402, SAC, oráculo Reflector, ZK).
- **Herramientas financiadas por el SCF:** calidad muy dispar. soroban-sim es sólido (122 archivos de test); SAFU, un protocolo financiero de la misma tanda, tiene 278 tests. El repo de soroban-decompiler está vacío con 120.000 USD asignados. El repo de Simbolik es de Solidity, sin Soroban. Stellar Transaction Visualizer tiene 16 commits.

### 7.5 Números agregados

| Medida | Todos (234) | Hackathon (59) | SCF (175) |
|---|---|---|---|
| Con contratos Soroban | 49 % | 53 % | 47 % |
| Con tests de algún tipo | 74 % | 68 % | 77 % |
| Con CI | 50 % | 39 % | 54 % |
| ID de contrato en el README | 23 % | 39 % | 17 % |
| Link de demo en el README | 15 % | 32 % | 9 % |
| Video en el README | 5 % | 7 % | 4 % |
| Commits (mediana) | 43 | 28 | 51 |
| Colaboradores (mediana) | 2 | 1 | 2 |
| Repos de un solo colaborador | 44 % | 61 % | 39 % |
| Estrellas (mediana) | 0 | 0 | 0 |

Entre los que tienen contratos Soroban: extienden TTL el 71 % (65 % en hackathon, 73 % en SCF), tienen tests en Rust el 89 %, y la mediana es de 5 archivos `.rs` y 53 KB en hackathon contra 14 archivos y 135 KB en SCF.

**¿Venían de antes?** Solo 5 de 59 ganadores (8 %) tienen un primer commit anterior al inicio del evento, y solo 1 con más de 30 días. El 36 % siguió con commits más de 30 días después. Ojo: un repo nuevo no prueba que el trabajo sea nuevo. Nest, primer puesto de HackMeridian 2026, tiene un día de historial y 52 archivos de test.

**Qué nivel tienen los que ganan (inferencia):** entre los ganadores regionales medidos, la mayoría no tenía contrato Soroban ni ID de contrato en el README, con medianas de 11 a 20 commits (Stellar LATAM: 1 de 4 con contrato; ideatón de Chile: 1 de 9). Muchos eran ideatones de idea y maqueta. No hay datos de los que perdieron, así que no se puede decir qué "alcanza". El Codember exige despliegue en testnet: su piso es más alto que el de esos eventos. En los hackathons globales con premio grande (ZK, HackMeridian) los ganadores tienen contratos con tests reales y despliegue verificable, a veces en mainnet. Para Fidedigno: solo cuenta lo hecho desde el 14/11; lo previo se declara pero no suma, así que hace falta trabajo nuevo y visible en el período, con su historial de commits.

### 7.6 De dónde vienen los equipos

- **Repetidores:** 8 dueños de GitHub ganaron dos veces (16 de 93 premios, 17 %). Tres son del circuito de ideatones de Chile.
- **Hackathon y después SCF:** 6 de 93 ganadores tienen un proyecto financiado por el SCF (PayZoll, Stellar AI Agent Kit, Hoops, YieldBack.Cash, Stratum/Tansu, TroqPay). No se verificó qué vino primero.
- **Comunidades que se repiten:** Tellus Cooperative (Chile), la Blockchain Acceleration Foundation (organiza Stellar Hack+, Código Raíz, GIVE, Stellar LATAM y Alebrije) y Oppia Software Labs. No aparecieron universidades ni bootcamps repetidos.
- **Proyectos del SCF de una sola persona:** de 7 proyectos de las rondas 39 y 44 leídos a mano (herramientas de dev, seguridad y utilidades de cuenta), 3 declaran equipo de 1 en el SCF (Soropass, Scopuly, Account Demolisher), y solo Soropass es una herramienta de desarrollador. 4 de los 7 empezaron el repo entre una semana y un mes antes del cierre de la ronda. Scopuly y SAFU ya tenían un producto vivo antes.

Todo este apartado: Confirmado (subagente).

### 7.7 ¿Estar adentro de la comunidad da ventaja?

**1. ¿Los que ganan son embajadores?**
Respuesta corta: casi ninguno, según lo que se ve en público.
- Dato: de 93 ganadores, 5 premios (3 personas) tienen un rol comunitario visible en su perfil (un embajador, un líder de ecosistema de Costa Rica, un empleado de Tellus). 62 no muestran nada y 26 no se pudieron revisar. En Latinoamérica: 3 con rol, 20 sin, 6 sin revisar.
- Dato: otros 4 ganadores declaran trabajar en equipos ya financiados por el SCF.
- Límite: son perfiles escritos por cada uno. "Sin evidencia" no es "no es embajador".

**2. ¿Los jurados son embajadores o de la misma comunidad?**
Respuesta corta: en el único evento con lista pública (HackMeridian 2026), la mayoría es de la SDF o de equipos financiados, y al menos una persona es líder de capítulo (Argentina). Del resto de los eventos no hay datos.
- Dato: HackMeridian 2026 es el único que publica nombres. De 48 mentores y jurados, 26 son de la SDF, 2 de la BAF y 9 de equipos financiados por el SCF (cruce aproximado por nombre de organización). https://www.hackmeridian.com/mentors
- Dato: la misma persona figura como co-presidenta de la BAF y como líder del capítulo Argentina. La BAF organiza cinco de los hackathons de la región.
- Dato: el Codember Perú lo organiza el Programa de Embajadores de Perú con la BAF. Sus bases prohíben competir a organizadores, jurados y mentores, y obligan a los jurados a abstenerse si tienen relación personal o profesional con el equipo.
- No encontrado: listas de jurados del resto de los eventos de Latinoamérica, y la del Codember.
- Inferencia: organizadores, líderes de capítulo y jurados se solapan. No hay fuente de que eso cambie resultados.

**3. ¿Ser embajador da algún beneficio concreto?**
Respuesta corta: sí en acceso, casi nada en plata directa.
- Dato: no hay sueldo. Hay estipendios limitados (menos del 5 % del presupuesto del capítulo, con aprobación de la SDF) y viajes de hasta 500 USD.
- Dato: desde el nivel Builder se accede a Instawards de hasta 15.000 USD, retiros, mentoría y representación en conferencias.
- Dato: los embajadores pueden ser referidores aprobados del SCF y cobrar hasta el 1 % del premio que consiga su referido. El rol de presidente de capítulo da nivel de votante Pathfinder directo.
- Dato: la propia guía dice que participar en el programa no garantiza financiamiento.
- Fuentes: https://stellar.gitbook.io/ambassador-program y https://stellar.gitbook.io/scf-handbook/scf-awards/build-award/referral-program

**4. ¿Se premia estar activo en la comunidad?**
Respuesta corta: en los hackathons no; en la plata del SCF y los Instawards, sí y está escrito.
- Dato: ninguna de las 9 rúbricas publicadas que se revisaron (otros 7 eventos no publican rúbrica) puntúa Discord, X, votos, asistencia, participación previa ni pertenecer a un capítulo. El ideatón de Chile exige un post en X como requisito de validez. El Codember tampoco puntúa nada de eso.
- Dato: "SCF relies heavily on signals from our referrers to determine eligibility." Confirmado: https://stellar.gitbook.io/scf-handbook/scf-awards/build-award
- Dato: en la ronda 45, 25 de 40 premiados (63 %) entraron por referido; en el track Open, 7 de 8. Confirmado: resumen oficial de la ronda. Es una sola ronda y mide a los premiados: no se sabe cuántos postulantes venían referidos, así que no mide ventaja.
- Dato: los Instawards no tienen postulación abierta. Piden estar "actively participating" en un capítulo local, y aclaran que eso es más que entrar al Discord o ir a un evento: ir a meetups, mostrar avances, recibir feedback. Confirmado: https://stellar.gitbook.io/scf-handbook/scf-awards/instawards/official-rules
- Dato: los tracks "Scale" de HackMeridian 2026 y de Alebrije solo se abren con selección previa.
- Dato: un RFP actual dice que quienes son desconocidos para el SCF no son elegibles.
- Contraste con los hechos: no se pudo medir si los ganadores eran activos en Discord o WhatsApp antes de ganar. No encontrado.
- Inferencia: estar adentro da acceso (te refieren, te invitan, te conocen), no puntos.

**5. ¿Cómo se decide en el SCF y hay reglas de conflicto de interés?**
Respuesta corta: decide un panel; el voto de la comunidad no es definitivo; para panelistas y votantes no encontramos regla de conflicto de interés.
- Dato: formulario de interés, revisión de elegibilidad con peso del referido, invitación, filtro de la SDF, panel de empleados de la SDF y delegados de la comunidad (2 revisores por propuesta), y voto de la comunidad solo en el track Open.
- Dato: "Community Vote isn't yet determinative on award allocation."
- Dato: los delegados son miembros con rol Pilot, rotan por trimestre y cobran 200 USD por planificación y 20 USD por propuesta revisada. El voto pesa por reputación y por confianza entre miembros.
- Dato: hay regla de conflicto de interés para **referidores** (deben declararlo; no descalifica) y para el **uso de fondos de capítulo**.
- Dato: según el resumen de la ronda 45, por quinta ronda seguida los premiados de Open coincidieron con los 8 más votados por la comunidad. En la práctica el voto pesa. Confirmado (auditor).
- Dato: los miembros de proyectos financiados pueden subir de nivel de votante; el SCF puede anular premios por conflictos no declarados de un referidor.
- **No encontrado:** una regla de abstención para panelistas, delegados o votantes. Se buscaron "conflict", "recus", "impartial", "own project" y "affiliat" en el manual. Puede existir en un documento que no leímos.
- Fuente: https://stellar.gitbook.io/scf-handbook (páginas de Build Award, Quarterly Governance Process, Verified Members y Referral Program). Confirmado por mí el Build Award, el programa de referidos y los Instawards; el resto, Confirmado (subagente).

### 7.8 Qué debería tener Fidedigno para parecerse a lo que gana

- Evidencia en testnet en el README: IDs de contrato o direcciones con link al explorador (lo exigen las bases).
- Una demo de menos de 3 minutos que muestre un error real y su explicación, no un recorrido de pantallas.
- Un usuario con nombre: "el dev que construye solo su primera dApp" (20 % del puntaje es problema e impacto).
- Uso de Stellar más profundo que leer el RPC: simulación, spec del contrato, TTL, autorizaciones (25 % del puntaje).
- Decir qué es real y qué es simulado, y qué código es previo al 14/11.
- Algunos tests y un CI simple: el 68 % de los ganadores tiene tests.

Pasos de relación con la comunidad (sin prometer resultados):
- Revisar hoy si la inscripción y el registro del repo están hechos y cómo se cumple el requisito de un integrante peruano o residente.
- Entrar al capítulo de Perú o al de Argentina del programa de embajadores y mostrar avances en sus reuniones. Es el único camino escrito hacia un Instaward.
- Hacerse miembro verificado del SCF (Discord, red social y wallet).
- Proponer la idea en ideas.stellarlight.xyz, que es donde la guía manda las herramientas sin RFP.
- Si más adelante se apunta al SCF Build, conseguir un referidor aprobado: sin referido se puede; en la ronda 45 el 63 % de los premiados vino con uno.

---

## 8. Qué le conviene hacer para el Codember

1. **Primero la elegibilidad.** Si la inscripción y el registro del repo no se hicieron antes del 25/11, no hay entrega posible y el resto no aplica. Si no hay un integrante peruano o residente, tampoco hay premio.
2. **Si es elegible:** presentar la extensión con la Idea 1 como centro, porque tiene el conteo más alto de issues y una demo clara. Solo cuenta lo hecho desde el 14/11; lo anterior se declara.
3. **Ajustar la expectativa.** Son 300 USD y hay un indicio débil de que las herramientas ganan menos que otras categorías. Inferencia: el objetivo razonable es quedar visible ante el capítulo de Perú y la "Clínica de Instawards" que mencionan las bases.
4. **Si no es elegible:** no se pierde el camino de fondo. Instaward por el capítulo (1.000 a 5.000 USD para un sprint de 30 días) y después SCF Build, que es donde se financian herramientas. Ojo: en esta edición, un proyecto con Instaward no es elegible.
5. **La condición "rentable" no se cumple hoy.** No hay datos de devs de Stellar pagando por herramientas, y las extensiones equivalentes en redes grandes tienen menos de 20 usuarios. La decisión de construir o no es tuya.

---

## 9. Qué faltó y por qué

- Ganadores de cuatro hackathons grandes de la región (no publicados; DoraHacks rechaza lecturas automáticas).
- Jurados del Codember y de casi todos los eventos de Latinoamérica (no publicados).
- País y tamaño real de cada equipo.
- Discord de Stellar (no se revisó) y Chrome Web Store por búsqueda interna.
- Solana, Bitcoin, Hedera, TON, Cardano, NEAR y Avalanche a fondo.
- Fondos de la SDF fuera del SCF (Matching, Enterprise), programas de la BAF y OnlyDust.
- Contratos e invocaciones Soroban en mainnet.
- Fechas de cada ronda del SCF.

---

## 10. Fuentes

Abiertas por mí:
- Bases del Codember Perú: https://stellar.mintedinpe.com/codember/bases y https://stellar.mintedinpe.com/codember
- Demo Day del Codember: https://luma.com/91g1mbx3
- Build Hub de Perú y showcase: https://stellar.mintedinpe.com/ y https://stellar.mintedinpe.com/proyectos
- SCF Build Award: https://stellar.gitbook.io/scf-handbook/scf-awards/build-award
- Programa de referidos: https://stellar.gitbook.io/scf-handbook/scf-awards/build-award/referral-program
- Reglas de Instawards: https://stellar.gitbook.io/scf-handbook/scf-awards/instawards/official-rules
- Resumen de la ronda 45: https://medium.com/stellar-community/scf-45-round-recap-1ecf281821ab
- API de Stellar Light (hackathons, ganadores, proyectos, análisis): https://stellarlight.xyz/api/openapi.json
- API de GitHub para los 243 repos (ver CSV).

Abiertas por subagentes de Claude:
- Manual del SCF y del programa de embajadores: https://stellar.gitbook.io/scf-handbook/llms.txt y https://stellar.gitbook.io/ambassador-program/llms.txt
- Capítulos: https://stellar.gitbook.io/ambassador-program/chapters/latin-america/peru-chapter y .../argentina-chapter
- Mentores y jurados de HackMeridian 2026: https://www.hackmeridian.com/mentors
- Stellar Lab: https://developers.stellar.org/docs/tools/lab/index
- Chrome Web Store (fichas de DApp Inspector, Polkadot JSON-RPC DevTools, Rabby, Pocket Universe, Wallet Guard, Revoke)
- Tenderly: https://tenderly.co/pricing ; Phalcon: https://blocksec.com/phalcon/explorer ; Sui: https://docs.sui.io/references/ide/debugger
- Defender: https://www.openzeppelin.com/news/defender-sunset-faq
- Galxe: https://help.galxe.com/en/articles/11568587-business-overview
- Pocket Universe: https://www.kerberus.com/mobile/terms-of-use y The Block (21/8/2025)
- Stellar Wave: https://www.drips.network/wave/stellar
- Issues de GitHub citados en la sección 3 y los 33 repos de la sección 7.4.

Solo de agentes gratis o terceros (Sin confirmar): precios de Galxe Verified Space y Layer3 (Zealy), cifras de desarrolladores activos, compra de Wallet Guard, Retro Funding de Optimism.
