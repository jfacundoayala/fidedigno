# Demo para el jurado

Todo se prueba en la web publicada, sin instalar nada.

**https://fidedigno-codember.vercel.app**

## En dos minutos

1. Toca **Probar sin billetera**. La web crea un propietario y un inquilino de prueba en Testnet y les carga S/ 10,000 de prueba. Tarda unos segundos.
2. Como **Propietario**, toca **Nueva garantía**. La cuenta del inquilino y el árbitro de prueba ya vienen cargados. Crea la garantía con los **plazos de demo**, que duran minutos.
3. Arriba cambia a **Inquilino** con un clic y toca **Depositar**. La bóveda muestra el dinero guardado, a quién le toca y cuánto tiempo queda.
4. Sigue el botón grande de cada paso. Siempre hay uno solo y dice qué pasa con el dinero.

## Los tres casos reales

En **Mis garantías** escribe el número y toca **Abrir**.

| N.º | Qué pasó | Qué mirar |
|---|---|---|
| **1** | El propietario reclamó un daño con prueba, el inquilino lo disputó y el árbitro decidió | El laudo entre cero y lo reclamado y la huella del laudo en el cierre |
| **2** | Nadie reclamó. Al vencer el plazo un tercero devolvió el 100% al inquilino | Que nadie pudo frenar la devolución |
| **3** | Las dos partes firmaron un acuerdo | El reparto firmado por los dos sobre los mismos valores |

Cada transacción está enlazada en la [evidencia en Testnet](evidencia/GARANTIA-TESTNET.md).

## Para comprobar en la red

- **Contrato** [`CCYHYD6MZ52SONJJWAAXZGETMHC3JQVPEXAQDT6JCQCQMQJLBWURKIFC`](https://stellar.expert/explorer/testnet/contract/CCYHYD6MZ52SONJJWAAXZGETMHC3JQVPEXAQDT6JCQCQMQJLBWURKIFC), con código verificado en stellar.expert.
- **Verified Build** en [Stellar Lab](https://lab.stellar.org/r/testnet/contract/CCYHYD6MZ52SONJJWAAXZGETMHC3JQVPEXAQDT6JCQCQMQJLBWURKIFC).
- **Eventos.** Cada paso de la garantía deja un evento público que se ve en el explorador.
