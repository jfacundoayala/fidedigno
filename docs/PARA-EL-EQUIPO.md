# Fidedigno de principio a fin

**Tu garantía de alquiler en soles vuelve sola**

Stellar Codember Perú 2026 · entrega el 4/12/2026 a las 23:59 de Lima en APEX

Este documento junta en un solo lugar la idea, la web, el repositorio y el estado de la entrega, para que cualquiera del equipo pueda entender el proyecto, probarlo y defenderlo sin leer todo lo demás.

| | |
|---|---|
| **Web** | https://fidedigno-codember.vercel.app |
| **Repositorio** | https://github.com/jfacundoayala/fidedigno |
| **Contrato en Testnet** | `CCYHYD6MZ52SONJJWAAXZGETMHC3JQVPEXAQDT6JCQCQMQJLBWURKIFC` |
| **Código verificado en stellar.expert** | https://stellar.expert/explorer/testnet/contract/CCYHYD6MZ52SONJJWAAXZGETMHC3JQVPEXAQDT6JCQCQMQJLBWURKIFC |
| **Build verificado en Stellar Lab** | https://lab.stellar.org/r/testnet/contract/CCYHYD6MZ52SONJJWAAXZGETMHC3JQVPEXAQDT6JCQCQMQJLBWURKIFC |
| **Evidencia con cada transacción** | https://github.com/jfacundoayala/fidedigno/blob/main/docs/evidencia/GARANTIA-TESTNET.md |
| **Documento persuasivo del proyecto** | https://github.com/jfacundoayala/fidedigno/blob/main/docs/PROYECTO.md |

---

## 1. La idea en una frase

Fidedigno guarda la garantía del alquiler en un contrato de Stellar con reglas fijas. Si el propietario no reclama a tiempo, el depósito vuelve solo al inquilino. Si reclama, solo descuenta rubros permitidos y con prueba, y cuando no hay acuerdo decide un árbitro con tope.

## 2. La historia que resolvemos

*Un caso ilustrativo con cifras reales de Lima.*

Lucía alquila en Jesús María y entregó dos meses de garantía. Al irse deja todo en orden y el propietario deja de contestar. Para recuperar su dinero le quedan una carta notarial y un juicio que cuesta más que lo que reclama.

Jorge, el propietario, tuvo antes un inquilino que se fue debiendo tres meses de renta y la luz, y la garantía en efectivo ya se había gastado.

Hoy los dos pierden. Fidedigno hace que ninguno dependa de la buena voluntad del otro.

## 3. El problema con números

- En Lima el alquiler promedio ronda **S/ 3,356** y lo habitual son **dos meses de garantía**, unos **S/ 6,700** por contrato (Urbania, abril de 2026).
- **Fuera del FUA del DL 1177, que es opcional, ninguna ley peruana regula cómo se usa ni cómo se devuelve ese depósito.** Si no hay acuerdo, gana quien tiene el dinero.
- La morosidad de inquilinos en Lima llegó a **30.8% en 2025**, así que el propietario también necesita respaldo.
- El **16.3% de los hogares del Perú alquila** (INEI, Censo 2017) y entre los hogares venezolanos **alquila el 93.1%** (INEI, ENPOVE 2022). Son quienes más dependen de la garantía y quienes menos historial pueden mostrar.
- El proyecto de ley 4962 propone un tope de tres rentas. Se aprobó en comisión el 17/4/2026, pero todavía no es ley y no dice cómo hacerlo cumplir.

## 4. Para quién es

| | Quién | Qué le duele | Por qué nos elige |
|---|---|---|---|
| **Inquilino** (cliente ideal) | Profesionales jóvenes y familias migrantes | No saben si recuperarán su depósito | La devolución es automática y cada cierre construye historial |
| **Inmobiliaria o administradora** (cliente ideal, paga) | Lima Moderna, con 20 a 300 departamentos | Cada fin de contrato es una discusión que consume horas y reputación | Confianza y transparencia sobre cada depósito, inquilinos que cuidan más el inmueble y cierres sin conflicto |
| **Propietario** | Particulares con uno o dos inmuebles | Cobrar deudas reales sin juicio | El dinero existe, está bloqueado y se cobra rápido cuando la deuda está probada |

## 5. Cómo funciona

1. **Crear.** El propietario fija inquilino, árbitro, renta, monto, fecha de fin, plazos y las huellas del contrato de alquiler y del acta de entrada. El contrato rechaza más de tres rentas.
2. **Depositar.** El inquilino ve los términos en palabras y **firma esos mismos términos**. Si algo cambió a último momento, el depósito falla.
3. **Salida.** Antes de la fecha de fin hacen falta las dos firmas. Una parte propone la salida con el acta y la otra confirma el mismo documento. La propuesta vence si nadie la acepta a tiempo.
4. **Silencio o conformidad.** Con conformidad del propietario, el 100% vuelve en el acto. Si vence la ventana sin reclamo, **cualquiera puede ejecutar la devolución completa**, incluso el inquilino con un clic.
5. **Reclamo con prueba.** El propietario solo puede reclamar renta impaga, servicios, daños o limpieza, de uno a diez rubros, cada uno con la huella de su prueba. Lo que no reclama vuelve al inquilino en la misma transacción.
6. **Respuesta.** El inquilino acepta o disputa. Cualquier oferta de acuerdo dentro del plazo, venga de quien venga, abre la disputa, así nadie pierde su plazo por negociar. Si calla, el reclamo queda firme.
7. **Acuerdo o laudo.** Se ejecuta lo firmado en la conciliación gratuita del MINJUS o decide el árbitro, que reparte entre cero y lo reclamado. Si el árbitro no decide a tiempo, todo vuelve al inquilino. La huella del laudo o del acta queda guardada en la cadena.
8. **Historial.** Cada cierre suma a un historial público por cuenta, sin datos personales.

**Ningún estado se traba.** Cada paso tiene una salida por defecto y nadie puede retener el dinero quedándose callado. Si un pago no puede llegar porque la cuenta perdió su línea de confianza, ese monto queda a nombre de su dueño y lo retira cuando quiera, incluso hacia otra cuenta suya.

### De dónde salen las reglas

| Regla | Antecedente |
|---|---|
| Tope de tres rentas | Proyecto de ley 4962 (Perú) y Ley 8.245, art. 38 (Brasil) |
| Prueba por rubro, contra el acta de entrada | Victoria, Australia, vigente desde el 13/10/2026 |
| Si nadie responde, se paga solo | Nueva Gales del Sur, Australia |
| Rubro limpieza | Primera causa de disputas en el TDS del Reino Unido (54%) |
| Lo no discutido se paga ya | DL 1177 (FUA) |
| Primero el acuerdo, después el árbitro | Conciliación gratuita del MINJUS y Arbitra Perú |
| Quien resuelve no puede ser parte | Patrón de roles de Trustless Work en Stellar |

## 6. Por qué blockchain y por qué Stellar

| Ventaja | Sin blockchain | Con Fidedigno |
|---|---|---|
| Nadie custodia el dinero | Lo guarda el propietario, una inmobiliaria o un banco | Lo guarda un contrato sin administrador |
| Las reglas se cumplen solas | El inquilino reclama, notifica y litiga | Al vencer el plazo, la devolución se ejecuta sin pedir permiso |
| Prueba inalterable | Actas y recibos se pierden o se discuten | La huella de cada documento queda con fecha |
| Costo mínimo | Notarios, bancos y abogados | Fracciones de centavo por operación |
| Reputación que viaja | El buen inquilino empieza de cero | Su historial es público y verificable |

Stellar suma lo que otras redes no tienen juntas. Activos reales como el sol tokenizado con su Stellar Asset Contract, entrada y salida bancaria por anclas con SEP-24, confirmación en segundos y comisiones mínimas. El PEN de Anclap ya lo tienen **41,435 cuentas** (Stellarlight, 3/12/2026).

## 7. Frente a otros

| | Moneda | Reglas de alquiler | Si nadie actúa |
|---|---|---|---|
| **Fidedigno** | Soles | Tope de tres rentas, rubros con prueba, doble firma | Vuelve solo al inquilino |
| Trustless Work | USDC | Las define cada integrador | Lo define cada integrador |
| Blendlord, Pledge, SafeTrust, BeTrustless (hackatones) | USDC | Escrow genérico | No documentado |
| Mica (México, financiado por el SCF) | Pesos mexicanos | Póliza que protege solo al propietario | No custodia el depósito |
| Finaer, Hoggax, Obligo | Moneda local | Reemplazan la garantía con una cuota | No aplica |

Ninguno trabaja en soles ni escribe en el contrato las reglas de una ley de alquiler.

## 8. Modelo de negocio

- **Tarifa fija por garantía** de S/ 150 a S/ 250, que paga el propietario o la administradora.
- **Plan mensual para administradoras** con panel, alertas y exportación de actas.
- **Lo que no hacemos.** No invertimos el depósito, no cobramos porcentaje y no lo reemplazamos con un crédito.

El próximo paso es validar precio y flujo con cinco administradoras de Lima.

---

## 9. La web

https://fidedigno-codember.vercel.app

| Pantalla | Para qué sirve |
|---|---|
| **Portada** | Explica la idea con una animación de una garantía que vuelve sola |
| **Crear garantía** | El propietario arma la garantía, adjunta el contrato y el checklist del acta de entrada por ambiente |
| **Ver una garantía** | Muestra el estado, los montos, las huellas de cada documento, el historial y los botones de cada rol |
| **Cláusula arbitral** | Genera el texto modelo para el contrato de alquiler |

Los archivos nunca salen del celular o la computadora. La web calcula su huella SHA-256 y solo esa huella viaja al contrato. Nunca nombres, DNI ni fotos.

### Pruébala en dos minutos

1. Abre **Ver una garantía** y busca la **N.º 1**, la **N.º 2** o la **N.º 3**. Son los tres casos reales de Testnet (laudo, devolución automática y acuerdo).
2. Para crear una propia, instala Freighter en modo Testnet, fondea la cuenta con Friendbot y toca **Preparar mi billetera**, que habilita los soles de prueba y te da 10,000. Repite con una segunda cuenta, que será el inquilino. Al crear la garantía sale un link para enviarle al inquilino, que lo abre y deposita.
3. Con la primera cuenta crea una garantía con los **plazos de demo** de tres minutos.
4. Con la segunda cuenta revisa los términos, deposita y propone la salida.
5. Vuelve a la primera cuenta y confirma esa salida. Si no reclamas, al vencer la ventana cualquiera puede devolver el 100% al inquilino.

**Lighthouse en celular.** Rendimiento 88 con 4G lento simulado, accesibilidad 100, buenas prácticas 100 y SEO 100.

---

## 10. El repositorio

https://github.com/jfacundoayala/fidedigno

| Carpeta o archivo | Qué hay |
|---|---|
| `contracts/garantia` | El contrato en Rust (soroban-sdk 28) y sus 50 pruebas |
| `contracts/pen-prueba` | La canilla que reparte PEN de prueba en Testnet |
| `garantia-web` | La web en Vite y TypeScript con Stellar Wallets Kit |
| `scripts/contratos.sh` | Pruebas, compilación y operación dentro de Docker, sin instalar Rust |
| `scripts/garantia-testnet.sh` | Despliega en Testnet y recorre los tres casos |
| `docs/PROYECTO.md` | La historia completa para jurados e inversores |
| `docs/INVESTIGACION.md` | Las fuentes legales y de mercado |
| `docs/evidencia/GARANTIA-TESTNET.md` | Cada transacción enlazada |
| `.github/workflows` | CI en cada cambio y el release verificable |

### Cómo correrlo

```bash
bash scripts/contratos.sh test                                # 51 pruebas
bash scripts/contratos.sh build                               # compila el wasm
bash scripts/contratos.sh script scripts/garantia-testnet.sh  # despliega y recorre los tres casos
cd garantia-web && npm ci && npm run dev                      # la web en local
```

Solo hace falta Docker para el contrato y Node 22 para la web.

---

## 11. La parte técnica

### Arquitectura

```mermaid
flowchart LR
    subgraph Navegador["Navegador · garantia-web"]
        UI["Pantallas de propietario,<br/>inquilino y árbitro"]
        ACTA["Checklist por ambiente<br/>y huellas SHA-256 locales"]
    end
    KIT["Stellar Wallets Kit"]
    RPC["Soroban RPC"]
    HZ["Horizon"]
    subgraph Red["Stellar"]
        G["Contrato garantia<br/>sin admin ni upgrade"]
        SAC["SAC del PEN"]
    end
    UI --> ACTA
    UI --> KIT --> RPC --> G
    G -- "transferencias" --> SAC
    UI --> HZ
```

### Ciclo de vida

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Creada
    Creada --> Cancelada : el propietario cancela
    Creada --> Activa : el inquilino firma y deposita
    Activa --> EnSalida : salida con dos firmas antes del fin
    EnSalida --> Cerrada : conformidad o ventana vencida
    EnSalida --> Reclamada : reclamo con prueba
    Reclamada --> Cerrada : aceptado o firme
    Reclamada --> EnDisputa : disputa o propuesta de acuerdo
    EnDisputa --> Cerrada : laudo, acuerdo o plazo vencido
```

### Decisiones de ingeniería

- **Sin administrador ni actualización.** No existe una llave capaz de mover los fondos ni de cambiar las reglas.
- **Aceptar es firmar valores.** Quien acepta una salida, una prórroga o un acuerdo firma exactamente lo que vio.
- **Términos sellados.** El inquilino deposita firmando los términos completos.
- **Token y plazo mínimo fijos al desplegar.** Solo se acepta el PEN y cada plazo respeta un piso. En Testnet son dos minutos para la demo y en mainnet serían 72 horas.
- **Propuestas con vencimiento.** Nadie confirma meses después un acta vieja.
- **Estado antes que transferencia.** El cierre guarda el estado y el historial antes de mover dinero.
- **Cobro sin bloqueos.** Si un pago falla, queda retenido a nombre de su dueño para `retirar`.
- **Huella del cierre.** El laudo o el acta quedan fuera de la cadena y su SHA-256 queda en la garantía y en el evento `Cerrada`.

### Calidad y verificación

| Qué | Resultado |
|---|---|
| Pruebas automáticas | 51 en verde, con los bordes de cada plazo, intentos de abuso e invariantes de saldo |
| CI | Pruebas, wasm con el mismo CLI del release, tipos y build de la web en cada cambio |
| Testnet | Tres casos completos con cada transacción pública |
| Código verificado | El release lo compila el workflow oficial de stellar.expert con atestación SEP-55. [stellar.expert](https://stellar.expert/explorer/testnet/contract/CCYHYD6MZ52SONJJWAAXZGETMHC3JQVPEXAQDT6JCQCQMQJLBWURKIFC) lo marca como código verificado (commit `2d21d9e`) y Stellar Lab muestra "Verified Build" |
| Auditorías | Devin revisó contrato, web, workflows y documentos sin fallas críticas, y sus hallazgos se corrigieron. Stellar Raven evaluó la propuesta |

### Cómo lo cuidamos

- **Pruebas.** Solo se descuenta lo que se prueba, con tope por rubro y derecho a disputar. Las actas con fotos fechadas desde el celular están en la etapa 2.
- **Plazos.** La web muestra cuánto le queda a cada parte y el propietario avisa por WhatsApp. Los avisos automáticos llegan en la etapa 1.
- **Árbitro.** Las dos partes lo conocen antes de depositar, y los árbitros de un centro de arbitraje llegan en la etapa 1.
- **Moneda.** En producción el sol tokenizado lo emite una entidad regulada, el PEN de Anclap.
- **Historial.** Se lee junto con el monto y la duración, y en la etapa 3 se vincula a una identidad verificada.
- **Seguridad.** Contrato verificado, 51 pruebas y auditoría externa antes de mover fondos reales.

---

## 12. Equipo

- Juan Facundo Ayala (@jfacundoayala)
- Daniel Marron (@yughiyami)

Usamos asistencia de IA en la investigación, el código y la documentación, y revisamos las fuentes una por una. El repositorio empezó el 26/11 con otra propuesta del mismo evento, que quedó en la etiqueta `trabajo-previo-verificacion` y de la que la garantía no depende.

## 13. Lo que falta antes de entregar

- [ ] Grabar el video de la demo (dos o tres minutos) y pegar su link en APEX.
- [ ] Que Daniel pruebe la web con su propia billetera Freighter en Testnet y cuente qué no se entiende.
- [ ] Cargar la entrega en APEX con el texto de `ENTREGA-APEX.md`.

### Guion corto para el video

1. **El problema** (20 segundos). Dos meses de garantía sin reglas y un juicio como única salida.
2. **La solución** (20 segundos). Un contrato en soles que devuelve solo si nadie reclama.
3. **La demo** (90 segundos). Ver la garantía N.º 2 que volvió sola, crear una nueva, depositar y mostrar un reclamo con prueba.
4. **Por qué Stellar** (20 segundos). Soles reales con anclas, comisiones mínimas y código verificado.
5. **Cierre** (10 segundos). "Tu garantía de alquiler en soles vuelve sola."

## 14. A dónde vamos

Fidedigno ya funciona en Testnet. Este es el camino para que cada garantía de alquiler del Perú quede protegida.

**Etapa 1. Piloto en Lima**
- Cinco administradoras de Lima Moderna usan Fidedigno en sus contratos nuevos, con precio y flujo validados junto a ellas.
- Soles reales con el PEN de Anclap, con depósito y retiro bancario por SEP-24 desde la web, después de una auditoría externa del contrato.
- Devolución automática al vencer el plazo, con un servicio que la ejecuta solo. El contrato ya permite que cualquiera la ejecute y nadie la puede frenar.
- Avisos automáticos por correo y WhatsApp con el plazo que le queda a cada parte.
- Árbitros de un centro de arbitraje que firman desde su billetera, con tarifa fija y plazo conocido.

**Etapa 2. Fácil para cualquiera**
- Billeteras con passkeys. El inquilino entra con su huella o su rostro, sin frases secretas.
- Pago con USDC. La web lo convierte a PEN en el DEX de Stellar con un path payment y deposita en el mismo paso. El propietario sigue recibiendo soles.
- Actas de entrada y salida con fotos fechadas desde el celular, así cada prueba llega con su contexto.
- Panel para administradoras con todas sus garantías, alertas y exportación de actas.
- Plazo de reclamo pensado para cubrir el último recibo de servicios.

**Etapa 3. Reputación y región**
- Historial verificado. El inquilino vincula su cuenta con su identidad, con su consentimiento, y su buen historial le abre mejores alquileres y garantías más bajas.
- Integración con el software de gestión que ya usan las inmobiliarias.
- Todo el Perú y después la región. El contrato funciona con cualquier activo de Stellar, así que cada país puede usar su moneda local con su ancla.

**Fidedigno convierte la garantía en lo que siempre debió ser, un depósito que vuelve solo cuando se cumplen las reglas.**
