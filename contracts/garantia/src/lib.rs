//! Garantía de alquiler en soles.
//!
//! Un solo contrato guarda muchas garantías. Ninguna cuenta puede mover la
//! plata por fuera de estas reglas: no hay admin ni upgrade.
//!
//! - El dueño crea la garantía y firma el acta de entrada (su hash). El
//!   monto no puede superar 3 rentas.
//! - El inquilino confirma la misma acta y deposita.
//! - La salida (acta de salida) abre la ventana de reclamo. Antes del fin
//!   del contrato necesita las dos firmas: una parte la propone y la otra la
//!   confirma. Así nadie puede "terminar" el alquiler a espaldas del otro.
//!   Desde el fin del contrato alcanza con una. La prórroga también necesita
//!   las dos firmas.
//! - Si el dueño da conformidad, o si nadie reclama en la ventana, todo
//!   vuelve al inquilino.
//! - El dueño solo puede reclamar por renta impaga, servicios, daños o
//!   limpieza, con una prueba por rubro. Lo no reclamado vuelve al inquilino en el acto.
//! - El inquilino acepta o disputa. Si calla, el reclamo queda firme.
//! - Una disputa se cierra por acuerdo de las dos partes o por el laudo del
//!   árbitro (entre 0 y lo reclamado). Si el árbitro no decide en su plazo,
//!   todo vuelve al inquilino.
//! - Cada cierre suma al historial público de las dos cuentas: una
//!   reputación de alquiler portátil y verificable, sin datos personales.
//!   Solo cuentan las garantías con el depósito bloqueado al menos la
//!   duración mínima fijada al desplegar (30 días en producción).
//!   Cualquiera puede renovar su almacenamiento con `extender_historial`.
//! - El cierre por laudo o acuerdo guarda la huella del documento
//!   (`hash_cierre`).
//! - Los pagos no se pueden trabar: si una cuenta no puede recibir el PEN
//!   (borró o limitó su línea de confianza), el monto queda a su nombre y lo
//!   cobra cuando quiera con `retirar`. Se consulta con `retirable`.
//! - Mínimos: la garantía es de al menos S/ 100 y cada plazo respeta el
//!   mínimo fijado al desplegar (2 minutos en Testnet, 72 horas en
//!   producción).
//! - Las propuestas de salida y de prórroga vencen: la otra parte tiene el
//!   plazo de respuesta (y al menos un día) para aceptarlas.
//! - Cualquier propuesta de acuerdo hecha mientras corre el plazo de
//!   respuesta abre la disputa, así negociar no le hace perder el plazo a
//!   nadie.

#![no_std]

use soroban_sdk::{
    panic_with_error,
    contract, contracterror, contractevent, contractimpl, contracttype, token, Address, BytesN,
    Env, Vec,
};

mod test;

/// Tope de rubros por reclamo.
pub const MAX_RUBROS: u32 = 10;
/// Tope de cualquier plazo: un año.
pub const MAX_PLAZO: u64 = 365 * 24 * 60 * 60;
/// Piso absoluto de cualquier plazo: 2 minutos. El mínimo real de cada
/// despliegue se fija en el constructor y nunca puede ser menor a este.
/// En Testnet se usa 120 s para la demo; en producción, 72 h.
pub const MIN_PLAZO: u64 = 120;
/// Mínimo recomendado para producción: 72 horas. Sin notificaciones, menos de
/// tres días deja al inquilino expuesto a perder un plazo un fin de semana.
pub const MIN_PLAZO_PRODUCCION: u64 = 72 * 60 * 60;
/// Duración mínima recomendada en producción para que una garantía cuente
/// en el historial: 30 días con el depósito bloqueado.
pub const MIN_DURACION_PRODUCCION: u64 = 30 * 24 * 60 * 60;
/// Mínimo de la garantía: S/ 100 (el PEN tiene 7 decimales). Evita inflar
/// el historial con garantías de centavos.
pub const MIN_MONTO: i128 = 100 * 10_000_000;
/// Tope de la garantía, en rentas.
pub const MAX_RENTAS: i128 = 3;
/// Tope de la duración del contrato (o de una prórroga) desde hoy: 5 años.
pub const MAX_DURACION: u64 = 5 * 365 * 24 * 60 * 60;
/// Vigencia mínima de una propuesta de salida o de prórroga: un día. La
/// vigencia real es el plazo de respuesta si es mayor.
pub const MIN_VIGENCIA: u64 = 24 * 60 * 60;

const DIA_EN_LEDGERS: u32 = 17_280;
const TTL_UMBRAL: u32 = 30 * DIA_EN_LEDGERS;

#[contracttype]
#[derive(Clone)]
enum DataKey {
    Contador,
    Garantia(u64),
    Acuerdo(u64),
    SalidaPropuesta(u64),
    Prorroga(u64),
    Historial(Address),
    /// El único token que acepta este despliegue (el PEN).
    Token,
    /// Plazo mínimo de este despliegue, fijado en el constructor.
    MinPlazo,
    /// Duración mínima para contar en el historial, fijada en el constructor.
    MinDuracion,
    /// Pagos que no se pudieron transferir y esperan `retirar`.
    Retirable(Address),
}

#[contracttype]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Estado {
    /// Creada por el dueño, esperando el depósito.
    Creada,
    /// Depositada; el alquiler está en curso.
    Activa,
    /// Hubo acta de salida; corre la ventana de reclamo.
    EnSalida,
    /// El dueño reclamó; corre el plazo de respuesta del inquilino.
    Reclamada,
    /// El inquilino disputó; decide el árbitro o un acuerdo.
    EnDisputa,
    /// Terminada; no queda saldo.
    Cerrada,
    /// El dueño la canceló antes del depósito.
    Cancelada,
}

/// Lo único que el dueño puede descontar. El desgaste normal por uso nunca
/// se descuenta: `Danos` y `Limpieza` se miden contra el acta de entrada.
#[contracttype]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Concepto {
    RentaImpaga,
    Servicios,
    Danos,
    /// Dejar el inmueble limpio como figura en el acta de entrada.
    Limpieza,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Rubro {
    pub concepto: Concepto,
    pub monto: i128,
    /// Hash de la prueba (foto, recibo, factura). No puede ser cero.
    pub prueba: BytesN<32>,
}

/// Plazos en segundos.
#[contracttype]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub struct Plazos {
    /// Desde el acta de salida, para que el dueño reclame.
    pub reclamo: u64,
    /// Desde el reclamo, para que el inquilino acepte o dispute.
    pub respuesta: u64,
    /// Desde la disputa, para que el árbitro decida.
    pub arbitro: u64,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Terminos {
    pub inquilino: Address,
    pub arbitro: Address,
    pub token: Address,
    pub renta: i128,
    pub monto: i128,
    /// Fin del contrato de alquiler (segundos Unix). Antes de esta fecha,
    /// la salida necesita la firma de las dos partes.
    pub fin_contrato: u64,
    pub plazos: Plazos,
    /// Hash del contrato de alquiler (el PDF queda fuera de la cadena).
    pub hash_contrato: BytesN<32>,
    /// Hash del acta de entrada (fotos y checklist).
    pub acta_entrada: BytesN<32>,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Acuerdo {
    pub propone: Address,
    pub al_dueno: i128,
    /// Hash del acta de conciliación o del documento del acuerdo.
    pub hash: BytesN<32>,
}

/// Salida anticipada propuesta por una parte, que la otra tiene que confirmar.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct SalidaPropuesta {
    pub propone: Address,
    pub acta: BytesN<32>,
    /// Cuándo se propuso. Vence según `vigencia`.
    pub en: u64,
}

/// Prórroga del contrato propuesta por una parte.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Prorroga {
    pub propone: Address,
    pub nuevo_fin: u64,
    /// Cuándo se propuso. Vence según `vigencia`.
    pub en: u64,
}

/// Historial público de una cuenta. Solo cuenta garantías cerradas.
#[contracttype]
#[derive(Clone, Debug, Default, Eq, PartialEq)]
pub struct Historial {
    /// Garantías cerradas como inquilino.
    pub como_inquilino: u32,
    /// De esas, cuántas volvieron completas (sin ningún descuento).
    pub devueltas_completas: u32,
    /// Garantías cerradas como dueño.
    pub como_dueno: u32,
    /// De esas, en cuántas el dueño reclamó algo.
    pub con_reclamo: u32,
    /// Garantías cerradas que pasaron por una disputa (con cualquier rol).
    pub disputas: u32,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Garantia {
    pub dueno: Address,
    pub terminos: Terminos,
    pub estado: Estado,
    /// Lo que el contrato guarda hoy para esta garantía.
    pub saldo: i128,
    /// Cuándo se depositó (0 mientras no se depositó).
    pub deposito_en: u64,
    pub acta_salida: Option<BytesN<32>>,
    pub salida_en: u64,
    pub rubros: Vec<Rubro>,
    pub reclamado: i128,
    pub reclamo_en: u64,
    pub disputa_en: u64,
    pub pagado_dueno: i128,
    pub devuelto_inquilino: i128,
    /// Huella del laudo o del acuerdo con que se cerró (si fue así).
    pub hash_cierre: Option<BytesN<32>>,
}

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum Error {
    MontoInvalido = 1,
    SuperaTresRentas = 2,
    PartesRepetidas = 3,
    PlazoInvalido = 4,
    NoExiste = 5,
    EstadoInvalido = 6,
    ActaDistinta = 7,
    NoEsParte = 8,
    FueraDePlazo = 9,
    TodaviaEnPlazo = 10,
    RubrosInvalidos = 11,
    PruebaFaltante = 12,
    ReclamoExcedeSaldo = 13,
    LaudoExcedeReclamo = 14,
    SinAcuerdo = 15,
    MismaParte = 16,
    HashVacio = 17,
    SinSalidaPropuesta = 18,
    FinInvalido = 19,
    SinProrroga = 20,
    /// Lo que se acepta no coincide con lo propuesto (monto, acta o fecha).
    PropuestaDistinta = 21,
    /// El inquilino firmó términos distintos de los guardados.
    TerminosDistintos = 22,
    /// El token no es el que acepta este despliegue.
    TokenNoPermitido = 23,
    /// La cuenta no tiene pagos retenidos para retirar.
    NadaQueRetirar = 24,
    /// La propuesta venció sin que la otra parte la aceptara.
    PropuestaVencida = 25,
}

#[contractevent]
pub struct Creada {
    #[topic]
    pub id: u64,
    #[topic]
    pub dueno: Address,
    #[topic]
    pub inquilino: Address,
    pub monto: i128,
}

#[contractevent]
pub struct Cancelada {
    #[topic]
    pub id: u64,
}

/// Un pago que no se pudo transferir y quedó a nombre de la cuenta.
#[contractevent]
pub struct PagoRetenido {
    #[topic]
    pub cuenta: Address,
    pub monto: i128,
}

#[contractevent]
pub struct Retirado {
    #[topic]
    pub cuenta: Address,
    pub destino: Address,
    pub monto: i128,
}

#[contractevent]
pub struct Depositada {
    #[topic]
    pub id: u64,
    pub monto: i128,
}

#[contractevent]
pub struct Salida {
    #[topic]
    pub id: u64,
    pub acta: BytesN<32>,
    pub por: Address,
    /// Quien confirmó la salida anticipada (None si alcanzó una firma).
    pub confirma: Option<Address>,
}

#[contractevent]
pub struct SalidaPropuestaEv {
    #[topic]
    pub id: u64,
    pub propone: Address,
}

#[contractevent]
pub struct ProrrogaPropuesta {
    #[topic]
    pub id: u64,
    pub propone: Address,
    pub nuevo_fin: u64,
}

#[contractevent]
pub struct Prorrogada {
    #[topic]
    pub id: u64,
    pub nuevo_fin: u64,
}

#[contractevent]
pub struct Reclamo {
    #[topic]
    pub id: u64,
    pub reclamado: i128,
    pub devuelto_en_el_acto: i128,
}

#[contractevent]
pub struct Disputa {
    #[topic]
    pub id: u64,
}

#[contractevent]
pub struct AcuerdoPropuesto {
    #[topic]
    pub id: u64,
    pub propone: Address,
    pub al_dueno: i128,
    pub hash: BytesN<32>,
}

/// Cierre de una garantía: cuánto fue a cada uno y por qué.
#[contractevent]
pub struct Cerrada {
    #[topic]
    pub id: u64,
    #[topic]
    pub motivo: Motivo,
    pub al_dueno: i128,
    pub al_inquilino: i128,
    /// Huella del laudo o del acuerdo, si el cierre fue por uno de ellos.
    pub hash: Option<BytesN<32>>,
}

#[contracttype]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Motivo {
    Conformidad,
    SinReclamo,
    ReclamoAceptado,
    ReclamoFirme,
    Acuerdo,
    Laudo,
    ArbitroSinDecidir,
}

#[contract]
pub struct GarantiaContract;

#[contractimpl]
impl GarantiaContract {
    /// Al desplegar se fija el único token que se acepta (el PEN). Así nadie
    /// puede armar garantías con un token propio sin valor para inflar su
    /// historial.
    ///
    /// También se fija el plazo mínimo de reclamo, respuesta y árbitro
    /// (120 s en Testnet para la demo, 72 h en producción). Queda grabado y
    /// nadie lo puede cambiar después.
    ///
    /// Y la duración mínima que una garantía tiene que tener el depósito
    /// bloqueado para contar en el historial (120 s en Testnet, 30 días en
    /// producción). También queda grabada.
    pub fn __constructor(env: Env, token: Address, min_plazo: u64, min_duracion: u64) {
        for minimo in [min_plazo, min_duracion] {
            if !(MIN_PLAZO..=MAX_PLAZO).contains(&minimo) {
                panic_with_error!(&env, Error::PlazoInvalido);
            }
        }
        env.storage().instance().set(&DataKey::Token, &token);
        env.storage().instance().set(&DataKey::MinPlazo, &min_plazo);
        env.storage().instance().set(&DataKey::MinDuracion, &min_duracion);
    }

    /// El plazo mínimo de este despliegue, en segundos.
    pub fn min_plazo(env: Env) -> u64 {
        env.storage().instance().get(&DataKey::MinPlazo).unwrap()
    }

    /// Cuánto tiene que durar una garantía, desde el depósito hasta el
    /// cierre, para contar en el historial. En segundos.
    pub fn min_duracion(env: Env) -> u64 {
        env.storage().instance().get(&DataKey::MinDuracion).unwrap()
    }

    /// El token que acepta este despliegue.
    pub fn token(env: Env) -> Address {
        env.storage().instance().get(&DataKey::Token).unwrap()
    }

    /// El dueño crea la garantía y firma el acta de entrada. Devuelve el id.
    pub fn crear(env: Env, dueno: Address, terminos: Terminos) -> Result<u64, Error> {
        dueno.require_auth();
        validar_terminos(&env, &dueno, &terminos)?;

        let id: u64 = env
            .storage()
            .instance()
            .get(&DataKey::Contador)
            .unwrap_or(0u64)
            + 1;
        env.storage().instance().set(&DataKey::Contador, &id);
        env.storage()
            .instance()
            .extend_ttl(TTL_UMBRAL, env.storage().max_ttl());

        let g = Garantia {
            dueno: dueno.clone(),
            terminos: terminos.clone(),
            estado: Estado::Creada,
            saldo: 0,
            deposito_en: 0,
            acta_salida: None,
            salida_en: 0,
            rubros: Vec::new(&env),
            reclamado: 0,
            reclamo_en: 0,
            disputa_en: 0,
            pagado_dueno: 0,
            devuelto_inquilino: 0,
            hash_cierre: None,
        };
        guardar(&env, id, &g);

        Creada {
            id,
            dueno,
            inquilino: terminos.inquilino,
            monto: terminos.monto,
        }
        .publish(&env);
        Ok(id)
    }

    /// El dueño cancela una garantía que todavía no se depositó.
    pub fn cancelar(env: Env, id: u64) -> Result<(), Error> {
        let mut g = cargar(&env, id)?;
        g.dueno.require_auth();
        exigir(&g, Estado::Creada)?;
        g.estado = Estado::Cancelada;
        guardar(&env, id, &g);
        Cancelada { id }.publish(&env);
        Ok(())
    }

    /// El inquilino firma los mismos términos (con la misma acta de entrada)
    /// y deposita el monto. Si el dueño cambió algo, el depósito falla.
    pub fn depositar(env: Env, id: u64, terminos: Terminos) -> Result<(), Error> {
        let mut g = cargar(&env, id)?;
        g.terminos.inquilino.require_auth();
        exigir(&g, Estado::Creada)?;
        if terminos.acta_entrada != g.terminos.acta_entrada {
            return Err(Error::ActaDistinta);
        }
        if terminos != g.terminos {
            return Err(Error::TerminosDistintos);
        }
        // Si el contrato de alquiler ya terminó, no tiene sentido depositar.
        if env.ledger().timestamp() >= g.terminos.fin_contrato {
            return Err(Error::FinInvalido);
        }

        token::TokenClient::new(&env, &g.terminos.token).transfer(
            &g.terminos.inquilino,
            env.current_contract_address(),
            &g.terminos.monto,
        );
        g.saldo = g.terminos.monto;
        g.deposito_en = env.ledger().timestamp();
        g.estado = Estado::Activa;
        guardar(&env, id, &g);

        Depositada {
            id,
            monto: g.terminos.monto,
        }
        .publish(&env);
        Ok(())
    }

    /// Una parte registra el acta de salida. Desde el fin del contrato, la
    /// salida queda hecha y empieza la ventana de reclamo. Antes, queda como
    /// propuesta y la otra parte tiene que confirmarla con `confirmar_salida`.
    pub fn registrar_salida(
        env: Env,
        id: u64,
        por: Address,
        acta_salida: BytesN<32>,
    ) -> Result<(), Error> {
        let mut g = cargar(&env, id)?;
        por.require_auth();
        exigir_parte(&g, &por)?;
        exigir(&g, Estado::Activa)?;
        no_vacio(&env, &acta_salida)?;

        if env.ledger().timestamp() >= g.terminos.fin_contrato {
            salir(&env, id, &mut g, por, acta_salida, None);
        } else {
            let key = DataKey::SalidaPropuesta(id);
            env.storage().persistent().set(
                &key,
                &SalidaPropuesta {
                    propone: por.clone(),
                    acta: acta_salida,
                    en: env.ledger().timestamp(),
                },
            );
            env.storage()
                .persistent()
                .extend_ttl(&key, TTL_UMBRAL, env.storage().max_ttl());
            SalidaPropuestaEv { id, propone: por }.publish(&env);
        }
        Ok(())
    }

    /// La otra parte confirma la salida anticipada firmando la misma acta.
    /// Si quien propuso cambió el acta, la confirmación falla.
    pub fn confirmar_salida(
        env: Env,
        id: u64,
        por: Address,
        acta: BytesN<32>,
    ) -> Result<(), Error> {
        let mut g = cargar(&env, id)?;
        por.require_auth();
        exigir_parte(&g, &por)?;
        exigir(&g, Estado::Activa)?;
        let p = Self::salida_propuesta(env.clone(), id)?;
        if p.propone == por {
            return Err(Error::MismaParte);
        }
        if p.acta != acta {
            return Err(Error::PropuestaDistinta);
        }
        if vencido(&env, p.en, vigencia(&g)) {
            return Err(Error::PropuestaVencida);
        }
        salir(&env, id, &mut g, p.propone, p.acta, Some(por));
        Ok(())
    }

    /// Una parte propone extender el contrato (renovación).
    pub fn proponer_prorroga(env: Env, id: u64, por: Address, nuevo_fin: u64) -> Result<(), Error> {
        let g = cargar(&env, id)?;
        por.require_auth();
        exigir_parte(&g, &por)?;
        exigir(&g, Estado::Activa)?;
        if nuevo_fin <= g.terminos.fin_contrato
            || nuevo_fin > env.ledger().timestamp().saturating_add(MAX_DURACION)
        {
            return Err(Error::FinInvalido);
        }
        let key = DataKey::Prorroga(id);
        env.storage().persistent().set(
            &key,
            &Prorroga {
                propone: por.clone(),
                nuevo_fin,
                en: env.ledger().timestamp(),
            },
        );
        env.storage()
            .persistent()
            .extend_ttl(&key, TTL_UMBRAL, env.storage().max_ttl());
        ProrrogaPropuesta {
            id,
            propone: por,
            nuevo_fin,
        }
        .publish(&env);
        Ok(())
    }

    /// La otra parte acepta la prórroga con la misma fecha: cambia el fin
    /// del contrato.
    pub fn aceptar_prorroga(
        env: Env,
        id: u64,
        por: Address,
        nuevo_fin: u64,
    ) -> Result<(), Error> {
        let mut g = cargar(&env, id)?;
        por.require_auth();
        exigir_parte(&g, &por)?;
        exigir(&g, Estado::Activa)?;
        let p = Self::prorroga(env.clone(), id)?;
        if p.propone == por {
            return Err(Error::MismaParte);
        }
        if p.nuevo_fin != nuevo_fin {
            return Err(Error::PropuestaDistinta);
        }
        if vencido(&env, p.en, vigencia(&g)) {
            return Err(Error::PropuestaVencida);
        }
        if p.nuevo_fin <= env.ledger().timestamp() {
            return Err(Error::FinInvalido);
        }
        g.terminos.fin_contrato = p.nuevo_fin;
        guardar(&env, id, &g);
        env.storage().persistent().remove(&DataKey::Prorroga(id));
        Prorrogada {
            id,
            nuevo_fin: p.nuevo_fin,
        }
        .publish(&env);
        Ok(())
    }

    /// El dueño da conformidad sin observaciones: todo vuelve al inquilino ya.
    pub fn dar_conformidad(env: Env, id: u64) -> Result<(), Error> {
        let mut g = cargar(&env, id)?;
        g.dueno.require_auth();
        exigir(&g, Estado::EnSalida)?;
        cerrar(&env, id, &mut g, 0, Motivo::Conformidad, None);
        Ok(())
    }

    /// Pasada la ventana sin reclamo, cualquiera devuelve todo al inquilino.
    pub fn devolver_sin_reclamo(env: Env, id: u64) -> Result<(), Error> {
        let mut g = cargar(&env, id)?;
        exigir(&g, Estado::EnSalida)?;
        if !vencido(&env, g.salida_en, g.terminos.plazos.reclamo) {
            return Err(Error::TodaviaEnPlazo);
        }
        cerrar(&env, id, &mut g, 0, Motivo::SinReclamo, None);
        Ok(())
    }

    /// El dueño reclama, dentro de la ventana, por rubros permitidos y con
    /// una prueba en cada uno. Lo no reclamado vuelve al inquilino en el acto.
    pub fn reclamar(env: Env, id: u64, rubros: Vec<Rubro>) -> Result<(), Error> {
        let mut g = cargar(&env, id)?;
        g.dueno.require_auth();
        exigir(&g, Estado::EnSalida)?;
        if vencido(&env, g.salida_en, g.terminos.plazos.reclamo) {
            return Err(Error::FueraDePlazo);
        }
        if rubros.is_empty() || rubros.len() > MAX_RUBROS {
            return Err(Error::RubrosInvalidos);
        }

        let mut total: i128 = 0;
        for r in rubros.iter() {
            if r.monto <= 0 {
                return Err(Error::MontoInvalido);
            }
            if r.prueba == cero(&env) {
                return Err(Error::PruebaFaltante);
            }
            total = total.checked_add(r.monto).ok_or(Error::ReclamoExcedeSaldo)?;
        }
        if total > g.saldo {
            return Err(Error::ReclamoExcedeSaldo);
        }

        let devuelto = g.saldo - total;
        if devuelto > 0 {
            pagar(&env, &g.terminos.token, &g.terminos.inquilino, devuelto);
            g.devuelto_inquilino += devuelto;
            g.saldo = total;
        }
        g.rubros = rubros;
        g.reclamado = total;
        g.reclamo_en = env.ledger().timestamp();
        g.estado = Estado::Reclamada;
        guardar(&env, id, &g);

        Reclamo {
            id,
            reclamado: total,
            devuelto_en_el_acto: devuelto,
        }
        .publish(&env);
        Ok(())
    }

    /// El inquilino acepta el reclamo: se le paga al dueño.
    pub fn aceptar_reclamo(env: Env, id: u64) -> Result<(), Error> {
        let mut g = cargar(&env, id)?;
        g.terminos.inquilino.require_auth();
        exigir(&g, Estado::Reclamada)?;
        let reclamado = g.reclamado;
        cerrar(&env, id, &mut g, reclamado, Motivo::ReclamoAceptado, None);
        Ok(())
    }

    /// El inquilino disputa el reclamo dentro de su plazo.
    pub fn disputar(env: Env, id: u64) -> Result<(), Error> {
        let mut g = cargar(&env, id)?;
        g.terminos.inquilino.require_auth();
        exigir(&g, Estado::Reclamada)?;
        if vencido(&env, g.reclamo_en, g.terminos.plazos.respuesta) {
            return Err(Error::FueraDePlazo);
        }
        g.disputa_en = env.ledger().timestamp();
        g.estado = Estado::EnDisputa;
        guardar(&env, id, &g);
        borrar_acuerdo(&env, id);
        Disputa { id }.publish(&env);
        Ok(())
    }

    /// Si el inquilino no respondió en su plazo, cualquiera ejecuta el
    /// reclamo.
    pub fn ejecutar_reclamo_firme(env: Env, id: u64) -> Result<(), Error> {
        let mut g = cargar(&env, id)?;
        exigir(&g, Estado::Reclamada)?;
        if !vencido(&env, g.reclamo_en, g.terminos.plazos.respuesta) {
            return Err(Error::TodaviaEnPlazo);
        }
        let reclamado = g.reclamado;
        cerrar(&env, id, &mut g, reclamado, Motivo::ReclamoFirme, None);
        Ok(())
    }

    /// Una parte propone un acuerdo: cuánto del saldo va al dueño. El resto
    /// vuelve al inquilino. Sirve para ejecutar un acta de conciliación.
    pub fn proponer_acuerdo(
        env: Env,
        id: u64,
        por: Address,
        al_dueno: i128,
        hash: BytesN<32>,
    ) -> Result<(), Error> {
        let mut g = cargar(&env, id)?;
        por.require_auth();
        exigir_parte(&g, &por)?;
        if !matches!(g.estado, Estado::Reclamada | Estado::EnDisputa) {
            return Err(Error::EstadoInvalido);
        }
        if al_dueno < 0 || al_dueno > g.saldo {
            return Err(Error::MontoInvalido);
        }
        no_vacio(&env, &hash)?;
        // Una propuesta de acuerdo durante el plazo de respuesta (de
        // cualquiera de las dos partes) abre la disputa. Así el inquilino no
        // pierde su plazo por negociar una oferta del dueño, y el dueño no
        // puede ofrecer algo y después ejecutar el reclamo completo.
        if g.estado == Estado::Reclamada {
            if vencido(&env, g.reclamo_en, g.terminos.plazos.respuesta) {
                return Err(Error::FueraDePlazo);
            }
            g.disputa_en = env.ledger().timestamp();
            g.estado = Estado::EnDisputa;
            guardar(&env, id, &g);
            Disputa { id }.publish(&env);
        }
        let key = DataKey::Acuerdo(id);
        env.storage().persistent().set(
            &key,
            &Acuerdo {
                propone: por.clone(),
                al_dueno,
                hash: hash.clone(),
            },
        );
        env.storage()
            .persistent()
            .extend_ttl(&key, TTL_UMBRAL, env.storage().max_ttl());
        AcuerdoPropuesto {
            id,
            propone: por,
            al_dueno,
            hash,
        }
        .publish(&env);
        Ok(())
    }

    /// La otra parte acepta el acuerdo con el mismo monto y el mismo
    /// documento, y se ejecuta. Si quien propuso los cambió, falla.
    pub fn aceptar_acuerdo(
        env: Env,
        id: u64,
        por: Address,
        al_dueno: i128,
        hash: BytesN<32>,
    ) -> Result<(), Error> {
        let mut g = cargar(&env, id)?;
        por.require_auth();
        exigir_parte(&g, &por)?;
        if !matches!(g.estado, Estado::Reclamada | Estado::EnDisputa) {
            return Err(Error::EstadoInvalido);
        }
        let acuerdo = Self::acuerdo(env.clone(), id)?;
        if acuerdo.propone == por {
            return Err(Error::MismaParte);
        }
        if acuerdo.al_dueno != al_dueno || acuerdo.hash != hash {
            return Err(Error::PropuestaDistinta);
        }
        cerrar(
            &env,
            id,
            &mut g,
            acuerdo.al_dueno,
            Motivo::Acuerdo,
            Some(acuerdo.hash),
        );
        Ok(())
    }

    /// El árbitro decide dentro de su plazo: entre 0 y lo reclamado.
    pub fn laudar(env: Env, id: u64, al_dueno: i128, hash_laudo: BytesN<32>) -> Result<(), Error> {
        let mut g = cargar(&env, id)?;
        g.terminos.arbitro.require_auth();
        exigir(&g, Estado::EnDisputa)?;
        if vencido(&env, g.disputa_en, g.terminos.plazos.arbitro) {
            return Err(Error::FueraDePlazo);
        }
        if al_dueno < 0 {
            return Err(Error::MontoInvalido);
        }
        if al_dueno > g.reclamado {
            return Err(Error::LaudoExcedeReclamo);
        }
        no_vacio(&env, &hash_laudo)?;
        cerrar(&env, id, &mut g, al_dueno, Motivo::Laudo, Some(hash_laudo));
        Ok(())
    }

    /// Si el árbitro no decidió en su plazo, cualquiera devuelve todo al
    /// inquilino.
    pub fn liquidar_sin_laudo(env: Env, id: u64) -> Result<(), Error> {
        let mut g = cargar(&env, id)?;
        exigir(&g, Estado::EnDisputa)?;
        if !vencido(&env, g.disputa_en, g.terminos.plazos.arbitro) {
            return Err(Error::TodaviaEnPlazo);
        }
        cerrar(&env, id, &mut g, 0, Motivo::ArbitroSinDecidir, None);
        Ok(())
    }

    /// La cuenta cobra los pagos que quedaron retenidos a su nombre porque
    /// no podía recibir el PEN (por ejemplo, sin línea de confianza). Los
    /// manda a `destino`, que puede ser ella misma u otra cuenta suya si la
    /// original ya no puede recibir. Devuelve el monto cobrado.
    pub fn retirar(env: Env, cuenta: Address, destino: Address) -> Result<i128, Error> {
        cuenta.require_auth();
        let key = DataKey::Retirable(cuenta.clone());
        let monto: i128 = env.storage().persistent().get(&key).unwrap_or(0);
        if monto <= 0 {
            return Err(Error::NadaQueRetirar);
        }
        // Primero se borra el saldo y después se transfiere.
        env.storage().persistent().remove(&key);
        let token: Address = env.storage().instance().get(&DataKey::Token).unwrap();
        token::TokenClient::new(&env, &token).transfer(
            &env.current_contract_address(),
            &destino,
            &monto,
        );
        Retirado { cuenta, destino, monto }.publish(&env);
        Ok(monto)
    }

    /// Lo que la cuenta tiene retenido para cobrar con `retirar`.
    pub fn retirable(env: Env, cuenta: Address) -> i128 {
        env.storage()
            .persistent()
            .get(&DataKey::Retirable(cuenta))
            .unwrap_or(0)
    }

    pub fn obtener(env: Env, id: u64) -> Result<Garantia, Error> {
        cargar(&env, id)
    }

    /// El acuerdo propuesto y todavía no aceptado, si hay uno.
    pub fn acuerdo(env: Env, id: u64) -> Result<Acuerdo, Error> {
        env.storage()
            .persistent()
            .get(&DataKey::Acuerdo(id))
            .ok_or(Error::SinAcuerdo)
    }

    /// La salida anticipada propuesta y todavía no confirmada, si hay una.
    pub fn salida_propuesta(env: Env, id: u64) -> Result<SalidaPropuesta, Error> {
        env.storage()
            .persistent()
            .get(&DataKey::SalidaPropuesta(id))
            .ok_or(Error::SinSalidaPropuesta)
    }

    /// La prórroga propuesta y todavía no aceptada, si hay una.
    pub fn prorroga(env: Env, id: u64) -> Result<Prorroga, Error> {
        env.storage()
            .persistent()
            .get(&DataKey::Prorroga(id))
            .ok_or(Error::SinProrroga)
    }

    /// Historial público de una cuenta: garantías cerradas como inquilino y
    /// como dueño, devueltas completas, reclamos y disputas. Solo cuenta las
    /// que duraron al menos `min_duracion`.
    pub fn historial(env: Env, cuenta: Address) -> Historial {
        env.storage()
            .persistent()
            .get(&DataKey::Historial(cuenta))
            .unwrap_or_default()
    }

    /// Cualquiera puede renovar el alquiler de almacenamiento de una garantía
    /// abierta (y de sus propuestas), para que no se archive en un contrato
    /// de años.
    pub fn extender(env: Env, id: u64) -> Result<(), Error> {
        // Solo se carga para confirmar que existe; no se reescribe.
        cargar(&env, id)?;
        env.storage().persistent().extend_ttl(
            &DataKey::Garantia(id),
            TTL_UMBRAL,
            env.storage().max_ttl(),
        );
        for key in [
            DataKey::Acuerdo(id),
            DataKey::SalidaPropuesta(id),
            DataKey::Prorroga(id),
        ] {
            if env.storage().persistent().has(&key) {
                env.storage()
                    .persistent()
                    .extend_ttl(&key, TTL_UMBRAL, env.storage().max_ttl());
            }
        }
        env.storage()
            .instance()
            .extend_ttl(TTL_UMBRAL, env.storage().max_ttl());
        Ok(())
    }

    /// Cualquiera puede renovar el almacenamiento del historial de una
    /// cuenta y de sus pagos retenidos, para que no se archiven.
    pub fn extender_historial(env: Env, cuenta: Address) {
        for key in [
            DataKey::Historial(cuenta.clone()),
            DataKey::Retirable(cuenta),
        ] {
            if env.storage().persistent().has(&key) {
                env.storage()
                    .persistent()
                    .extend_ttl(&key, TTL_UMBRAL, env.storage().max_ttl());
            }
        }
    }

    /// Cantidad de garantías creadas (los ids van de 1 a este número).
    pub fn total(env: Env) -> u64 {
        env.storage()
            .instance()
            .get(&DataKey::Contador)
            .unwrap_or(0)
    }
}

fn validar_terminos(env: &Env, dueno: &Address, t: &Terminos) -> Result<(), Error> {
    let token: Address = env.storage().instance().get(&DataKey::Token).unwrap();
    if t.token != token {
        return Err(Error::TokenNoPermitido);
    }
    if t.renta <= 0 || t.monto < MIN_MONTO {
        return Err(Error::MontoInvalido);
    }
    let tope = t
        .renta
        .checked_mul(MAX_RENTAS)
        .ok_or(Error::MontoInvalido)?;
    if t.monto > tope {
        return Err(Error::SuperaTresRentas);
    }
    if *dueno == t.inquilino || *dueno == t.arbitro || t.inquilino == t.arbitro {
        return Err(Error::PartesRepetidas);
    }
    no_vacio(env, &t.hash_contrato)?;
    no_vacio(env, &t.acta_entrada)?;
    let min_plazo: u64 = env.storage().instance().get(&DataKey::MinPlazo).unwrap();
    for p in [t.plazos.reclamo, t.plazos.respuesta, t.plazos.arbitro] {
        if p < min_plazo || p > MAX_PLAZO {
            return Err(Error::PlazoInvalido);
        }
    }
    let ahora = env.ledger().timestamp();
    if t.fin_contrato <= ahora || t.fin_contrato > ahora.saturating_add(MAX_DURACION) {
        return Err(Error::FinInvalido);
    }
    Ok(())
}

/// La salida queda hecha: empieza la ventana de reclamo.
fn salir(
    env: &Env,
    id: u64,
    g: &mut Garantia,
    por: Address,
    acta: BytesN<32>,
    confirma: Option<Address>,
) {
    g.acta_salida = Some(acta.clone());
    g.salida_en = env.ledger().timestamp();
    g.estado = Estado::EnSalida;
    guardar(env, id, g);
    env.storage().persistent().remove(&DataKey::SalidaPropuesta(id));
    env.storage().persistent().remove(&DataKey::Prorroga(id));
    Salida {
        id,
        acta,
        por,
        confirma,
    }
    .publish(env);
}

/// Suma una garantía cerrada al historial de las dos cuentas, si duró al
/// menos `min_duracion` desde el depósito.
///
/// Sin este mínimo, dos cuentas propias fabricaban cierres "devueltos
/// completos" en segundos y gratis: la plata vuelve entera. Con él, junto
/// con el monto mínimo (`MIN_MONTO`) y las partes distintas
/// (`PartesRepetidas`), cada cierre cuesta S/ 100 inmovilizados ese tiempo.
/// No lo impide: con plata y tiempo reales todavía se puede construir.
fn anotar_historial(env: &Env, g: &Garantia) {
    let min_duracion: u64 = env.storage().instance().get(&DataKey::MinDuracion).unwrap();
    if env.ledger().timestamp().saturating_sub(g.deposito_en) < min_duracion {
        return;
    }
    let disputa = g.disputa_en > 0;

    let key = DataKey::Historial(g.terminos.inquilino.clone());
    let mut h: Historial = env.storage().persistent().get(&key).unwrap_or_default();
    h.como_inquilino += 1;
    if g.pagado_dueno == 0 {
        h.devueltas_completas += 1;
    }
    if disputa {
        h.disputas += 1;
    }
    env.storage().persistent().set(&key, &h);
    env.storage()
        .persistent()
        .extend_ttl(&key, TTL_UMBRAL, env.storage().max_ttl());

    let key = DataKey::Historial(g.dueno.clone());
    let mut h: Historial = env.storage().persistent().get(&key).unwrap_or_default();
    h.como_dueno += 1;
    if g.reclamado > 0 {
        h.con_reclamo += 1;
    }
    if disputa {
        h.disputas += 1;
    }
    env.storage().persistent().set(&key, &h);
    env.storage()
        .persistent()
        .extend_ttl(&key, TTL_UMBRAL, env.storage().max_ttl());
}

fn cero(env: &Env) -> BytesN<32> {
    BytesN::from_array(env, &[0; 32])
}

fn no_vacio(env: &Env, hash: &BytesN<32>) -> Result<(), Error> {
    if *hash == cero(env) {
        return Err(Error::HashVacio);
    }
    Ok(())
}

/// Cuánto vive una propuesta de salida o de prórroga sin ser aceptada.
fn vigencia(g: &Garantia) -> u64 {
    g.terminos.plazos.respuesta.max(MIN_VIGENCIA)
}

fn vencido(env: &Env, desde: u64, plazo: u64) -> bool {
    env.ledger().timestamp() > desde.saturating_add(plazo)
}

fn exigir(g: &Garantia, estado: Estado) -> Result<(), Error> {
    if g.estado != estado {
        return Err(Error::EstadoInvalido);
    }
    Ok(())
}

fn exigir_parte(g: &Garantia, quien: &Address) -> Result<(), Error> {
    if *quien != g.dueno && *quien != g.terminos.inquilino {
        return Err(Error::NoEsParte);
    }
    Ok(())
}

fn cargar(env: &Env, id: u64) -> Result<Garantia, Error> {
    env.storage()
        .persistent()
        .get(&DataKey::Garantia(id))
        .ok_or(Error::NoExiste)
}

fn guardar(env: &Env, id: u64, g: &Garantia) {
    let key = DataKey::Garantia(id);
    env.storage().persistent().set(&key, g);
    env.storage()
        .persistent()
        .extend_ttl(&key, TTL_UMBRAL, env.storage().max_ttl());
}

fn borrar_acuerdo(env: &Env, id: u64) {
    env.storage().persistent().remove(&DataKey::Acuerdo(id));
}

/// Transfiere `monto` a la cuenta. Si la transferencia falla (por ejemplo,
/// porque la cuenta borró o limitó su línea de confianza del PEN), el monto
/// queda retenido a su nombre para `retirar`. Así ninguna parte puede trabar
/// el cierre negándose a recibir.
fn pagar(env: &Env, token: &Address, a: &Address, monto: i128) {
    if monto <= 0 {
        return;
    }
    let pagado = matches!(
        token::TokenClient::new(env, token).try_transfer(
            &env.current_contract_address(),
            a,
            &monto,
        ),
        Ok(Ok(()))
    );
    if !pagado {
        let key = DataKey::Retirable(a.clone());
        let previo: i128 = env.storage().persistent().get(&key).unwrap_or(0);
        env.storage().persistent().set(&key, &(previo + monto));
        env.storage()
            .persistent()
            .extend_ttl(&key, TTL_UMBRAL, env.storage().max_ttl());
        PagoRetenido {
            cuenta: a.clone(),
            monto,
        }
        .publish(env);
    }
}

/// Paga `al_dueno` al dueño y el resto del saldo al inquilino, y cierra.
/// `hash` es la huella del laudo o del acuerdo, si el cierre fue por uno.
fn cerrar(
    env: &Env,
    id: u64,
    g: &mut Garantia,
    al_dueno: i128,
    motivo: Motivo,
    hash: Option<BytesN<32>>,
) {
    let al_inquilino = g.saldo - al_dueno;
    // Primero se actualiza el estado y después se transfiere.
    g.saldo = 0;
    g.pagado_dueno += al_dueno;
    g.devuelto_inquilino += al_inquilino;
    g.estado = Estado::Cerrada;
    g.hash_cierre = hash.clone();
    guardar(env, id, g);
    borrar_acuerdo(env, id);
    anotar_historial(env, g);

    pagar(env, &g.terminos.token, &g.dueno, al_dueno);
    pagar(env, &g.terminos.token, &g.terminos.inquilino, al_inquilino);

    Cerrada {
        id,
        motivo,
        al_dueno,
        al_inquilino,
        hash,
    }
    .publish(env);
}
