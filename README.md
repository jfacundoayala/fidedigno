<p align="center"><img src="garantia-web/public/logo-256.png" alt="Logo de Fidedigno" width="112" /></p>

# Fidedigno — garantía de alquiler en soles sobre Stellar

> En Perú la garantía de alquiler queda en manos del propietario y vuelve si él quiere. Fidedigno la guarda en un contrato de Stellar sin administrador, donde solo se descuenta lo que se prueba y, si nadie reclama a tiempo, el dinero vuelve solo al inquilino.

**El problema.** En Lima el alquiler promedio es de S/ 3,356 (Urbania, abril de 2026) y lo habitual es dejar dos meses de garantía, unos S/ 6,700. Fuera del FUA del DL 1177, que es opcional, ninguna ley regula ese depósito. El proyecto 4962 se aprobó en comisión el 17/4/2026 y todavía no es ley. Si el propietario no devuelve, al inquilino le quedan una carta notarial y un juicio que cuesta más que lo reclamado. Del otro lado, la morosidad de los inquilinos de Lima llegó al 30.8% en 2025 ([La República](https://larepublica.pe/economia/2026/06/19/morosidad-en-alquileres-llego-a-308-en-lima-durante-2025-3-de-cada-10-inquilinos-incumplieron-pagos-como-proteger-tu-departamento-hnews-980647)) y el propietario tampoco sabe si va a cobrar.

**Para quién.** Fidedigno tiene dos clientes ideales.
- **El inquilino**, que deja dos meses de garantía y quiere recuperarlos sin depender de la buena voluntad de nadie. El 16.3% de los hogares del Perú alquila (INEI) y entre los hogares venezolanos esa cifra llega al 93.1% (INEI, ENPOVE 2022).
- **Las inmobiliarias y administradoras de Lima**, que pagan una tarifa fija de S/ 150 a S/ 250 por garantía. Fidedigno les da confianza y transparencia sobre cada depósito, y un inquilino que cuida más el inmueble porque sabe que cada daño probado se descuenta con reglas claras.

**Por qué lo usaría el propietario.** Hoy la garantía en efectivo se gasta y, si el inquilino se va debiendo, no hay de dónde cobrar. En Fidedigno el dinero existe, está bloqueado y se cobra rápido cuando hay deuda probada, sin juicio.

![Portada de Fidedigno con la garantía N.º 2, que volvió sola al inquilino](docs/img/portada.png)

**Stellar Codember Perú 2026** · Soroban · PEN de prueba en Testnet

## Links

| | |
|---|---|
| **App en vivo** | **[fidedigno-codember.vercel.app](https://fidedigno-codember.vercel.app)**. Toca **Probar sin billetera**: crea un propietario y un inquilino de prueba y cambias de rol con un clic, sin instalar nada |
| **Repositorio** | [github.com/jfacundoayala/fidedigno](https://github.com/jfacundoayala/fidedigno) |
| Contrato | [`CCYHYD6MZ52SONJJWAAXZGETMHC3JQVPEXAQDT6JCQCQMQJLBWURKIFC`](https://stellar.expert/explorer/testnet/contract/CCYHYD6MZ52SONJJWAAXZGETMHC3JQVPEXAQDT6JCQCQMQJLBWURKIFC) en Stellar Testnet, con **código verificado** en stellar.expert y "Verified Build" en [Stellar Lab](https://lab.stellar.org/r/testnet/contract/CCYHYD6MZ52SONJJWAAXZGETMHC3JQVPEXAQDT6JCQCQMQJLBWURKIFC) |
| **Demo en la red** | Tres casos completos (reclamo con laudo, devolución automática y acuerdo) con cada transacción en [`docs/evidencia/testnet.md`](docs/evidencia/testnet.md) |
| **Video pitch (2:36)** | [Ver en Google Drive](https://drive.google.com/file/d/1rhqNlT5w9wITQ_lN25fPm_w4tUj3cpuT/view?usp=sharing) · [MP4 1080p en el repo](docs/video/fidedigno-pitch.mp4) |
| **Document** | Resumen del proyecto en una página, en la [carpeta pública de Google Drive](https://drive.google.com/drive/folders/1XsZD_8AEpbihOoJTgMdr6wB-RD80t_OG) |
| **Demo** | Qué probar en dos minutos y los tres casos reales en [`docs/demo.md`](docs/demo.md) |
| **Business model** | Quién paga, precios, proyección a 3 años y cómo llegamos al mercado en [`docs/business.md`](docs/business.md) |
| Roadmap | Metas a corto, mediano y largo plazo en [`docs/roadmap.md`](docs/roadmap.md) |
| Pitch | Historia, cliente ideal, por qué ahora, por qué nosotros y parte técnica en [`docs/pitch.md`](docs/pitch.md) |
| Auditorías | Devin, Stellar Raven, revisión de código, Google y Cloudflare en [`docs/auditorias.md`](docs/auditorias.md) |
| Research | De dónde sale cada regla y proyectos parecidos en [`docs/research.md`](docs/research.md) |

## Qué hace

1. **Crear.** El propietario fija inquilino, árbitro, renta, monto, fecha de fin, plazos y la huella SHA-256 del contrato de alquiler y del acta de entrada. El contrato **rechaza más de tres rentas**.
2. **Depositar.** El inquilino lee los términos en palabras y firma esos mismos valores. Si algo cambió, la operación falla.
3. **Salida.** Antes de la fecha de fin hacen falta las dos firmas sobre la misma acta, así nadie da por terminado el alquiler a espaldas del otro. La prórroga funciona igual.
4. **Reclamo.** El propietario solo puede descontar renta impaga, servicios, daños o limpieza, cada rubro con la huella de su prueba. **Lo que no reclama vuelve en el acto.** Si no reclama a tiempo, cualquiera ejecuta la devolución del 100%.
5. **Disputa.** El inquilino acepta o disputa. Se cierra con lo firmado en la conciliación gratuita del MINJUS o con el laudo de un árbitro, que reparte entre cero y lo reclamado. **Si el laudo no llega a tiempo, todo vuelve al inquilino.**
6. **Historial.** Cada garantía cerrada suma a un historial público de la cuenta, sin datos personales, que el inquilino lleva a su próximo alquiler. Solo cuentan las que tuvieron el depósito bloqueado al menos la duración mínima fijada al desplegar (30 días en producción), así nadie fabrica historial cerrando garantías en minutos.

**Límite del historial.** El historial cuenta cierres; no prueba que detrás haya un alquiler real. Con plata y tiempo reales, dos cuentas de la misma persona todavía pueden construirlo: cada cierre le cuesta al menos S/ 100 bloqueados durante la duración mínima. Por eso conviene leerlo junto con las contrapartes y los montos de cada cierre, que son públicos en los eventos del contrato. La duración mínima entra en el próximo despliegue; el contrato publicado hoy en Testnet suma cada cierre.

Cada estado tiene una salida por defecto, así que **nadie puede trabar el dinero quedándose callado**.

**Resultados en Testnet**
- Caso 1. Salida anticipada con dos firmas, reclamo de S/ 620 en tres rubros, disputa y **laudo de S/ 300**. El resto volvió al inquilino.
- Caso 2. Nadie reclamó y **un tercero devolvió el 100% al inquilino** al vencer la ventana.
- Caso 3. Reclamo de S/ 1,000, disputa y **acuerdo de S/ 500** con la huella del acta de conciliación.

## Por qué blockchain

| Pregunta | Respuesta |
|---|---|
| ¿Quién desconfía de quién? | El inquilino no confía en que el propietario devuelva la garantía. El propietario no confía en que el inquilino pague lo que debe al irse |
| ¿Qué evento dispara algo en la cadena? | Vencer un plazo, un reclamo con prueba, la firma de las dos partes o un laudo. Cada uno mueve los soles según reglas que nadie puede cambiar |
| ¿Qué pasa si alguien no cumple? | Si el propietario calla, el dinero vuelve al inquilino. Si el inquilino calla ante un reclamo, el reclamo queda firme. Si el árbitro no decide, todo vuelve al inquilino |
| ¿Quién paga o cobra, y cuánto? | El inquilino deposita hasta tres rentas. El propietario cobra solo lo reclamado con prueba o lo que fije el laudo. La administradora paga la tarifa por garantía |

Sin la cadena, el depósito dependería de la palabra del propietario o de una cuenta de la inmobiliaria. Con ella, el contrato no tiene administrador, su código no se puede modificar y cada movimiento queda público.

## Diseñado con Stellar Raven

Stellar Raven, el asistente del ecosistema Stellar, fue la base del diseño de Fidedigno. Lo usamos en cada etapa.

| Etapa | Qué aportó Raven |
|---|---|
| **Idea de negocio** | Comparó la propuesta con el directorio de proyectos, las postulaciones al SCF y los hackatones de Stellar. Ningún proyecto ofrece garantías de alquiler con reglas locales y en soles. Por eso la presentamos como pagos de alquiler en soles y no como un escrow más |
| **Integración con la red** | Encontró el PEN de Anclap, respaldado en soles y con 41,435 cuentas, como moneda para mainnet. Guió el uso del Stellar Asset Contract, del `stellar.toml` (SEP-1) y del build verificado (SEP-55) |
| **Funciones del contrato** | Su revisión de la versión 0.1 dio origen a la 0.2.0, con plazo mínimo fijado en cada despliegue, huella del laudo en el cierre, cobro por `retirar` cuando un pago no llega y un evento en cada paso |
| **Camino después del hackatón** | Mapeó Instawards y el Integration Track del SCF como próximos pasos |

## Stellar en el proyecto

| Pieza | Uso |
|---|---|
| **Contrato Soroban** | `contracts/garantia` guarda cada garantía, mide plazos con la hora del ledger, exige `require_auth` a cada rol y emite un evento en cada paso. Sin admin ni upgrade |
| **PEN y su Stellar Asset Contract** | El depósito, los descuentos y las devoluciones son transferencias de un token SEP-41 fijado al desplegar el contrato |
| **Cuentas** | Líneas de confianza con Horizon y firma con **Stellar Wallets Kit** (Freighter, xBull, Albedo, LOBSTR y otras) |
| **SEP-1** | La web publica [`stellar.toml`](https://fidedigno-codember.vercel.app/.well-known/stellar.toml) y la cuenta emisora del PEN de prueba apunta a ese dominio |
| **Build verificado (SEP-55)** | El release lo compila el workflow oficial de stellar.expert con atestación de GitHub. El hash desplegado es el del [release v0.4.0](https://github.com/jfacundoayala/fidedigno/releases/tag/v0.4.0_fidedigno-garantia_cli28.1.0) |
| **Mainnet** | El PEN de **Anclap** (`PEN:GA4TDPNUCZPTOHB3TKUYMDCRVATXKEADH7ZEYEBWJKQKE2UBFCYNBPEN`), respaldado en soles, con depósito y retiro bancario por SEP-24. Ya lo tienen 41,435 cuentas |

## Arquitectura

```mermaid
flowchart LR
    subgraph Navegador["Navegador · garantia-web"]
        UI["Pantallas de propietario,<br/>inquilino y árbitro"]
        ACTA["Acta por ambiente<br/>y hashes SHA-256 locales"]
    end
    KIT["Stellar Wallets Kit"]
    RPC["Soroban RPC"]
    HZ["Horizon"]
    subgraph Red["Stellar Testnet"]
        G["Contrato garantia<br/>sin admin ni upgrade"]
        SAC["SAC del PEN<br/>token SEP-41"]
        C["Canilla de PEN<br/>solo Testnet"]
    end
    UI --> ACTA
    UI --> KIT --> RPC --> G
    G -- "transferencias" --> SAC
    C -- "mint" --> SAC
    UI --> HZ
```

En la cadena solo quedan huellas, montos y direcciones. Nunca nombres, DNI ni fotos. Los archivos de prueba no salen del dispositivo.

## Correr

Contratos, solo con Docker y Bash

```bash
bash scripts/contratos.sh test                                # 55 pruebas (54 de la garantía y 1 de la canilla) de estados, errores, bordes de plazos y abusos
bash scripts/contratos.sh build                               # compila los .wasm en wasm/
bash scripts/contratos.sh script scripts/garantia-testnet.sh  # despliega en Testnet y recorre los tres casos
```

Web, con Node.js 22.18 o superior

```bash
cd garantia-web
npm install
npm run dev        # http://localhost:5175
```

La web usa el despliegue público de Testnet. La forma más rápida es **Probar sin billetera**: genera dos cuentas de prueba en el navegador (las claves quedan solo ahí), las fondea y les da PEN de prueba. Con billetera propia, conecta Freighter, xBull o Albedo en Testnet (MetaMask no aparece porque su conector de Stellar solo funciona en Mainnet); la cuenta se prepara sola al conectar y luego repites con una segunda cuenta que hará de inquilino. Al crear la garantía sale un link para el inquilino, que lo abre y deposita. Los **plazos de demo** son de tres minutos.

## Real vs simulado

| Real | Simulado |
|---|---|
| Contrato desplegado y verificado en Stellar Testnet | El PEN es de prueba y lo entrega una canilla |
| Tres casos completos con transacciones públicas | Las pruebas de cada reclamo son archivos de ejemplo |
| Cifras de alquiler, morosidad y hogares de Lima con fuente | Los plazos de la demo duran minutos. En producción serían días |
| Reglas tomadas de normas de Perú, Brasil, Australia y el Reino Unido | El árbitro es una cuenta de prueba, no un árbitro de Arbitra Perú |

## Calidad

- **55 pruebas** de los contratos (54 de la garantía y 1 de la canilla) y **44 de la web** (`npm test` en `garantia-web`) en verde, y CI en cada push, con Actions fijadas por commit y dependencias bloqueadas.
- **Código verificado** en stellar.expert y Stellar Lab.
- **Web publicada** con 100 en buenas prácticas y SEO y 98 en accesibilidad en Google PageSpeed, y sin riesgos en Cloudflare URL Scanner.
- **Auditorías** con Devin, Stellar Raven, la guía de seguridad de Stellar, una revisión de código en dos ejes y un interrogatorio de 95 preguntas. Ninguna encontró una forma de robar ni de trabar el dinero. El detalle está en [Auditorías](docs/auditorias.md) y la auditoría externa llega antes de mainnet.

## Estructura

```
contracts/garantia     contrato Soroban y sus 54 pruebas
contracts/pen-prueba   canilla de PEN de prueba, solo Testnet
garantia-web/          app web (Vite, TypeScript, stellar-sdk y Stellar Wallets Kit)
scripts/               Docker, despliegue y casos de punta a punta
docs/                  pitch, business model, roadmap, demo, auditorías, research y evidencia
```

## A dónde vamos

Fidedigno ya funciona en Testnet. Este es el camino para que cada garantía de alquiler del Perú quede protegida. Las metas medibles de cada plazo están en el [roadmap](docs/roadmap.md).

**Etapa 1. Piloto en Lima**
- Cinco administradoras de Lima Moderna usan Fidedigno en sus contratos nuevos, con precio y flujo validados junto a ellas.
- Soles reales con el PEN de Anclap, con depósito y retiro bancario por SEP-24 desde la web, después de una auditoría externa del contrato, con pausa de emergencia y un plan ante cualquier congelamiento de fondos por parte del emisor.
- Devolución automática al vencer el plazo, con un servicio que la ejecuta solo. El contrato ya permite que cualquiera la ejecute y nadie la puede frenar.
- Avisos automáticos por correo y WhatsApp con el plazo que le queda a cada parte.
- Árbitros de un centro de arbitraje que firman desde su billetera, con tarifa fija y plazo conocido, elegidos de una lista que las dos partes ven antes de firmar.
- Plazos mínimos de 72 horas y 30 días de duración mínima para el historial, fijados en el contrato de mainnet.

**Etapa 2. Fácil para cualquiera**
- Billeteras con passkeys. El inquilino entra con su huella o su rostro, sin frases secretas.
- Pago con USDC o XLM. El inquilino deposita con el activo que ya tiene y la web lo convierte a PEN en el DEX de Stellar con un path payment, en el mismo paso. El propietario sigue recibiendo soles.
- Garantías en USDC para los contratos pactados en dólares. El contrato ya acepta cualquier activo de Stellar fijado al desplegar, así que es un despliegue nuevo y no un cambio de código.
- Actas de entrada y salida con fotos fechadas desde el celular, así cada prueba llega con su contexto.
- Tope por rubro, así ningún concepto se lleva más de lo que corresponde.
- Panel para administradoras con todas sus garantías, alertas y exportación de actas.
- Plazo de reclamo pensado para cubrir el último recibo de servicios.
- Sin comisiones para el inquilino. Fidedigno paga las comisiones de red y las reservas de su cuenta con las transacciones patrocinadas de Stellar, así nadie necesita comprar XLM para dejar su garantía.
- Ingreso con la billetera por SEP-10 en el panel de las administradoras, sin usuario ni contraseña.
- Seguimiento en vivo de cada garantía a partir de los eventos del contrato, que alimentan el panel, los avisos y la devolución automática.

**Etapa 3. Reputación y región**
- Historial verificado. El inquilino vincula su cuenta con su identidad, con su consentimiento, y su buen historial le abre mejores alquileres y garantías más bajas.
- Integración con el software de gestión que ya usan las inmobiliarias.
- Todo el Perú y después la región. El contrato funciona con cualquier activo de Stellar, así que cada país puede usar su moneda local con su ancla.

## Cómo cuida a cada parte

- **Al inquilino.** Si nadie reclama a tiempo, recupera el 100%. Solo se descuenta lo que se prueba, con tope y derecho a disputar.
- **Al propietario.** El dinero existe y queda bloqueado desde el primer día. Lo que se le debe de verdad lo cobra con prueba, sin juicio.
- **A la inmobiliaria.** Cada movimiento es público y nadie puede cambiar las reglas. Menos peleas al cierre y más confianza para alquilar.

## Equipo

- Juan Facundo Ayala ([@jfacundoayala](https://github.com/jfacundoayala))
- Daniel Marron ([@yughiyami](https://github.com/yughiyami))

## Uso de IA

- **Claude** (Anthropic) en la investigación, el contrato, las pruebas, la web y la documentación.
- **Devin** (Cognition) en la auditoría del contrato, la web y los workflows.
- **Stellar Raven** para auditar nuestra integración con Stellar, plan de negocios y uso correcto de la red.

El equipo definió la idea, el alcance y las reglas, y revisó el código y cada fuente. El repositorio empezó el 26/11 con otra propuesta del mismo evento, detallada en [`docs/origen.md`](docs/origen.md).

Licencia [MIT](LICENSE).
