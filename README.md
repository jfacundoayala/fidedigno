# Fidedigno: tu garantía de alquiler, en soles (PEN de prueba en Testnet), vuelve sola

**Stellar Codember Perú 2026.** La garantía del alquiler queda en un contrato de Stellar con reglas fijas. **Nadie puede sacar la plata fuera de esas reglas**: ni el dueño, ni el inquilino, ni nosotros (el contrato no tiene administrador ni se puede modificar).

- **Si el dueño no reclama a tiempo, la garantía vuelve sola** al inquilino. Cualquiera puede ejecutar la devolución.
- **Si reclama, solo puede descontar renta impaga, servicios, daños o limpieza, con el hash de un archivo de prueba en cada rubro (el contrato no revisa su contenido).** Lo que no reclama vuelve en el acto. El desgaste normal no se puede cobrar: lo declara el dueño y el inquilino lo puede disputar. El contrato no lo verifica.
- **Si no se ponen de acuerdo:**
  - se ejecuta lo que firmen en la **conciliación gratuita del MINJUS**;
  - o decide el **árbitro que figura en los términos** (por ejemplo, uno designado por Arbitra Perú), entre 0 y lo reclamado, nunca más;
  - y si el árbitro no decide a tiempo, todo vuelve al inquilino.
- **Nadie puede terminar el alquiler a espaldas del otro:** antes del fin del contrato, la salida y la prórroga necesitan las dos firmas.
- **Cada cierre suma a un historial público y verificable** de cada cuenta. Es una reputación de alquiler que el inquilino se lleva a su próximo alquiler, sin datos personales.

| | |
|---|---|
| **App** | https://fidedigno-codember.vercel.app |
| **Contrato en Testnet** | [`CD5BLGT2WAZP2CLR42E4W7WT7NBHFKU5AVOKUULWGFQS6JLN4D4G5BTW`](https://stellar.expert/explorer/testnet/contract/CD5BLGT2WAZP2CLR42E4W7WT7NBHFKU5AVOKUULWGFQS6JLN4D4G5BTW) |
| **Evidencia paso a paso** | [docs/evidencia/GARANTIA-TESTNET.md](docs/evidencia/GARANTIA-TESTNET.md) |
| **Video** | (se agrega al entregar) |

### Probalo en 2 minutos
1. Abrí la [app](https://fidedigno-codember.vercel.app), pestaña **Ver una garantía**, y buscá la **N.º 1**, la **N.º 2** o la **N.º 3**: son los tres casos reales de Testnet (reclamo con laudo, devolución sola y acuerdo).
2. Para crear una: conectá una billetera en Testnet (por ejemplo Freighter), fondeala con Friendbot, tocá **Agregar PEN** y **Pedir PEN de prueba**, y creá una garantía con los **plazos de demo** (3 minutos) poniendo otra cuenta tuya como inquilino.
3. Desde la cuenta del inquilino, revisá los términos que se muestran y depositá. Después registrá la salida y mirá cómo vuelve sola cuando vence la ventana.

---

## 1. El problema

**Para el inquilino: entrega mucha plata y no hay reglas.**
- En Lima, el alquiler promedio es de **S/ 3.356** (Urbania, abril de 2026) y lo habitual es pedir **2 meses de garantía**: unos **S/ 6.700** que quedan en manos del dueño.
- **La ley no regula la garantía:** el monto, el uso y la devolución "dependen de lo que acuerden las partes", según Construyendo.pe sobre el dictamen del proyecto de ley 4962/2022-CR, aprobado en la Comisión de Justicia el 17/4/2026.
- Si el dueño no devuelve, al inquilino le quedan un reclamo escrito, una carta notarial y un juicio ([Modelo.pe](https://modelo.pe/blog/devolucion-de-garantia-de-alquiler-como-recuperar-tu-deposito-peru/)).

**Para el dueño: no sabe si va a cobrar.**
- La morosidad de los inquilinos en Lima fue del **30,8% en 2025** (Inquilinos Morosos SAC, en [La República](https://larepublica.pe/economia/2026/06/19/morosidad-en-alquileres-llego-a-308-en-lima-durante-2025-3-de-cada-10-inquilinos-incumplieron-pagos-como-proteger-tu-departamento-hnews-980647), 19/6/2026).
- El dueño ya paga por protegerse: por ejemplo, **S/ 250 por 6 meses** del servicio "Inquilino Perfecto" de Infocorp ([El Tiempo](https://eltiempo.pe/economia/reporte-de-inquilinos-morosos-en-peru-guia-para-notificar-la-deuda-en-infocorp-2023-aj/)).

**El tamaño del problema.**
- El **16,3% de los hogares del Perú alquila**, unos 1,35 millones (INEI, Censo 2017).
- Entre los **hogares venezolanos en Perú, el 93,1% alquila** ([INEI, II ENPOVE 2022](https://www.inei.gob.pe/media/MenuRecursivo/boletines/ii-enpove-cies-23-marzo-2023.pdf)). Son quienes más dependen de una garantía y quienes menos historial tienen para mostrar.

## 2. Para quién es

| Quién | Su situación hoy | Qué gana con Fidedigno |
|---|---|---|
| **Administradoras e inmobiliarias de Lima** (**cliente que paga**) | Pelean al final de cada contrato y se arriesgan a reclamos | Cierres sin pelea, actas y pruebas ordenadas, y el sello "garantía protegida" para conseguir buenos inquilinos más rápido |
| **Inquilino**, por ejemplo una persona de 28 años que alquila un departamento de S/ 1.800 en Jesús María y deja S/ 3.600 de garantía | No sabe si la va a recuperar | La garantía vuelve sola. Solo le pueden descontar con causa y prueba. Arma un historial verificable para su próximo alquiler |
| **Dueño particular** | Recibe efectivo que se gasta y no tiene reglas claras para descontar | La plata existe y está bloqueada. Cobra rápido si hay deuda. Puede ver el historial del inquilino antes de alquilarle |

**Modelo de negocio (a validar con 5 administradoras):**
- una **tarifa fija por garantía**, de S/ 150 a S/ 250, que paga el dueño o la administradora;
- un **plan mensual para administradoras**, con panel, alertas y exportación de actas.

**Lo que no hacemos:** invertir la garantía, cobrar un porcentaje del depósito ni reemplazarla con un crédito o un seguro.

## 3. La solución, paso a paso

| Paso | Quién firma | Qué hace el contrato |
|---|---|---|
| Crear | Dueño | Fija los términos: inquilino, árbitro, renta, monto, **fin del contrato**, plazos, el hash del contrato de alquiler y el **hash del acta de entrada** (checklist por ambiente y fotos). **Rechaza más de 3 rentas** |
| Depositar | Inquilino | Ve los términos en palabras y **firma los términos completos**: si el dueño cambió algo (monto, plazos, árbitro, acta), el depósito falla. Así los dos firman lo mismo. Después deposita los soles |
| Prórroga | Las dos partes | Una propone el nuevo fin y la otra acepta **esa misma fecha**: si la propuesta cambió, la aceptación falla |
| Salida | Las dos partes antes del fin, o una sola después | **Antes del fin del contrato**, una parte propone la salida con el acta de salida y la otra la confirma **firmando el mismo hash de acta**. Desde el fin, alcanza con una. Empieza la ventana de reclamo |
| Conformidad o silencio | Dueño, o cualquiera | Con la conformidad, el 100% vuelve en el acto. Si nadie reclama y vence la ventana, cualquiera devuelve el 100% |
| Reclamo | Dueño | Solo `RentaImpaga`, `Servicios`, `Danos` o `Limpieza`, de 1 a 10 rubros, **cada uno con el hash de su prueba**. **Lo no reclamado vuelve en el acto** |
| Respuesta | Inquilino | Acepta o disputa. Si calla, el reclamo queda firme |
| Acuerdo | Las dos partes | Una propone el reparto, con el hash del acta de conciliación, y la otra acepta **los mismos valores**. Si el inquilino propone un acuerdo antes de responder, cuenta como disputa: el reclamo no queda firme mientras negocian |
| Laudo | Árbitro | Decide entre 0 y lo reclamado. Si no decide a tiempo, todo vuelve al inquilino |

En todos los estados hay una salida por defecto: **nadie puede trabar la plata quedándose callado.** Y cualquiera puede llamar a `extender` para renovar el almacenamiento de una garantía larga en la red.

### De dónde salen las reglas
No las inventamos: cada una tiene un antecedente. El detalle y las fuentes están en [docs/INVESTIGACION.md](docs/INVESTIGACION.md).

| Regla | Antecedente |
|---|---|
| Tope de 3 rentas | Dictamen del proyecto de ley 4962 (Perú, 2026: aprobado en comisión, todavía no es ley). Ley 8.245, art. 38, de Brasil (desde 1991) |
| Prueba en cada rubro, sin contradecir el acta de entrada y sin desgaste normal | Victoria (Australia): ley vigente desde el 13/10/2026 |
| Si nadie responde, se paga solo | NSW (Australia), con 14 días |
| Rubro limpieza | Es la causa número 1 de disputas en el TDS del Reino Unido (54%) |
| Lo no discutido se paga ya | DL 1177 (FUA): 3 días hábiles, o 5 si hay descuento |
| Primero el acuerdo, después el árbitro | Conciliación gratuita del MINJUS, obligatoria en Lima, Callao, Cusco y Arequipa, entre otros. Arbitra Perú, hasta 20 UIT |
| Quien resuelve no puede ser parte | Patrón de roles de Trustless Work (Stellar) |

## 4. Qué es nuevo

1. **Las reglas del alquiler peruano escritas en el contrato.**
   - Tope de 3 rentas, usos permitidos y salida por defecto en cada paso.
   - Otros proyectos de depósitos de alquiler en Stellar hacen un escrow genérico, en dólares y sin estas reglas (ver la tabla de abajo).
2. **Doble firma para lo que cambia la relación.** Ni la salida anticipada ni la prórroga las puede imponer una sola parte. Es lo que cierra el abuso más común: "te doy por ido y me quedo la garantía".
3. **Un acta firmada por las dos partes, con un hash que entra al contrato.**
   - La web arma un checklist por ambiente: estado, observaciones, llaves y lectura de medidores.
   - Los archivos no salen del dispositivo.
4. **Historial de alquiler verificable y portátil** (`historial(cuenta)`).
   - Cuenta cuántas garantías cerró cada cuenta como inquilino y como dueño, cuántas volvieron completas, en cuántas hubo reclamo y en cuántas disputa.
   - Sirve a quien no tiene historial crediticio, como mucha población migrante, y también expone al dueño que reclama siempre.
5. **La salida a las instituciones que ya existen en Perú:** la conciliación gratuita y Arbitra Perú. La web genera la cláusula arbitral modelo.
6. **En soles:** el contrato usa cualquier token SEP-41. En mainnet, el PEN de un ancla de soles con depósito y retiro bancario por SEP-24, como Anclap.

### Frente a otros

| | Moneda | Reglas del alquiler | Si nadie hace nada | Resolución de disputas |
|---|---|---|---|---|
| **Fidedigno** | Soles (PEN) | Tope de 3 rentas, rubros cerrados con prueba, doble firma para salida y prórroga | Vuelve sola al inquilino | Acuerdo o árbitro con tope; sin laudo, vuelve al inquilino |
| chioma, rental-deposit-escrow (repos públicos de depósitos en Stellar) | Genérica | Escrow genérico, sin reglas del alquiler peruano | No documentado | No documentado |
| Trustless Work (infraestructura de escrow en Stellar) | USDC | Las define cada integrador | Lo define cada integrador | Rol de resolutor de disputas |
| Blendlord, Micopay-rentas, Keyhold (proyectos de hackatones) | Dólares | Escrow genérico | No documentado | No documentado |

"No documentado" quiere decir que no lo encontramos en su documentación pública al 3/12/2026.

**Frente a quienes reemplazan la garantía** (Finaer y Hoggax en Argentina, SURA y AVLA en Colombia y Chile, Obligo en EE.UU.): ellos protegen al dueño cobrándole al inquilino. A Obligo y a productos similares los critica la defensa del consumidor de EE.UU. porque esquivan las protecciones del inquilino. **Nosotros custodiamos la garantía con reglas para los dos.**

## 5. Stellar: contratos, pagos, activos y cuentas

- **Contrato Soroban** (`contracts/garantia`):
  - guarda muchas garantías por id;
  - mide los plazos con la hora del ledger;
  - pide la firma de cada rol con `require_auth`;
  - **solo acepta el token fijado al desplegarlo** (constructor), así nadie infla el historial con un token inventado;
  - emite un evento en cada paso (`Creada`, `Depositada`, `Salida`, `Reclamo`, `Disputa`, `Prorrogada`, `Cerrada`…), que sirve como recibo;
  - **no tiene admin ni upgrade.**
- **Activo:** el PEN, como activo clásico, con su **Stellar Asset Contract**. El contrato usa `token::Client` (SEP-41). En Testnet hay una canilla (`contracts/pen-prueba`) que es admin del SAC.
- **Pagos:** el depósito, las devoluciones y los pagos al dueño son transferencias del SAC desde y hacia el contrato. Se ven en la evidencia.
- **Cuentas:**
  - líneas de confianza al PEN con `changeTrust` en Horizon;
  - firmas con **Stellar Wallets Kit** (Varial/Freighter, xBull, Albedo, LOBSTR, Hana y otras);
  - cada uno paga sus propias comisiones.
- **Mainnet:** el PEN de **Anclap** (`PEN:GA4TDPNUCZPTOHB3TKUYMDCRVATXKEADH7ZEYEBWJKQKE2UBFCYNBPEN`). Su `stellar.toml` lo marca respaldado en soles, con `status="live"` y depósito y retiro por SEP-24 (consultado el 3/12/2026).

## 6. Arquitectura

```
 Navegador (garantia-web: Vite + TypeScript)
   │  checklist por ambiente → acta-entrada.json / acta-salida.json
   │  hashes SHA-256 de actas, contrato y pruebas (los archivos no salen del dispositivo)
   ▼
 Stellar Wallets Kit ── firma el dueño, el inquilino o el árbitro
   │
   ▼
 Soroban RPC (Testnet) ──► contrato `garantia` (sin admin ni upgrade)
                              │  garantías por id: términos, estado, saldo, rubros
                              │  propuestas pendientes: salida, prórroga, acuerdo
                              │  historial por cuenta
                              ▼
                           SAC del PEN (token SEP-41)
 Horizon ── línea de confianza al PEN y saldo
```

- **Contrato** (`contracts/garantia/src/lib.rs`):
  - `cerrar()` cambia el estado antes de transferir, borra lo pendiente, anota el historial y emite `Cerrada` con el motivo;
  - los 23 errores tienen nombre, y la web los muestra en castellano.
- **Datos en la cadena:** solo hashes, montos y direcciones. Nunca nombres, DNI ni fotos.
- **Web** (`garantia-web/src`):
  - `chain.ts`: billeteras, lectura y escritura del contrato, PEN y hashes;
  - `main.ts`: pantallas del dueño, el inquilino y el árbitro, cuenta regresiva, historial y cláusula arbitral.

## 7. En Testnet

| Qué | ID |
|---|---|
| **Contrato de la garantía** | [`CD5BLGT2WAZP2CLR42E4W7WT7NBHFKU5AVOKUULWGFQS6JLN4D4G5BTW`](https://stellar.expert/explorer/testnet/contract/CD5BLGT2WAZP2CLR42E4W7WT7NBHFKU5AVOKUULWGFQS6JLN4D4G5BTW) |
| SAC del PEN de prueba | [`CAY3C6CMHGXCGRIBMOL7OFAGALTWRAIQXR7IODKSAVUS7L4MZPGVIDCZ`](https://stellar.expert/explorer/testnet/contract/CAY3C6CMHGXCGRIBMOL7OFAGALTWRAIQXR7IODKSAVUS7L4MZPGVIDCZ) |
| Canilla de PEN de prueba | [`CDKJDZKAE3PDFQER6WH4X4JHE4RIOJVFI4QB4KPKWVROTBVO6ISEL7QD`](https://stellar.expert/explorer/testnet/contract/CDKJDZKAE3PDFQER6WH4X4JHE4RIOJVFI4QB4KPKWVROTBVO6ISEL7QD) |
| Emisor del PEN de prueba | [`GB25IFHOLW3IIYW6UPJG7VKHCDPCCWMA27W2455JK5HVLUJPKE4HI4JF`](https://stellar.expert/explorer/testnet/account/GB25IFHOLW3IIYW6UPJG7VKHCDPCCWMA27W2455JK5HVLUJPKE4HI4JF) |

El script `scripts/garantia-testnet.sh` recorrió tres casos en la red. Cada transacción está en [la evidencia](docs/evidencia/GARANTIA-TESTNET.md).
1. **Salida anticipada con las dos firmas → reclamo de S/ 620** (daños, limpieza y servicios, cada uno con prueba). Lo no reclamado volvió en el acto. Después hubo disputa y **laudo de S/ 300**.
2. **"Vuelve sola":** nadie reclamó, venció la ventana y **un tercero devolvió el 100% al inquilino.**
3. **Acuerdo:** reclamo de renta impaga por S/ 1.000, disputa, el inquilino propone **S/ 500** con el hash del acta de conciliación y el dueño acepta esos mismos valores.

Al final, `historial` muestra las tres garantías en las cuentas del inquilino y del dueño. El wasm desplegado tiene el mismo hash que el que se compila desde este repositorio.

## 8. Cómo ejecutarlo

**Contratos.** Requieren Docker y Bash. No hace falta instalar Rust ni el CLI de Stellar.

```bash
bash scripts/contratos.sh test                                # 32 pruebas
bash scripts/contratos.sh build                               # compila los .wasm en wasm/
bash scripts/contratos.sh script scripts/garantia-testnet.sh  # despliega y recorre los tres casos
```

Con Rust instalado, también funciona `cargo test`. El CI corre las pruebas y el build de la web en cada push.

**Web.** Requiere Node.js 20 o superior.

```bash
cd garantia-web
npm install
npm run dev        # http://localhost:5175
```

- Por defecto usa el despliegue público de Testnet.
- Para usar otro, se crea `garantia-web/.env` con `VITE_GARANTIA_ID`, `VITE_CANILLA_ID`, `VITE_PEN_SAC` y `VITE_PEN_EMISOR`. El script de despliegue lo escribe solo.

**Para probarla:**
1. Conectá la billetera en Testnet y fondeala con Friendbot.
2. Tocá "Agregar PEN" y después "Pedir PEN de prueba".
3. Creá una garantía con los plazos de demo (3 minutos), con otra cuenta como inquilino.
4. Para ver una garantía ya cerrada, buscá la N.º 1, la N.º 2 o la N.º 3.

## 9. Qué hay en el repositorio

| Carpeta | Qué es |
|---|---|
| `contracts/garantia` | El contrato, con 31 pruebas |
| `contracts/pen-prueba` | La canilla de PEN de prueba (solo Testnet), con 1 prueba |
| `garantia-web` | La web |
| `scripts/` | `contratos.sh` (Docker) y `garantia-testnet.sh` (despliegue y casos) |
| `docs/` | Investigación con fuentes, evidencia en Testnet y trabajo previo |

## 10. Limitaciones (dichas de frente)

- **El contrato no juzga, limita.** No puede saber si una prueba es verdadera: guarda su hash, pone un techo y deja disputar.
- **No hay notificaciones:** si el inquilino no entra a tiempo, el reclamo queda firme. En la hoja de ruta están los avisos por correo o WhatsApp a partir de los eventos.
- **Solo Testnet y PEN de prueba.** El PEN de Anclap no es moneda de curso legal, y no verificamos su inscripción ante la SBS. En producción se usaría un sol tokenizado por una entidad regulada.
- **El árbitro lo elige el dueño** al crear la garantía. El inquilino lo ve antes de depositar y puede no aceptar, pero no lo propone. Además, un árbitro de Arbitra Perú hoy no tiene billetera: la salida que funciona sin árbitro es el acuerdo de las partes.
- **La renta la declara el dueño:** el tope de 3 rentas depende de que la renta declarada sea la real. El inquilino la ve antes de depositar.
- **Antes del fin del contrato,** si el dueño no confirma la salida, la plata espera hasta la fecha de fin. Desde ahí alcanza con una firma.
- **Las propuestas no vencen ni se retiran:** una propuesta nueva reemplaza a la anterior, y la otra parte acepta solo los valores que vio.
- **Dos pagos en una transacción:** al cerrar, el contrato paga al dueño y al inquilino juntos. Si una cuenta no puede recibir (por ejemplo, sin línea de confianza), falla el cierre entero hasta que se arregle.
- **El emisor del token manda sobre el token:** si el emisor congela cuentas o usa clawback, el contrato no lo puede evitar. Por eso importa quién emite el sol tokenizado.
- **Un historial por cuenta.** Sirve si el inquilino usa siempre la misma; nada impide abrir una cuenta nueva.
- **Hora del navegador y del ledger:** la web calcula las cuentas regresivas con el reloj del dispositivo; el que manda es el del ledger.
- **Plazos corridos,** no hábiles. Los plazos "reales" de la web son una aproximación.
- **Las actas se comparten por fuera:** el dueño le pasa los archivos al inquilino. A futuro, la administradora las guarda.
- **Lectura legal propia, no una opinión profesional:** la firma de una billetera como firma electrónica (Ley 27269), la bancarización (Ley 28194) y el rubro limpieza.
- **Sin auditoría.** No usar con fondos reales.

## 11. Integrantes

- **Facundo Ayala** ([@jfacundoayala](https://github.com/jfacundoayala)): idea, contrato, web y documentación.
- **Daniel Marron** ([@yughiyami](https://github.com/yughiyami)), Arequipa, Perú: integrante del equipo.

## 12. Trabajo previo y uso de IA

- **Trabajo previo:** este repo empezó el 26/11 con otra idea dentro del mismo evento (verificación de evidencia). Ese código se sacó de la rama principal y sigue en el historial. El detalle está en [docs/TRABAJO-PREVIO.md](docs/TRABAJO-PREVIO.md). **La garantía no depende de ese código.**
- **Uso de IA:**
  - Se usó asistencia de IA (Claude, de Anthropic, y otros modelos para búsquedas) en la investigación (leyes, competencia y datos), el contrato, las pruebas, la web y esta documentación.
  - Las fuentes se revisaron una por una.
  - El equipo decidió la idea, el alcance y las reglas, y revisó el código.

## Licencia
[MIT](LICENSE).
