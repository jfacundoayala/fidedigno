<div align="center">

<img src="garantia-web/public/favicon.svg" width="72" alt="Logo de Fidedigno">

# Fidedigno

**Tu garantía de alquiler en soles vuelve sola**

Pagos de alquiler en soles sobre Stellar, con reglas justas para el inquilino y el propietario

[![CI](https://github.com/jfacundoayala/fidedigno/actions/workflows/ci.yml/badge.svg)](https://github.com/jfacundoayala/fidedigno/actions/workflows/ci.yml)
![Stellar Testnet](https://img.shields.io/badge/Stellar-Testnet-0b6b4c)
![Soroban](https://img.shields.io/badge/Soroban-SDK%2028-1f2937)
![Pruebas](https://img.shields.io/badge/pruebas-51-0b6b4c)
[![stellar.expert](https://img.shields.io/badge/stellar.expert-c%C3%B3digo%20verificado-0b6b4c)](https://stellar.expert/explorer/testnet/contract/CCYHYD6MZ52SONJJWAAXZGETMHC3JQVPEXAQDT6JCQCQMQJLBWURKIFC)
[![Build verificado](https://img.shields.io/badge/build-verificado%20SEP--55-0b6b4c)](https://lab.stellar.org/r/testnet/contract/CCYHYD6MZ52SONJJWAAXZGETMHC3JQVPEXAQDT6JCQCQMQJLBWURKIFC)
[![Licencia MIT](https://img.shields.io/badge/licencia-MIT-6b7280)](LICENSE)

[Abrir la app](https://fidedigno-codember.vercel.app) · [Conocer el proyecto](docs/PROYECTO.md) · [Ver el contrato en Testnet](https://stellar.expert/explorer/testnet/contract/CCYHYD6MZ52SONJJWAAXZGETMHC3JQVPEXAQDT6JCQCQMQJLBWURKIFC) · [Evidencia paso a paso](docs/evidencia/GARANTIA-TESTNET.md)

*Stellar Codember Perú 2026 · PEN de prueba en Testnet*

</div>

---

Fidedigno es un servicio de pagos de alquiler en soles. Guarda la garantía en un contrato de Stellar con reglas fijas. **Nadie puede mover esos soles fuera de las reglas**, ni el propietario, ni el inquilino, ni nosotros. El contrato no tiene administrador y su código no se puede modificar. Lo único que queda fuera de su alcance es el emisor del sol tokenizado, por eso en producción tiene que ser una entidad regulada.

- **Si el propietario no reclama a tiempo, el depósito vuelve solo al inquilino.** Cualquier persona puede ejecutar la devolución.
- **Si reclama, únicamente descuenta renta impaga, servicios, daños o limpieza**, y cada rubro lleva el hash de un archivo de prueba (el contrato guarda la huella, no revisa el contenido). Lo que no reclama regresa en el acto.
- **El desgaste normal no se cobra.** Lo declara el propietario y el inquilino lo puede disputar, porque el contrato no lo verifica.
- **Si no se ponen de acuerdo**, se ejecuta lo firmado en la conciliación gratuita del MINJUS o decide el árbitro que figura en los términos (por ejemplo, uno designado por Arbitra Perú). Su laudo reparte entre cero y lo reclamado, nunca más, y si no llega a tiempo todo vuelve al inquilino.
- **Nadie termina el alquiler a espaldas del otro.** Antes de la fecha de fin, la salida y la prórroga necesitan las dos firmas sobre los mismos valores.
- **Cada cierre suma a un historial público** de la cuenta, sin datos personales. Es una reputación de alquiler que el inquilino lleva a su próximo departamento.

## Pruébalo en dos minutos

1. Entra a la [app](https://fidedigno-codember.vercel.app), abre **Ver una garantía** y busca la **N.º 1**, la **N.º 2** o la **N.º 3**. Son los tres casos reales de Testnet (reclamo con laudo, devolución automática y acuerdo).
2. Para crear una propia, conecta una billetera de Testnet como Freighter, fondéala con Friendbot y toca **Habilitar soles de prueba** y luego **Pedir 10,000 soles de prueba**. Haz lo mismo con una segunda cuenta, que será el inquilino.
3. Con la primera cuenta crea una garantía con los **plazos de demo** de tres minutos.
4. Con la segunda cuenta revisa los términos, deposita y propón la salida.
5. Vuelve a la primera cuenta y confirma esa salida (antes de la fecha de fin hacen falta las dos firmas). Si no reclamas, al vencer la ventana cualquiera puede devolver el 100% al inquilino.

---

## Índice

1. [El problema](#1-el-problema)
2. [Para quién es](#2-para-quién-es)
3. [Cómo funciona](#3-cómo-funciona)
4. [Qué tiene de nuevo](#4-qué-tiene-de-nuevo)
5. [Stellar en cada capa](#5-stellar-en-cada-capa)
6. [Arquitectura](#6-arquitectura)
7. [Ingeniería y calidad](#7-ingeniería-y-calidad)
8. [Despliegue en Testnet](#8-despliegue-en-testnet)
9. [Cómo ejecutarlo](#9-cómo-ejecutarlo)
10. [Limitaciones](#10-limitaciones)
11. [Equipo](#11-equipo)
12. [Trabajo previo y uso de IA](#12-trabajo-previo-y-uso-de-ia)

---

## 1. El problema

### El inquilino entrega mucho dinero sin reglas

- En Lima, el alquiler promedio es de **S/ 3,356** (Urbania, abril de 2026) y lo habitual es pedir **dos meses de garantía**. Son unos **S/ 6,700** que quedan en manos del propietario.
- **La ley no regula la garantía.** Según Construyendo.pe, sobre el dictamen del proyecto de ley 4962/2022-CR, el monto, el uso y la devolución "dependen de lo que acuerden las partes". Ese dictamen se aprobó en la Comisión de Justicia el 17/4/2026 y todavía no es ley.
- Si el propietario no devuelve, al inquilino le quedan un reclamo escrito, una carta notarial y un juicio ([Modelo.pe](https://modelo.pe/blog/devolucion-de-garantia-de-alquiler-como-recuperar-tu-deposito-peru/)).

### El propietario no sabe si va a cobrar

- La morosidad de los inquilinos en Lima llegó al **30.8% en 2025** (Inquilinos Morosos SAC, en [La República](https://larepublica.pe/economia/2026/06/19/morosidad-en-alquileres-llego-a-308-en-lima-durante-2025-3-de-cada-10-inquilinos-incumplieron-pagos-como-proteger-tu-departamento-hnews-980647), 19/6/2026).
- Ya paga por protegerse, por ejemplo **S/ 250 por seis meses** del servicio "Inquilino Perfecto" de Infocorp ([El Tiempo](https://eltiempo.pe/economia/reporte-de-inquilinos-morosos-en-peru-guia-para-notificar-la-deuda-en-infocorp-2023-aj/)).

### El tamaño

- El **16.3% de los hogares del Perú alquila**, alrededor de 1.35 millones (INEI, Censo 2017).
- Entre los **hogares venezolanos en el país, el 93.1% alquila** ([INEI, II ENPOVE 2022](https://www.inei.gob.pe/media/MenuRecursivo/boletines/ii-enpove-cies-23-marzo-2023.pdf)). Son quienes más dependen de una garantía y quienes menos historial pueden mostrar.

### Por qué ahora

- **El sol ya existe en Stellar.** El PEN de Anclap lo tienen **41,435 cuentas** (Stellar Scout, datos al 3/12/2026), así que el paso a mainnet no depende de crear una moneda nueva.
- **La garantía está en debate.** El dictamen del proyecto 4962 propone un tope y reglas de devolución, y una herramienta que ya las cumple llega antes que la ley.
- **La morosidad sube.** Con 3 de cada 10 inquilinos atrasados, el propietario necesita saber que la garantía existe y que puede cobrar con pruebas.

## 2. Para quién es

| Quién | Hoy | Con Fidedigno |
|---|---|---|
| **Administradoras e inmobiliarias de Lima** (cliente que paga) | Discuten al final de cada contrato y arriesgan reclamos | Cierres sin pelea, actas y pruebas ordenadas y el sello "garantía protegida" para atraer buenos inquilinos |
| **Inquilino**, por ejemplo alguien de 28 años que alquila un departamento de S/ 1,800 en Jesús María y deja S/ 3,600 | No sabe si recuperará su depósito | El dinero vuelve solo, los descuentos exigen causa y prueba y cada cierre construye su historial |
| **Propietario particular** | Recibe efectivo que se gasta y no tiene reglas claras para descontar | Los fondos existen y están bloqueados, cobra rápido si hay deuda y puede revisar el historial del postulante |

**Modelo de negocio (por validar con cinco administradoras)**

- Una tarifa fija de S/ 150 a S/ 250 por garantía, que asume el propietario o la administradora.
- Un plan mensual para administradoras con panel, alertas y exportación de actas.

No invertimos el depósito, no cobramos un porcentaje y no lo reemplazamos con un crédito o un seguro.

## 3. Cómo funciona

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Creada
    Creada --> Cancelada : el propietario cancela
    Creada --> Activa : el inquilino firma y deposita
    Activa --> Activa : prórroga con dos firmas
    Activa --> EnSalida : salida (dos firmas antes del fin)
    EnSalida --> Cerrada : conformidad o ventana vencida
    EnSalida --> Reclamada : reclamo con prueba
    Reclamada --> Cerrada : aceptado, firme o acuerdo
    Reclamada --> EnDisputa : disputa o propuesta de acuerdo
    EnDisputa --> Cerrada : laudo, acuerdo o plazo vencido
    Cancelada --> [*]
    Cerrada --> [*]
```

| Paso | Quién firma | Qué hace el contrato |
|---|---|---|
| Crear | Propietario | Fija inquilino, árbitro, renta, monto, fecha de fin, plazos, el hash del contrato de alquiler y el hash del acta de entrada. **Rechaza más de tres rentas** |
| Depositar | Inquilino | Muestra los términos en palabras y el inquilino **firma esos mismos términos**. Si algo cambió (monto, plazos, árbitro o acta), la operación falla |
| Prórroga | Ambas partes | Una propone la nueva fecha y la otra acepta **esa misma fecha** antes de que la propuesta venza |
| Salida | Ambas antes del fin, una sola después | Una parte propone la salida con el acta y la otra confirma **el mismo hash**. Así empieza la ventana de reclamo. La propuesta vence con el plazo de respuesta (al menos un día) |
| Conformidad o silencio | Propietario o cualquiera | Con conformidad, el 100% vuelve en el acto. Si nadie reclama y vence la ventana, cualquiera ejecuta la devolución |
| Reclamo | Propietario | Solo `RentaImpaga`, `Servicios`, `Danos` o `Limpieza`, de uno a diez rubros, cada uno con su prueba. **Lo no reclamado regresa enseguida** |
| Respuesta | Inquilino | Acepta o disputa. **Cualquier propuesta de acuerdo dentro del plazo, de cualquiera de las partes, abre la disputa**, así nadie pierde su plazo por negociar. Si calla, el reclamo queda firme |
| Acuerdo | Ambas partes | Una propone el reparto con el hash del acta de conciliación y la otra acepta **los mismos valores** |
| Laudo | Árbitro | Decide entre cero y lo reclamado. Si no lo hace a tiempo, todo vuelve al inquilino |
| Retiro | La parte con saldo pendiente | Si un pago del cierre no pudo llegar, ese monto espera a su dueño y sale con `retirar`, hacia esa misma cuenta o hacia otra suya |

Cada estado tiene una salida por defecto, así que **nadie puede trabar los fondos quedándose callado**. Para que la garantía "vuelva sola" alguien tiene que enviar una transacción, y puede ser cualquier cuenta. En la web basta un clic del inquilino y la comisión de red cuesta una fracción de centavo. En producción, un vigía automático la enviaría apenas vence el plazo.

El documento del laudo o del acta de conciliación queda fuera de la cadena. Su huella SHA-256 sí queda guardada en la garantía (`hash_cierre`) y en el evento `Cerrada`, así cualquiera puede comprobar que el archivo que le muestran es el que cerró el caso. Cualquiera puede llamar a `extender` para renovar el almacenamiento de una garantía larga.

### De dónde salen las reglas

No las inventamos. Cada una tiene un antecedente y el detalle está en [docs/INVESTIGACION.md](docs/INVESTIGACION.md).

| Regla | Antecedente |
|---|---|
| Tope de tres rentas | Dictamen del proyecto de ley 4962 (Perú, 2026, aprobado en comisión y todavía no es ley) y Ley 8.245, art. 38, de Brasil |
| Prueba por rubro, coherente con el acta de entrada y sin desgaste normal | Victoria (Australia), norma vigente desde el 13/10/2026 |
| Si nadie responde, se paga solo | NSW (Australia), con 14 días |
| Rubro limpieza | Primera causa de disputas en el TDS del Reino Unido (54%) |
| Lo no discutido se paga ya | DL 1177 (FUA), tres días hábiles o cinco si hay descuento |
| Primero el acuerdo, después el árbitro | Conciliación gratuita del MINJUS, obligatoria en Lima, Callao, Cusco y Arequipa, entre otras sedes, y Arbitra Perú hasta 20 UIT |
| Quien resuelve no puede ser parte | Patrón de roles de Trustless Work en Stellar |

## 4. Qué tiene de nuevo

1. **Las reglas del alquiler peruano escritas en código.** Tope de tres rentas, rubros cerrados y una salida por defecto en cada paso.
2. **Doble firma sobre los mismos valores.** Ni la salida anticipada ni la prórroga las impone una sola parte, y quien acepta firma exactamente lo propuesto. Eso cierra el abuso más común, el clásico "te doy por ido y me quedo la garantía".
3. **Un acta firmada por ambas partes.** La web arma un checklist por ambiente con estado, observaciones, llaves y lectura de medidores. Los archivos nunca salen del dispositivo, solo su huella entra al contrato.
4. **Historial de alquiler verificable** con `historial(cuenta)`. Cuenta cierres como inquilino y como propietario, devoluciones completas, reclamos y disputas. Ayuda a quien no tiene historial crediticio y también expone al propietario que siempre reclama.
5. **Conexión con instituciones que ya existen.** La conciliación gratuita y Arbitra Perú, con una cláusula arbitral modelo que genera la web.
6. **En soles.** El contrato acepta un token SEP-41 fijado al desplegarlo. En mainnet sería el PEN de un ancla con depósito y retiro bancario por SEP-24, como Anclap.

### Frente a otros

| | Moneda | Reglas del alquiler | Si nadie actúa | Disputas |
|---|---|---|---|---|
| **Fidedigno** | Soles (PEN) | Tope de tres rentas, rubros con prueba, doble firma | Vuelve solo al inquilino | Acuerdo o árbitro con tope, y sin laudo regresa al inquilino |
| chioma, rental-deposit-escrow (repos públicos en Stellar) | Genérica | Escrow genérico | No documentado | No documentado |
| Trustless Work (infraestructura de escrow en Stellar) | USDC | Las define cada integrador | Lo define cada integrador | Rol de resolutor |
| Blendlord, Pledge, SafeTrust, BeTrustless, Micopay-rentas, Keyhold (proyectos de hackatones) | Dólares (USDC) | Escrow genérico. Blendlord y Pledge invierten el depósito en Blend | No documentado | No documentado |

"No documentado" significa que no lo encontramos en su documentación pública al 3/12/2026. Según Stellar Raven (consulta del 4/12/2026), **ningún proyecto del directorio de Stellar ofrece garantías de alquiler con reglas locales y en soles**. Lo que existe es escrow genérico.

Quienes **reemplazan la garantía** (Finaer y Hoggax en Argentina, SURA y AVLA en Colombia y Chile, Obligo en EE. UU. y Mica en México) protegen al propietario a cambio de una póliza o una cuota. Mica incluso recibió **US$ 138,700 del SCF #16** de Stellar, señal de que el fondo ya apuesta por el alquiler, y cobra entre 20% y 50% de una renta al año por cubrir rentas caídas y desalojos por arbitraje, siempre del lado del propietario. La defensa del consumidor estadounidense critica a Obligo y a productos parecidos porque esquivan protecciones del inquilino. **Fidedigno custodia el depósito con reglas para las dos partes.**

## 5. Stellar en cada capa

| Capa | Cómo la usamos |
|---|---|
| **Contrato Soroban** | `contracts/garantia` guarda muchas garantías por id, mide plazos con la hora del ledger, exige `require_auth` a cada rol y emite eventos (`Creada`, `Depositada`, `Salida`, `Reclamo`, `Disputa`, `Prorrogada`, `Cerrada` y otros) que funcionan como recibo de cada movimiento. No tiene admin ni upgrade |
| **Activo** | PEN como activo clásico con su **Stellar Asset Contract**. El contrato lo usa con `token::Client` (SEP-41) y lo recibe en el constructor, así nadie infla el historial con un token inventado. En Testnet, la canilla `contracts/pen-prueba` es admin del SAC |
| **Pagos** | Depósito, devoluciones y pagos al propietario son transferencias del SAC que se ven en la evidencia |
| **Cuentas** | Líneas de confianza con `changeTrust` en Horizon y firmas con **Stellar Wallets Kit** (Freighter, xBull, Albedo, LOBSTR, Hana y otras). Cada persona paga sus comisiones |
| **Identidad (SEP-1)** | La web publica [`stellar.toml`](https://fidedigno-codember.vercel.app/.well-known/stellar.toml) con la organización y el PEN de prueba, y la cuenta emisora apunta a ese dominio. Así los exploradores y las billeteras muestran quién emite el token |
| **Mainnet** | El PEN de **Anclap** (`PEN:GA4TDPNUCZPTOHB3TKUYMDCRVATXKEADH7ZEYEBWJKQKE2UBFCYNBPEN`), cuyo `stellar.toml` lo declara respaldado en soles, con `status="live"` y SEP-24 (consultado el 3/12/2026). Ya lo tienen 41,435 cuentas |

## 6. Arquitectura

```mermaid
flowchart LR
    subgraph Navegador["Navegador · garantia-web"]
        UI["Pantallas de propietario,<br/>inquilino y árbitro"]
        ACTA["Checklist por ambiente<br/>y hashes SHA-256 locales"]
    end
    KIT["Stellar Wallets Kit<br/>firma de cada rol"]
    RPC["Soroban RPC<br/>Testnet"]
    HZ["Horizon<br/>línea de confianza y saldo"]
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

### Qué vive dónde

| Pieza | Responsabilidad |
|---|---|
| `contracts/garantia/src/lib.rs` | Máquina de estados, plazos, firmas, transferencias, historial y 25 errores con nombre que la web traduce |
| `contracts/garantia/src/test.rs` | 50 pruebas que recorren cada estado, cada error, los bordes de cada plazo, los intentos de abuso y las invariantes de saldo |
| `contracts/pen-prueba` | Canilla de PEN de prueba con una prueba propia |
| `garantia-web/src/chain.ts` | Billeteras, lectura y escritura del contrato, PEN y hashes |
| `garantia-web/src/main.ts` | Pantallas, cuenta regresiva, historial y cláusula arbitral |
| `garantia-web/src/hero.ts` | Portada animada que respeta `prefers-reduced-motion` y se puede pausar |
| `scripts/contratos.sh` | Pruebas, compilación y scripts dentro de Docker, sin instalar Rust |
| `scripts/garantia-testnet.sh` | Despliegue y los tres casos de punta a punta |

### Datos en la cadena

Solo hashes, montos y direcciones. Nunca nombres, DNI ni fotos.

## 7. Ingeniería y calidad

### Decisiones del contrato

- **Sin administrador ni upgrade.** No existe una llave capaz de mover los fondos.
- **Estado primero, transferencia después.** `cerrar()` cambia el estado, borra lo pendiente, anota el historial y recién entonces transfiere.
- **Aceptar es firmar valores, no "lo que haya".** `confirmar_salida`, `aceptar_prorroga` y `aceptar_acuerdo` reciben lo que la persona vio y fallan con `PropuestaDistinta` si la propuesta cambió. Así se evita que alguien modifique la oferta justo antes de la aceptación.
- **Términos sellados.** `depositar` recibe los términos completos y falla con `TerminosDistintos` si no coinciden con lo guardado.
- **Token fijo.** `__constructor(token)` lo deja grabado y `TokenNoPermitido` rechaza cualquier otro.
- **Almacenamiento con vida larga.** Cada escritura extiende el TTL y `extender` lo renueva sin firma, útil en contratos de dos años.
- **Salida por defecto en cada estado.** El silencio nunca congela el dinero.
- **Build verificable.** El release lo compila el workflow oficial de stellar.expert (Stellar CLI 28.1.0) con atestación SEP-55. El hash del release es el mismo que el de la red y [stellar.expert](https://stellar.expert/explorer/testnet/contract/CCYHYD6MZ52SONJJWAAXZGETMHC3JQVPEXAQDT6JCQCQMQJLBWURKIFC) marca el contrato como código verificado.

### Decisiones de la web

- **Carga diferida.** El SDK y el kit de billeteras llegan cuando hacen falta, y la entrada pesa 56 kB en lugar de 967 kB.
- **Sin dobles firmas.** Los botones se bloquean mientras se firma y las respuestas viejas se descartan.
- **Lecturas en paralelo** y recarga automática cuando vence un plazo.
- **Accesible.** Pestañas con roles ARIA, foco visible, contraste revisado y animación que se puede pausar.
- **Montos al estilo peruano.** S/ 6,712.00, con coma de miles y punto decimal.
- **Política de seguridad estricta.** La CSP solo deja correr scripts propios, impide que otra página la muestre en un marco y cierra los formularios hacia afuera. Así una inyección no puede pedirle firmas a la billetera.

### Cómo lo verificamos

| Qué | Resultado |
|---|---|
| Pruebas automáticas | 51 en verde (50 del contrato y una de la canilla) |
| CI en GitHub Actions | Pruebas, wasm con las mismas herramientas del release, tipos y build de la web en cada push. Actions fijadas por commit, CLI verificado por checksum, `Cargo.lock` y `npm ci` obligatorios |
| Testnet | Tres casos completos con 21 transacciones, todas exitosas y enlazadas en la evidencia |
| Código desplegado | **Build verificado (SEP-55).** El workflow oficial de stellar.expert compila el contrato en GitHub Actions, publica el [release v0.4.0](https://github.com/jfacundoayala/fidedigno/releases/tag/v0.4.0_fidedigno-garantia_cli28.1.0) y firma una atestación de origen. El wasm desplegado (`5d8c333f…cd50`) es ese mismo archivo y [Stellar Lab](https://lab.stellar.org/r/testnet/contract/CCYHYD6MZ52SONJJWAAXZGETMHC3JQVPEXAQDT6JCQCQMQJLBWURKIFC) lo marca como "Verified Build". [stellar.expert](https://stellar.expert/explorer/testnet/contract/CCYHYD6MZ52SONJJWAAXZGETMHC3JQVPEXAQDT6JCQCQMQJLBWURKIFC) también lo muestra como código verificado |
| Lighthouse en celular | Rendimiento 98, accesibilidad 100, buenas prácticas 100 y SEO 100 sobre la web publicada (3/12/2026). En escritorio, rendimiento 99 |
| Revisiones | Devin revisó contrato, web y workflows y sus hallazgos se corrigieron en la 0.3.0. El 3/12 repasamos la 0.4.0 con la guía de seguridad de la skill `stellar-dev:smart-contracts` y Clippy pedantic (sin hallazgos críticos, altos ni medios, solo avisos de estilo) y la web con la skill `stellar-dev:dapp`, cabeceras de seguridad y validación SEP-1. Stellar Raven evaluó la propuesta frente a proyectos parecidos. No reemplaza una auditoría externa |

## 8. Despliegue en Testnet

| Qué | ID |
|---|---|
| **Contrato de la garantía** | [`CCYHYD6MZ52SONJJWAAXZGETMHC3JQVPEXAQDT6JCQCQMQJLBWURKIFC`](https://stellar.expert/explorer/testnet/contract/CCYHYD6MZ52SONJJWAAXZGETMHC3JQVPEXAQDT6JCQCQMQJLBWURKIFC) |
| SAC del PEN de prueba | [`CAY3C6CMHGXCGRIBMOL7OFAGALTWRAIQXR7IODKSAVUS7L4MZPGVIDCZ`](https://stellar.expert/explorer/testnet/contract/CAY3C6CMHGXCGRIBMOL7OFAGALTWRAIQXR7IODKSAVUS7L4MZPGVIDCZ) |
| Canilla de PEN de prueba | [`CDKJDZKAE3PDFQER6WH4X4JHE4RIOJVFI4QB4KPKWVROTBVO6ISEL7QD`](https://stellar.expert/explorer/testnet/contract/CDKJDZKAE3PDFQER6WH4X4JHE4RIOJVFI4QB4KPKWVROTBVO6ISEL7QD) |
| Emisor del PEN de prueba | [`GB25IFHOLW3IIYW6UPJG7VKHCDPCCWMA27W2455JK5HVLUJPKE4HI4JF`](https://stellar.expert/explorer/testnet/account/GB25IFHOLW3IIYW6UPJG7VKHCDPCCWMA27W2455JK5HVLUJPKE4HI4JF) |

El script `scripts/garantia-testnet.sh` recorrió tres casos y cada transacción está en [la evidencia](docs/evidencia/GARANTIA-TESTNET.md).

1. **Salida anticipada con dos firmas y reclamo de S/ 620** por daños, limpieza y servicios, cada rubro con prueba. Lo no reclamado volvió en el acto, hubo disputa y un **laudo de S/ 300**.
2. **Devolución automática.** Nadie reclamó, venció la ventana y **un tercero devolvió el 100% al inquilino**.
3. **Acuerdo.** Reclamo de renta impaga por S/ 1,000, disputa y propuesta del inquilino de **S/ 500** con el hash del acta de conciliación, que el propietario aceptó con esos mismos valores.

Al final, `historial` refleja las tres garantías en las cuentas del inquilino y del propietario.

## 9. Cómo ejecutarlo

### Contratos

Solo hacen falta Docker y Bash, sin instalar Rust ni el CLI de Stellar.

```bash
bash scripts/contratos.sh test                                # 51 pruebas
bash scripts/contratos.sh build                               # compila los .wasm en wasm/
bash scripts/contratos.sh script scripts/garantia-testnet.sh  # despliega y recorre los tres casos
```

Con Rust instalado también funciona `cargo test`.

### Web

Requiere Node.js 20 o superior.

```bash
cd garantia-web
npm install
npm run dev        # http://localhost:5175
```

Por defecto usa el despliegue público de Testnet. Para apuntar a otro, crea `garantia-web/.env` con `VITE_GARANTIA_ID`, `VITE_CANILLA_ID`, `VITE_PEN_SAC` y `VITE_PEN_EMISOR`. El script de despliegue escribe ese archivo automáticamente.

### Estructura

| Carpeta | Contenido |
|---|---|
| `contracts/garantia` | El contrato y sus 50 pruebas |
| `contracts/pen-prueba` | Canilla de PEN de prueba, solo para Testnet |
| `garantia-web` | La aplicación web |
| `scripts/` | Docker, despliegue y casos de punta a punta |
| `docs/` | Investigación con fuentes, evidencia en Testnet y trabajo previo |

## 10. Limitaciones

Las decimos de frente.

| Tema | Qué pasa hoy |
|---|---|
| El contrato no juzga, limita | No sabe si una prueba es verdadera. Guarda su hash, pone un techo y deja disputar |
| Notificaciones | No hay avisos. Si el inquilino no entra a tiempo, el reclamo queda firme. La hoja de ruta incluye correo o WhatsApp a partir de los eventos |
| Árbitro | Lo elige el propietario al crear la garantía. El inquilino lo ve antes de depositar y puede no aceptar, pero no lo propone. Un árbitro de Arbitra Perú hoy no tiene billetera, por eso existe la vía del acuerdo |
| Renta declarada | El tope de tres rentas depende de que la renta informada sea la real. El inquilino la ve antes de depositar |
| Antes del fin | Si el propietario no confirma la salida, el dinero espera hasta la fecha de fin. Desde ahí basta una firma |
| Propuestas | Vencen con el plazo de respuesta (al menos un día) y no se retiran a mano. Una nueva reemplaza a la anterior y la otra parte solo acepta lo que vio |
| Pagos que no llegan | Si una cuenta no puede recibir al cierre (por ejemplo, sin línea de confianza), su parte queda guardada a su nombre y la cobra cuando quiera con `retirar`. El cierre nunca se traba |
| Plazos mínimos | Cada despliegue fija un piso en el constructor. En Testnet es de dos minutos para la demo. En mainnet sería de 72 horas, y la web propone 5, 7 y 30 días |
| Emisor del token | Si congela cuentas o usa clawback, el contrato no puede evitarlo. Si un pago falla por eso, el contrato lo anota como saldo por retirar aunque el dinero ya no esté. Por eso importa quién emite el sol tokenizado, y en producción el contrato debería comprobar su saldo antes de anotarlo |
| Historial | Es por cuenta y sirve si el inquilino usa siempre la misma. Nada impide abrir otra, y alguien que controla varias cuentas puede sumar cierres falsos pagando solo comisiones. Por eso se lee junto con el monto y la duración de cada garantía, y a futuro contará contrapartes distintas |
| Relojes | La cuenta regresiva usa la hora del dispositivo, pero manda la del ledger. Los plazos son corridos, no hábiles |
| Actas | Se comparten por fuera. A futuro, la administradora las custodia |
| Moneda | Solo Testnet y PEN de prueba. El PEN de Anclap no es moneda de curso legal y no verificamos su inscripción ante la SBS. En producción se usaría un sol tokenizado por una entidad regulada |
| Lectura legal | Es propia, no una opinión profesional (firma electrónica por Ley 27269, bancarización por Ley 28194 y el rubro limpieza) |
| Auditoría | No tiene auditoría externa. No usar con fondos reales |

## 11. Equipo

| Integrante | Aporte |
|---|---|
| **Facundo Ayala** ([@jfacundoayala](https://github.com/jfacundoayala)) | Contrato, web, investigación y documentación |
| **Daniel Marron** ([@yughiyami](https://github.com/yughiyami)), Arequipa, Perú | Idea y lluvia de ideas desde la realidad del alquiler en Perú |

## 12. Trabajo previo y uso de IA

- **Trabajo previo.** El repositorio empezó el 26/11 con otra propuesta dentro del mismo evento (verificación de evidencia). Ese código salió de la rama principal y sigue en el historial, con el detalle en [docs/TRABAJO-PREVIO.md](docs/TRABAJO-PREVIO.md). La garantía no depende de él.
- **Uso de IA.** Usamos asistencia de IA (Claude, de Anthropic, y otros modelos para búsquedas) en la investigación de leyes, competencia y datos, en el contrato, las pruebas, la web y esta documentación. Revisamos las fuentes una por una. El equipo definió la idea, el alcance y las reglas, y revisó el código.

## Licencia

[MIT](LICENSE)
