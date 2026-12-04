<p align="center"><img src="garantia-web/public/logo-256.png" alt="Logo de Fidedigno" width="112" /></p>

# Fidedigno — garantía de alquiler en soles sobre Stellar

> En Perú la garantía de alquiler queda en manos del propietario y vuelve si él quiere. Fidedigno la guarda en un contrato de Stellar sin administrador, donde solo se descuenta lo que se prueba y, si nadie reclama a tiempo, el dinero vuelve solo al inquilino.

**El problema.** En Lima el alquiler promedio es de S/ 3,356 (Urbania, abril de 2026) y lo habitual es dejar dos meses de garantía, unos S/ 6,700. Ninguna ley regula ese depósito. El proyecto 4962 se aprobó en comisión el 17/4/2026 y todavía no es ley. Si el propietario no devuelve, al inquilino le quedan una carta notarial y un juicio que cuesta más que lo reclamado. Del otro lado, la morosidad de los inquilinos de Lima llegó al 30.8% en 2025 ([La República](https://larepublica.pe/economia/2026/06/19/morosidad-en-alquileres-llego-a-308-en-lima-durante-2025-3-de-cada-10-inquilinos-incumplieron-pagos-como-proteger-tu-departamento-hnews-980647)) y el propietario tampoco sabe si va a cobrar.

**El cliente.** Las administradoras e inmobiliarias de Lima, que pagan una tarifa fija de S/ 150 a S/ 250 por garantía, y con ellas el inquilino y el propietario. El 16.3% de los hogares del Perú alquila (INEI) y entre los hogares venezolanos esa cifra llega al 93.1% (INEI, ENPOVE 2022).

![Portada de Fidedigno con la garantía N.º 2, que volvió sola al inquilino](docs/img/portada.png)

**Stellar Codember Perú 2026** · Soroban · PEN de prueba en Testnet

## Links

| | |
|---|---|
| **App en vivo** | **[fidedigno-codember.vercel.app](https://fidedigno-codember.vercel.app)**. Entra a **Ver una garantía** y busca la N.º 1, la N.º 2 o la N.º 3 |
| Contrato | [`CCYHYD6MZ52SONJJWAAXZGETMHC3JQVPEXAQDT6JCQCQMQJLBWURKIFC`](https://stellar.expert/explorer/testnet/contract/CCYHYD6MZ52SONJJWAAXZGETMHC3JQVPEXAQDT6JCQCQMQJLBWURKIFC) en Stellar Testnet, con **código verificado** en stellar.expert y "Verified Build" en [Stellar Lab](https://lab.stellar.org/r/testnet/contract/CCYHYD6MZ52SONJJWAAXZGETMHC3JQVPEXAQDT6JCQCQMQJLBWURKIFC) |
| Demo en la red | Tres casos completos (reclamo con laudo, devolución automática y acuerdo) con cada transacción en [`docs/evidencia/GARANTIA-TESTNET.md`](docs/evidencia/GARANTIA-TESTNET.md) |
| Video | Pendiente |
| Proyecto completo | Historia, cliente ideal, por qué ahora, por qué nosotros y modelo de negocio en [`docs/PROYECTO.md`](docs/PROYECTO.md) |
| Investigación | De dónde sale cada regla y proyectos parecidos en [`docs/INVESTIGACION.md`](docs/INVESTIGACION.md) |

## Qué hace

1. **Crear.** El propietario fija inquilino, árbitro, renta, monto, fecha de fin, plazos y la huella SHA-256 del contrato de alquiler y del acta de entrada. El contrato **rechaza más de tres rentas**.
2. **Depositar.** El inquilino lee los términos en palabras y firma esos mismos valores. Si algo cambió, la operación falla.
3. **Salida.** Antes de la fecha de fin hacen falta las dos firmas sobre la misma acta, así nadie da por terminado el alquiler a espaldas del otro. La prórroga funciona igual.
4. **Reclamo.** El propietario solo puede descontar renta impaga, servicios, daños o limpieza, cada rubro con la huella de su prueba. **Lo que no reclama vuelve en el acto.** Si no reclama a tiempo, cualquiera ejecuta la devolución del 100%.
5. **Disputa.** El inquilino acepta o disputa. Se cierra con lo firmado en la conciliación gratuita del MINJUS o con el laudo de un árbitro, que reparte entre cero y lo reclamado. **Si el laudo no llega a tiempo, todo vuelve al inquilino.**
6. **Historial.** Cada cierre suma a un historial público de la cuenta, sin datos personales, que el inquilino lleva a su próximo alquiler.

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
| **Idea de negocio** | Comparó la propuesta con el directorio de proyectos, las postulaciones al SCF y los hackatones de Stellar. Ningún proyecto ofrece garantías de alquiler con reglas locales y en soles, y el SCF ya financió alquiler e inmuebles (Mica recibió US$ 138,700 en el SCF #16). Por eso la presentamos como pagos de alquiler en soles y no como un escrow más |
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
bash scripts/contratos.sh test                                # 51 pruebas de estados, errores, bordes de plazos y abusos
bash scripts/contratos.sh build                               # compila los .wasm en wasm/
bash scripts/contratos.sh script scripts/garantia-testnet.sh  # despliega en Testnet y recorre los tres casos
```

Web, con Node.js 20 o superior

```bash
cd garantia-web
npm install
npm run dev        # http://localhost:5175
```

La web usa el despliegue público de Testnet. Para crear una garantía propia, conecta una billetera de Testnet como Freighter, fondéala con Friendbot, toca **Preparar mi billetera** y repite con una segunda cuenta que hará de inquilino. Al crear la garantía sale un link para el inquilino, que lo abre y deposita. Los **plazos de demo** son de tres minutos.

## Real vs simulado

| Real | Simulado |
|---|---|
| Contrato desplegado y verificado en Stellar Testnet | El PEN es de prueba y lo entrega una canilla |
| Tres casos completos con transacciones públicas | Las pruebas de cada reclamo son archivos de ejemplo |
| Cifras de alquiler, morosidad y hogares de Lima con fuente | Los plazos de la demo duran minutos. En producción serían días |
| Reglas tomadas de normas de Perú, Brasil, Australia y el Reino Unido | El árbitro es una cuenta de prueba, no un árbitro de Arbitra Perú |

## Calidad

- **51 pruebas** en verde y CI en cada push, con Actions fijadas por commit y dependencias bloqueadas.
- **Código verificado** en stellar.expert y Stellar Lab.
- **Lighthouse en celular** con 98 de rendimiento y 100 en accesibilidad, buenas prácticas y SEO.
- **Revisiones** del contrato con la guía de seguridad de Stellar y Clippy, de la web con la guía de dApps de Stellar, y una auditoría de Devin cuyos hallazgos se corrigieron. Ninguna reemplaza una auditoría externa.

## Estructura

```
contracts/garantia     contrato Soroban y sus 50 pruebas
contracts/pen-prueba   canilla de PEN de prueba, solo Testnet
garantia-web/          app web (Vite, TypeScript, stellar-sdk y Stellar Wallets Kit)
scripts/               Docker, despliegue y casos de punta a punta
docs/                  proyecto, investigación, evidencia en Testnet y trabajo previo
```

## Hoja de ruta

Lo que quedó fuera de esta versión, en el orden en que lo haríamos.

1. **Devolución automática al vencer el plazo.** Hoy, cuando vence el plazo sin reclamo, cualquiera puede ejecutar la devolución y nadie la puede frenar. Un servicio que la ejecute solo cierra el último paso sin que nadie toque un botón.
2. **Avisos automáticos.** Correo o WhatsApp a partir de los eventos del contrato, con el plazo que le queda a cada parte. Hoy el propietario avisa al inquilino con un botón de WhatsApp desde la web.
3. **Pagar con USDC.** Si el inquilino tiene USDC, la web lo convierte a PEN en el DEX de Stellar con un path payment y deposita en el mismo paso. El contrato sigue guardando soles, así el propietario no carga con el riesgo del dólar. Requiere un mercado USDC/PEN con liquidez.
4. **Soles reales en mainnet.** El PEN de Anclap, con depósito y retiro bancario por SEP-24 desde la web, después de una auditoría externa del contrato.
5. **Árbitros con firma.** Convenio con un centro de arbitraje para que sus árbitros firmen desde una billetera.
6. **Validar con administradoras.** Probar precio y flujo con cinco administradoras de Lima.

## Límites

- El contrato no juzga si una prueba es verdadera. Guarda su huella, pone un techo a lo que se descuenta y deja disputar.
- Los avisos automáticos están en la hoja de ruta. Hoy el propietario avisa al inquilino por WhatsApp desde la web.
- Corre en Testnet con PEN de prueba. En mainnet usaría el PEN de Anclap y una auditoría externa antes de mover fondos reales.

## Equipo

- Juan Facundo Ayala ([@jfacundoayala](https://github.com/jfacundoayala))
- Daniel Marron ([@yughiyami](https://github.com/yughiyami))

## Uso de IA

- **Claude** (Anthropic) en la investigación, el contrato, las pruebas, la web y la documentación.
- **Devin** (Cognition) en la auditoría del contrato, la web y los workflows.
- **Stellar Raven** para comparar la propuesta con el ecosistema Stellar.

El equipo definió la idea, el alcance y las reglas, y revisó el código y cada fuente. El repositorio empezó el 26/11 con otra propuesta del mismo evento, detallada en [`docs/TRABAJO-PREVIO.md`](docs/TRABAJO-PREVIO.md).

Licencia [MIT](LICENSE).
