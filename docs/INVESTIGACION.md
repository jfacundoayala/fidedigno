# Fidedigno: qué nos sirve de los proyectos parecidos

Fecha: 3/12/2026. Los agentes gratis buscaron en 10 temas. Su síntesis salió rota, así que Claude volvió a buscar y confirmó cada dato. Lo que no se pudo confirmar está marcado.

## 1. Qué hacen los sistemas que ya funcionan

| Sistema | Cómo funciona | Qué nos sirve | Fuente |
|---|---|---|---|
| **NSW, Australia (Rental Bonds Online)** | Una parte pide la garantía. La otra recibe un aviso con **14 días** para responder. Si no responde, la garantía **se paga sola**. Para oponerse, el dueño tiene que ir al tribunal (NCAT) en esos 14 días | Es nuestra regla de "el silencio no bloquea la plata". Ya está en el contrato | [nsw.gov.au: bond disputes](https://www.nsw.gov.au/housing-and-construction/renting-a-place-to-live/residential-rental-bonds/dealing-bond-disputes-for-tenants) · [getting your bond back](https://www.nsw.gov.au/housing-and-construction/renting-a-place-to-live/getting-your-bond-back) |
| **Victoria, Australia (RTBA)** | El inquilino puede pedir la garantía solo. Si nadie se opone en 14 días, se le paga. **Desde el 13/10/2026** el dueño tiene que darle **pruebas** (facturas, fotos, presupuestos) antes de reclamar, y esas pruebas **no pueden contradecir el acta de entrada**. No se puede cobrar el desgaste normal | Es **la misma regla que nuestro contrato**: reclamo con prueba en cada rubro y acta de entrada firmada. Es un argumento muy fuerte para el pitch: una ley de 2 meses atrás pide lo que hacemos | [consumer.vic.gov.au: unsupported bond claims](https://www.consumer.vic.gov.au/latest-news/no-more-unsupported-bond-claims-under-new-rental-reforms) · [RTBA: renter claims](https://www.consumer.vic.gov.au/housing/renting/rent-bond-bills-and-condition-reports/bond/starting-or-contesting-a-bond-claim-initiated-by-a-renter) |
| **Nueva Zelanda (Tenancy Services)** | Una parte puede pedir la devolución sin la firma de la otra. En Bond Hub, el inquilino tiene **12 días hábiles** para responder. Si no hay acuerdo, primero mediación y después tribunal | Primero mediación, después juez: es nuestro orden (conciliación y después árbitro) | [tenancy.govt.nz: refunding a bond](https://tenancy.govt.nz/rent-bond-and-bills/bond/refunding-a-bond) |
| **Reino Unido (TDS y DPS)** | Las garantías quedan en esquemas de protección. **Las disputas son pocas** (menos del 1% de los alquileres, según un dato de 2018 que no pudimos actualizar). **La limpieza es la causa número 1**: está en el 54% de las disputas del TDS. Le siguen daños, pintura y renta impaga | **Nos falta el rubro limpieza.** Y "las disputas son pocas" sirve para el pitch: casi todo se resuelve sin árbitro, o sea, se devuelve solo | [NRLA: 2025 deposit disputes](https://www.nrla.org.uk/news/what-2025-taught-us-about-deposit-disputes) · [Property118: disputes remain rare](https://www.property118.com/deposit-disputes-remain-rare-despite-rising-rents-tds/) · [Landlord Today: <1%](https://www.landlordtoday.co.uk/breaking-news/2018/11/less-than-1-of-tenancies-end-in-a-deposit-dispute/) |
| **Brasil (Ley del Inquilinato 8.245, art. 38 §2)** | La garantía en efectivo **no puede pasar de 3 meses** de alquiler y va a una cuenta de ahorro. **Los intereses son del inquilino** | Es un **antecedente latino del tope de 3 rentas** (el mismo del proyecto 4962). Los intereses los dejamos para más adelante (ver punto 3) | [modeloinicial: art. 38](https://modeloinicial.com.br/lei/L-8245-1991/lei-inquilinato/art-38) (copia del texto legal; no pudimos abrir la versión oficial de planalto.gov.br) |
| **Obligo (EE.UU.)** | Reemplaza la garantía: el inquilino paga una cuota (desde unos US$ 8 por mes) y autoriza cobros. Si hay daños, Obligo le paga al dueño y después le cobra al inquilino. No es un seguro | El NCLC (centro de defensa del consumidor de EE.UU.) critica que estos productos **le dan al dueño lo mismo que una garantía, pero esquivan las protecciones del inquilino**. Nosotros vamos al revés: custodiamos la garantía con reglas | [Obligo: cómo funciona](https://help.myobligo.com/en/articles/4404457-how-does-obligo-s-no-deposit-service-work) · [NYT (copia en UT Law)](https://law.utexas.edu/wp-content/uploads/sites/11/2026/06/More-Renters-Are-Using-Tools-to-Skip-Security-Deposits-but-Theres-a-Catch-The-New-York-Times.pdf) |
| **Trustless Work (Stellar)** | Es una infraestructura de escrow con roles: Approver, Release Signer, Dispute Resolver, Receiver y Platform. **Regla: quien resuelve la disputa no puede tener un rol que pueda abrirla** | Ya lo cumplimos: el contrato rechaza partes repetidas (`PartesRepetidas`). Hay que **decirlo en el pitch** y citar el patrón | [docs: roles](https://docs.trustlesswork.com/trustless-work/developer-resources/smart-escrow-design/roles-in-trustless-work) |
| **Kleros (Ethereum)** | Escrow con un jurado sorteado entre desconocidos. Propone **mediación primero** y arbitraje después | No nos sirve el jurado: en Perú pesa más un árbitro de una institución (Arbitra Perú). El orden mediación y después arbitraje sí coincide | [docs.kleros.io: escrow](https://docs.kleros.io/products/escrow) |
| **Infocorp "Inquilino Perfecto" (Perú)** | El dueño paga **S/ 250** para reportar a un inquilino moroso durante 6 meses. Pide contrato notariado | **El dueño peruano ya paga por protegerse.** Es una referencia de precio para nuestra tarifa (dato de 2023-2024, sin confirmar el precio actual) | [El Tiempo](https://eltiempo.pe/economia/reporte-de-inquilinos-morosos-en-peru-guia-para-notificar-la-deuda-en-infocorp-2023-aj/) · [Perú21](https://peru21.pe/economia/conoce-el-programa-inquilino-perfecto-un-servicio-confiable-para-duenos-de-viviendas/) |

**No encontramos:**
- las tarifas de Inquilinos Morosos SAC;
- un proyecto en Stellar de alquiler en soles;
- los datos del Bono de Arrendamiento regular del MVCS (solo apareció el bono de emergencia, de S/ 500 por mes);
- datos de México, Colombia y Chile que agregaran algo nuevo.

## 2. Cambios que proponemos (de más a menos valor)

**Contrato**
1. **Agregar el rubro `Limpieza`.** Es la causa número 1 de disputas en el Reino Unido. Hoy entraría forzado como "Daños".
   - Costo: una variante más en `Concepto` y un test.
   - Ojo: el proyecto 4962 habla de renta, servicios y daños. Lo justificamos como limpieza para devolver el inmueble "en el estado en que se recibió", según el acta de entrada.
2. **Aviso previo al reclamo (idea de Victoria).** Por ahora no lo agregaría: sumaría un paso y un plazo más. Nuestra prueba obligatoria en cada rubro ya cubre lo esencial.

**Producto y web**

3. **Checklist del acta de entrada por ambiente** (pisos, paredes, baño, cocina, llaves, medidores) con fotos. Lo pide la regla de Victoria y es la prueba que más pesa en las disputas del Reino Unido.
4. **Un aviso en la web: "el desgaste normal no se cobra"**, en el formulario de reclamo.
5. **Contador de "garantías devueltas solas".** Si las disputas son pocas, este número muestra que el sistema funciona sin árbitro.

**Pitch**

6. Una frase de cierre: **"Lo que Australia acaba de hacer ley en octubre, nosotros lo hacemos código, en soles."**
7. El tope de 3 rentas ya existe en Brasil desde 1991 y lo propone el proyecto 4962 en Perú. No es una idea nuestra: es el estándar de la región.
8. Frente a los "reemplazos de garantía" (Obligo, Finaer, SURA): ellos protegen al dueño cobrándole al inquilino. **Nosotros protegemos a los dos sin tocar la plata.**

**Negocio**

9. **Referencia de precio:** el dueño ya paga S/ 250 por 6 meses de reporte en Infocorp. Una tarifa fija similar (por ejemplo, S/ 150 a S/ 250 por garantía, pagada por el dueño o la administradora) es creíble. Es una hipótesis: falta validarla con administradoras.

## 3. Ideas que dejamos para después
- **Intereses para el inquilino** (como en Brasil o en algunos estados de EE.UU.). Choca con la decisión de no invertir la garantía, que tiene menos riesgo y es más fácil de explicar. Va en la hoja de ruta como opción con un instrumento regulado.
- **Jurado sorteado al estilo Kleros:** no conviene. En Perú el árbitro institucional da más confianza y su laudo se puede ejecutar.
- **Reemplazar la garantía al estilo Obligo:** no conviene. Es otro negocio (crédito y seguro) y tiene la crítica de los defensores del consumidor.
