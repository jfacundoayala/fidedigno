//! Garantía de alquiler en soles.
//!
//! Un solo contrato guarda muchas garantías. Ninguna cuenta puede mover la
//! plata por fuera de estas reglas: no hay admin ni upgrade.
//!
//! - El dueño crea la garantía y firma el acta de entrada (su hash). El
//!   monto no puede superar 3 rentas.
//! - El inquilino confirma la misma acta y deposita.
//! - Al devolver el inmueble, cualquiera de los dos registra el acta de
//!   salida y empieza la ventana de reclamo.
//! - Si el dueño da conformidad, o si nadie reclama en la ventana, todo
//!   vuelve al inquilino.
//! - El dueño solo puede reclamar por renta impaga, servicios o daños, con
//!   una prueba por rubro. Lo no reclamado vuelve al inquilino en el acto.
//! - El inquilino acepta o disputa. Si calla, el reclamo queda firme.
//! - Una disputa se cierra por acuerdo de las dos partes o por el laudo del
//!   árbitro (entre 0 y lo reclamado). Si el árbitro no decide en su plazo,
//!   todo vuelve al inquilino.

#![no_std]

use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, contracttype, token, Address, BytesN,
    Env, Vec,
};

mod test;

/// Tope de rubros por reclamo.
pub const MAX_RUBROS: u32 = 10;
/// Tope de cualquier plazo: un año.
pub const MAX_PLAZO: u64 = 365 * 24 * 60 * 60;
/// Tope de la garantía, en rentas.
pub const MAX_RENTAS: i128 = 3;

const DIA_EN_LEDGERS: u32 = 17_280;
const TTL_UMBRAL: u32 = 30 * DIA_EN_LEDGERS;

#[contracttype]
#[derive(Clone)]
enum DataKey {
    Contador,
    Garantia(u64),
    Acuerdo(u64),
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
    /// Fin del contrato de alquiler (segundos Unix). Es informativo.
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

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Garantia {
    pub dueno: Address,
    pub terminos: Terminos,
    pub estado: Estado,
    /// Lo que el contrato guarda hoy para esta garantía.
    pub saldo: i128,
    pub acta_salida: Option<BytesN<32>>,
    pub salida_en: u64,
    pub rubros: Vec<Rubro>,
    pub reclamado: i128,
    pub reclamo_en: u64,
    pub disputa_en: u64,
    pub pagado_dueno: i128,
    pub devuelto_inquilino: i128,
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
}

#[contractevent]
pub struct Creada {
    #[topic]
    pub id: u64,
    pub dueno: Address,
    pub inquilino: Address,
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
    /// El dueño crea la garantía y firma el acta de entrada. Devuelve el id.
    pub fn crear(env: Env, dueno: Address, terminos: Terminos) -> Result<u64, Error> {
        dueno.require_auth();
        validar_terminos(&dueno, &terminos)?;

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
            acta_salida: None,
            salida_en: 0,
            rubros: Vec::new(&env),
            reclamado: 0,
            reclamo_en: 0,
            disputa_en: 0,
            pagado_dueno: 0,
            devuelto_inquilino: 0,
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
        Ok(())
    }

    /// El inquilino confirma el acta de entrada y deposita el monto.
    pub fn depositar(env: Env, id: u64, acta_entrada: BytesN<32>) -> Result<(), Error> {
        let mut g = cargar(&env, id)?;
        g.terminos.inquilino.require_auth();
        exigir(&g, Estado::Creada)?;
        if acta_entrada != g.terminos.acta_entrada {
            return Err(Error::ActaDistinta);
        }

        token::Client::new(&env, &g.terminos.token).transfer(
            &g.terminos.inquilino,
            &env.current_contract_address(),
            &g.terminos.monto,
        );
        g.saldo = g.terminos.monto;
        g.estado = Estado::Activa;
        guardar(&env, id, &g);

        Depositada {
            id,
            monto: g.terminos.monto,
        }
        .publish(&env);
        Ok(())
    }

    /// El dueño o el inquilino registran el acta de salida. Empieza la
    /// ventana de reclamo.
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

        g.acta_salida = Some(acta_salida.clone());
        g.salida_en = env.ledger().timestamp();
        g.estado = Estado::EnSalida;
        guardar(&env, id, &g);

        Salida {
            id,
            acta: acta_salida,
            por,
        }
        .publish(&env);
        Ok(())
    }

    /// El dueño da conformidad sin observaciones: todo vuelve al inquilino ya.
    pub fn dar_conformidad(env: Env, id: u64) -> Result<(), Error> {
        let mut g = cargar(&env, id)?;
        g.dueno.require_auth();
        exigir(&g, Estado::EnSalida)?;
        cerrar(&env, id, &mut g, 0, Motivo::Conformidad);
        Ok(())
    }

    /// Pasada la ventana sin reclamo, cualquiera devuelve todo al inquilino.
    pub fn devolver_sin_reclamo(env: Env, id: u64) -> Result<(), Error> {
        let mut g = cargar(&env, id)?;
        exigir(&g, Estado::EnSalida)?;
        if !vencido(&env, g.salida_en, g.terminos.plazos.reclamo) {
            return Err(Error::TodaviaEnPlazo);
        }
        cerrar(&env, id, &mut g, 0, Motivo::SinReclamo);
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
            pagar(&env, &g, &g.terminos.inquilino.clone(), devuelto);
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
        cerrar(&env, id, &mut g, reclamado, Motivo::ReclamoAceptado);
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
        cerrar(&env, id, &mut g, reclamado, Motivo::ReclamoFirme);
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
        let g = cargar(&env, id)?;
        por.require_auth();
        exigir_parte(&g, &por)?;
        if !matches!(g.estado, Estado::Reclamada | Estado::EnDisputa) {
            return Err(Error::EstadoInvalido);
        }
        if al_dueno < 0 || al_dueno > g.saldo {
            return Err(Error::MontoInvalido);
        }
        no_vacio(&env, &hash)?;
        let key = DataKey::Acuerdo(id);
        env.storage().persistent().set(
            &key,
            &Acuerdo {
                propone: por.clone(),
                al_dueno,
                hash,
            },
        );
        env.storage()
            .persistent()
            .extend_ttl(&key, TTL_UMBRAL, env.storage().max_ttl());
        AcuerdoPropuesto {
            id,
            propone: por,
            al_dueno,
        }
        .publish(&env);
        Ok(())
    }

    /// La otra parte acepta el acuerdo propuesto y se ejecuta.
    pub fn aceptar_acuerdo(env: Env, id: u64, por: Address) -> Result<(), Error> {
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
        cerrar(&env, id, &mut g, acuerdo.al_dueno, Motivo::Acuerdo);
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
        cerrar(&env, id, &mut g, al_dueno, Motivo::Laudo);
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
        cerrar(&env, id, &mut g, 0, Motivo::ArbitroSinDecidir);
        Ok(())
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

    /// Cantidad de garantías creadas (los ids van de 1 a este número).
    pub fn total(env: Env) -> u64 {
        env.storage()
            .instance()
            .get(&DataKey::Contador)
            .unwrap_or(0)
    }
}

fn validar_terminos(dueno: &Address, t: &Terminos) -> Result<(), Error> {
    if t.renta <= 0 || t.monto <= 0 {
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
    for p in [t.plazos.reclamo, t.plazos.respuesta, t.plazos.arbitro] {
        if p == 0 || p > MAX_PLAZO {
            return Err(Error::PlazoInvalido);
        }
    }
    Ok(())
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

fn pagar(env: &Env, g: &Garantia, a: &Address, monto: i128) {
    if monto > 0 {
        token::Client::new(env, &g.terminos.token).transfer(
            &env.current_contract_address(),
            a,
            &monto,
        );
    }
}

/// Paga `al_dueno` al dueño y el resto del saldo al inquilino, y cierra.
fn cerrar(env: &Env, id: u64, g: &mut Garantia, al_dueno: i128, motivo: Motivo) {
    let al_inquilino = g.saldo - al_dueno;
    // Primero se actualiza el estado y después se transfiere.
    g.saldo = 0;
    g.pagado_dueno += al_dueno;
    g.devuelto_inquilino += al_inquilino;
    g.estado = Estado::Cerrada;
    guardar(env, id, g);
    borrar_acuerdo(env, id);

    let dueno = g.dueno.clone();
    let inquilino = g.terminos.inquilino.clone();
    pagar(env, g, &dueno, al_dueno);
    pagar(env, g, &inquilino, al_inquilino);

    Cerrada {
        id,
        motivo,
        al_dueno,
        al_inquilino,
    }
    .publish(env);
}
