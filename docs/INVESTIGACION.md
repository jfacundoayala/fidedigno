# Investigación. De dónde salen las reglas de Fidedigno

Revisamos cómo se custodian las garantías de alquiler en otros países y qué hacen los productos parecidos. Cada dato tiene su fuente y lo que no pudimos confirmar queda señalado. Fecha de consulta 3/12/2026.

## 1. Sistemas que ya funcionan

| Sistema | Cómo opera | Qué tomamos | Fuente |
|---|---|---|---|
| **NSW, Australia** (Rental Bonds Online) | Una parte pide la garantía y la otra recibe un aviso con **14 días** para responder. Sin respuesta, el depósito **se paga solo**. Para oponerse, el propietario acude al tribunal (NCAT) dentro de ese plazo | La regla de que el silencio no bloquea el dinero | [Disputas de garantía](https://www.nsw.gov.au/housing-and-construction/renting-a-place-to-live/residential-rental-bonds/dealing-bond-disputes-for-tenants) · [Recuperar la garantía](https://www.nsw.gov.au/housing-and-construction/renting-a-place-to-live/getting-your-bond-back) |
| **Victoria, Australia** (RTBA) | El inquilino puede pedir la devolución sin la otra firma y, si nadie se opone en 14 días, la recibe. **Desde el 13/10/2026** el propietario debe entregar **pruebas** (facturas, fotos, presupuestos) antes de reclamar, y estas **no pueden contradecir el acta de entrada**. El desgaste normal no se cobra | La misma lógica del contrato, con prueba por rubro y acta de entrada firmada | [Fin de los reclamos sin sustento](https://www.consumer.vic.gov.au/latest-news/no-more-unsupported-bond-claims-under-new-rental-reforms) · [Reclamos iniciados por el inquilino](https://www.consumer.vic.gov.au/housing/renting/rent-bond-bills-and-condition-reports/bond/starting-or-contesting-a-bond-claim-initiated-by-a-renter) |
| **Nueva Zelanda** (Tenancy Services) | Cualquiera de las partes solicita la devolución. En Bond Hub el inquilino tiene **12 días hábiles** para responder. Sin acuerdo, primero hay mediación y luego tribunal | El orden conciliación y después árbitro | [Devolución de la garantía](https://tenancy.govt.nz/rent-bond-and-bills/bond/refunding-a-bond) |
| **Reino Unido** (TDS y DPS) | Las garantías quedan en esquemas de protección y **las disputas son pocas** (menos del 1% de los alquileres según un dato de 2018 que no pudimos actualizar). **La limpieza es la primera causa** y aparece en el 54% de las disputas del TDS, seguida de daños, pintura y renta impaga | El rubro `Limpieza` y la idea de que casi todo se devuelve sin árbitro | [NRLA, disputas 2025](https://www.nrla.org.uk/news/what-2025-taught-us-about-deposit-disputes) · [Property118](https://www.property118.com/deposit-disputes-remain-rare-despite-rising-rents-tds/) · [Landlord Today](https://www.landlordtoday.co.uk/breaking-news/2018/11/less-than-1-of-tenancies-end-in-a-deposit-dispute/) |
| **Brasil** (Ley del Inquilinato 8.245, art. 38 §2) | La garantía en efectivo **no puede superar tres meses** de alquiler y va a una cuenta de ahorro cuyos intereses son del inquilino | Un antecedente latinoamericano del tope de tres rentas, el mismo que propone el proyecto 4962 | [Texto del art. 38](https://modeloinicial.com.br/lei/L-8245-1991/lei-inquilinato/art-38) (copia del texto legal, porque la versión oficial de planalto.gov.br no abrió) |
| **Obligo** (EE. UU.) | Reemplaza la garantía. El inquilino paga una cuota desde unos US$ 8 al mes y autoriza cobros. Si hay daños, Obligo paga al propietario y luego cobra al inquilino | El contraste. El NCLC, centro de defensa del consumidor, critica que estos productos dan al propietario lo mismo que una garantía y esquivan las protecciones del inquilino | [Cómo funciona Obligo](https://help.myobligo.com/en/articles/4404457-how-does-obligo-s-no-deposit-service-work) · [NYT, copia en UT Law](https://law.utexas.edu/wp-content/uploads/sites/11/2026/06/More-Renters-Are-Using-Tools-to-Skip-Security-Deposits-but-Theres-a-Catch-The-New-York-Times.pdf) |
| **Mica** (México, financiado por el SCF de Stellar) | Póliza de protección de renta en pesos mexicanos. Cuesta entre 20% y 50% de una renta al año, cubre hasta 12 meses de rentas caídas y desaloja por arbitraje privado | El competidor más cercano dentro de Stellar, pero protege solo al propietario y no custodia el depósito del inquilino | [mica.rent](https://mica.rent/) · [Stellarlight](https://stellarlight.xyz/project/mica) |
| **Trustless Work** (Stellar) | Infraestructura de escrow con roles (Approver, Release Signer, Dispute Resolver, Receiver y Platform). Quien resuelve una disputa no puede tener un rol capaz de abrirla | El contrato rechaza partes repetidas con `PartesRepetidas` | [Roles](https://docs.trustlesswork.com/trustless-work/developer-resources/smart-escrow-design/roles-in-trustless-work) |
| **Kleros** (Ethereum) | Escrow con un jurado sorteado. Propone mediación primero y arbitraje después | Solo el orden. En Perú pesa más un árbitro institucional como Arbitra Perú | [Escrow de Kleros](https://docs.kleros.io/products/escrow) |
| **Infocorp "Inquilino Perfecto"** (Perú) | El propietario paga **S/ 250** para reportar a un inquilino moroso durante seis meses, con contrato notariado | Prueba de que el propietario peruano ya paga por protegerse y referencia para la tarifa (dato de 2023 y 2024, sin confirmar el precio actual) | [El Tiempo](https://eltiempo.pe/economia/reporte-de-inquilinos-morosos-en-peru-guia-para-notificar-la-deuda-en-infocorp-2023-aj/) · [Perú21](https://peru21.pe/economia/conoce-el-programa-inquilino-perfecto-un-servicio-confiable-para-duenos-de-viviendas/) |

### Lo que no encontramos

- Las tarifas de Inquilinos Morosos SAC.
- Un proyecto en Stellar de alquiler en soles.
- Cifras de México, Colombia o Chile que agregaran algo nuevo.

### Proyectos parecidos en Stellar

Lo consultamos con Stellar Raven (Stellarlight y las entregas de hackatones en DoraHacks) el 3/12/2026.

| Proyecto | Qué hace | Diferencia con Fidedigno |
|---|---|---|
| **Blendlord** y **Pledge** (HackMeridian 2026) | Depósitos de alquiler en USDC que generan rendimiento en Blend | Dólares y rendimiento. No traen reglas de alquiler peruano ni devolución por silencio |
| **SafeTrust** (Stellar Hacks Real-World ZK) | Escrow P2P para hoteles, alquileres vacacionales y depósitos | Escrow general, sin rubros ni tope |
| **BeTrustless** (Stellar PULSO) | Depósitos de garantía de BeTrusty sobre Trustless Work | Usa la infraestructura genérica de Trustless Work |
| **AlquilaChain** (Ideatón Stellar Chile) | Idea para el mercado inmobiliario de Latinoamérica | Quedó en idea |
| **Mica** (México, SCF) | Póliza de protección de renta | Protege al propietario y no custodia el depósito |

Ninguno trabaja en soles ni escribe en el contrato reglas de una ley de alquiler.

### El sol en Stellar hoy

El PEN de Anclap (`anclap.com`) lo tienen **41,435 cuentas** y circulan unos **48,300 soles**, según Stellarlight al 3/12/2026. La red ya da acceso a soles digitales, solo que todavía nadie los usa para el alquiler.
- Datos del Bono de Arrendamiento regular del MVCS (solo apareció el bono de emergencia de S/ 500 mensuales).

## 2. Cómo se tradujo al producto

| Hallazgo | Decisión en Fidedigno | Estado |
|---|---|---|
| Limpieza es la primera causa de disputas en el Reino Unido | Rubro `Limpieza`, justificado como devolver el inmueble en el estado del acta de entrada | En el contrato |
| Victoria exige prueba coherente con el acta | Hash de prueba en cada rubro y acta de entrada firmada por ambas partes | En el contrato |
| NSW y Victoria pagan solos ante el silencio | Devolución automática al vencer la ventana | En el contrato |
| Las mejores pruebas son el acta y las fotos | Checklist por ambiente (pisos, paredes, baño, cocina, llaves y medidores) | En la web |
| El desgaste normal no se cobra | Aviso en el formulario de reclamo | En la web |
| Aviso previo al reclamo, como en Victoria | Descartado por ahora porque suma un paso y un plazo, y la prueba por rubro ya cubre lo esencial | Hoja de ruta |

## 3. Ideas que dejamos para después

- **Intereses para el inquilino**, como en Brasil o en algunos estados de EE. UU. Chocan con la decisión de no invertir la garantía, que reduce el riesgo y simplifica la explicación. Podrían volver con un instrumento regulado.
- **Jurado sorteado al estilo Kleros.** En Perú da más confianza un árbitro institucional cuyo laudo se puede ejecutar.
- **Reemplazar la garantía al estilo Obligo.** Es otro negocio (crédito y seguro) y carga con la crítica de los defensores del consumidor.
