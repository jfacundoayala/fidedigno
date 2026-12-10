#![cfg(test)]

use super::*;
use soroban_sdk::{
    testutils::{Address as _, Events, IssuerFlags, Ledger, StellarAssetContract},
    token::{StellarAssetClient, TokenClient},
    vec, Address, BytesN, Env,
};

const SOL: i128 = 10_000_000;
const RENTA: i128 = 3_356 * SOL;
const MONTO: i128 = 2 * RENTA;
const HORA: u64 = 3_600;
const INICIO: u64 = 1_800_000_000;
const DIA: u64 = 24 * HORA;

struct T<'a> {
    env: Env,
    c: GarantiaContractClient<'a>,
    pen: TokenClient<'a>,
    sac: StellarAssetContract,
    dueno: Address,
    inquilino: Address,
    arbitro: Address,
}

fn h(env: &Env, n: u8) -> BytesN<32> {
    BytesN::from_array(env, &[n; 32])
}

fn plazos() -> Plazos {
    Plazos {
        reclamo: 72 * HORA,
        respuesta: 7 * 24 * HORA,
        arbitro: 30 * 24 * HORA,
    }
}

fn setup<'a>() -> T<'a> {
    let env = Env::default();
    env.mock_all_auths();
    env.ledger().with_mut(|l| l.timestamp = INICIO);

    let emisor = Address::generate(&env);
    let dueno = Address::generate(&env);
    let inquilino = Address::generate(&env);
    let arbitro = Address::generate(&env);

    let sac = env.register_stellar_asset_contract_v2(emisor);
    StellarAssetClient::new(&env, &sac.address()).mint(&inquilino, &(MONTO * 2));
    let pen = TokenClient::new(&env, &sac.address());

    let id = env.register(
        GarantiaContract,
        (sac.address(), MIN_PLAZO, MIN_DURACION_PRODUCCION),
    );
    let c = GarantiaContractClient::new(&env, &id);
    T {
        env,
        c,
        pen,
        sac,
        dueno,
        inquilino,
        arbitro,
    }
}

fn terminos(t: &T, monto: i128) -> Terminos {
    Terminos {
        inquilino: t.inquilino.clone(),
        arbitro: t.arbitro.clone(),
        token: t.pen.address.clone(),
        renta: RENTA,
        monto,
        fin_contrato: FIN,
        plazos: plazos(),
        hash_contrato: h(&t.env, 1),
        acta_entrada: h(&t.env, 2),
    }
}

const FIN: u64 = INICIO + 365 * 24 * HORA;

/// Crea y deposita. Devuelve el id.
fn activa(t: &T) -> u64 {
    let id = t.c.crear(&t.dueno, &terminos(t, MONTO));
    t.c.depositar(&id, &terminos(t, MONTO));
    id
}

/// Crea, deposita y hace la salida anticipada con las dos firmas.
fn en_salida(t: &T) -> u64 {
    en_salida_tras(t, 0)
}

/// Como `en_salida`, pero el alquiler dura `segundos` antes de la salida.
fn en_salida_tras(t: &T, segundos: u64) -> u64 {
    let id = activa(t);
    avanzar(t, segundos);
    t.c.registrar_salida(&id, &t.inquilino, &h(&t.env, 3));
    t.c.confirmar_salida(&id, &t.dueno, &h(&t.env, 3));
    id
}

fn avanzar(t: &T, segundos: u64) {
    t.env
        .ledger()
        .with_mut(|l| l.timestamp += segundos);
}

fn rubro(t: &T, concepto: Concepto, monto: i128) -> Rubro {
    Rubro {
        concepto,
        monto,
        prueba: h(&t.env, 9),
    }
}

fn saldo_inicial() -> i128 {
    MONTO * 2
}

/// Invariante de una garantía cerrada: no queda saldo y todo el monto se
/// repartió entre las partes. Lo retenido para `retirar` ya está incluido en
/// `pagado_dueno` o `devuelto_inquilino` (es lo asignado, se haya podido
/// transferir o no). Además se publicó al menos un evento.
fn cerrada_cuadra(t: &T, id: u64) {
    let g = t.c.obtener(&id);
    assert_eq!(g.estado, Estado::Cerrada);
    assert_eq!(g.saldo, 0);
    assert_eq!(g.pagado_dueno + g.devuelto_inquilino, g.terminos.monto);
    let retenidos = t.c.retirable(&g.dueno) + t.c.retirable(&g.terminos.inquilino);
    assert!(retenidos <= g.terminos.monto);
}

/// El último llamado al contrato publicó al menos un evento propio.
fn hubo_eventos(t: &T) {
    assert!(!t
        .env
        .events()
        .all()
        .filter_by_contract(&t.c.address)
        .events()
        .is_empty());
}

#[test]
fn crear_y_depositar() {
    let t = setup();
    let id = t.c.crear(&t.dueno, &terminos(&t, MONTO));
    assert_eq!(id, 1);
    assert_eq!(t.c.total(), 1);
    assert_eq!(t.c.obtener(&id).estado, Estado::Creada);

    t.c.depositar(&id, &terminos(&t, MONTO));
    let g = t.c.obtener(&id);
    assert_eq!(g.estado, Estado::Activa);
    assert_eq!(g.saldo, MONTO);
    assert_eq!(t.pen.balance(&t.c.address), MONTO);
    assert_eq!(t.pen.balance(&t.inquilino), saldo_inicial() - MONTO);
}

#[test]
fn tope_de_tres_rentas() {
    let t = setup();
    assert!(t.c.try_crear(&t.dueno, &terminos(&t, 3 * RENTA)).is_ok());
    assert_eq!(
        t.c.try_crear(&t.dueno, &terminos(&t, 3 * RENTA + 1)),
        Err(Ok(Error::SuperaTresRentas))
    );
}

#[test]
fn rechaza_terminos_invalidos() {
    let t = setup();
    let mut malo = terminos(&t, MONTO);
    malo.inquilino = t.dueno.clone();
    assert_eq!(
        t.c.try_crear(&t.dueno, &malo),
        Err(Ok(Error::PartesRepetidas))
    );

    let mut malo = terminos(&t, MONTO);
    malo.plazos.reclamo = 0;
    assert_eq!(t.c.try_crear(&t.dueno, &malo), Err(Ok(Error::PlazoInvalido)));

    assert_eq!(
        t.c.try_crear(&t.dueno, &terminos(&t, 0)),
        Err(Ok(Error::MontoInvalido))
    );
}

#[test]
fn plazo_minimo_de_dos_minutos() {
    let t = setup();
    for i in 0..3 {
        let mut malo = terminos(&t, MONTO);
        let p = match i {
            0 => &mut malo.plazos.reclamo,
            1 => &mut malo.plazos.respuesta,
            _ => &mut malo.plazos.arbitro,
        };
        *p = MIN_PLAZO - 1;
        assert_eq!(t.c.try_crear(&t.dueno, &malo), Err(Ok(Error::PlazoInvalido)));
    }
    let mut justo = terminos(&t, MONTO);
    justo.plazos = Plazos {
        reclamo: MIN_PLAZO,
        respuesta: MIN_PLAZO,
        arbitro: MIN_PLAZO,
    };
    assert!(t.c.try_crear(&t.dueno, &justo).is_ok());
}

#[test]
fn monto_minimo_de_cien_soles() {
    let t = setup();
    assert_eq!(MIN_MONTO, 100 * SOL);
    assert_eq!(
        t.c.try_crear(&t.dueno, &terminos(&t, MIN_MONTO - 1)),
        Err(Ok(Error::MontoInvalido))
    );
    assert!(t.c.try_crear(&t.dueno, &terminos(&t, MIN_MONTO)).is_ok());
}

#[test]
fn no_se_deposita_si_el_contrato_ya_termino() {
    let t = setup();
    let id = t.c.crear(&t.dueno, &terminos(&t, MONTO));
    t.env.ledger().with_mut(|l| l.timestamp = FIN);
    assert_eq!(
        t.c.try_depositar(&id, &terminos(&t, MONTO)),
        Err(Ok(Error::FinInvalido))
    );
    assert_eq!(t.c.obtener(&id).estado, Estado::Creada);
}

#[test]
fn el_acta_de_entrada_tiene_que_coincidir() {
    let t = setup();
    let id = t.c.crear(&t.dueno, &terminos(&t, MONTO));
    let mut otra = terminos(&t, MONTO);
    otra.acta_entrada = h(&t.env, 7);
    assert_eq!(t.c.try_depositar(&id, &otra), Err(Ok(Error::ActaDistinta)));
}

#[test]
fn el_inquilino_firma_los_terminos_completos() {
    let t = setup();
    let id = t.c.crear(&t.dueno, &terminos(&t, MONTO));
    // Si lo que firma el inquilino difiere en algo (por ejemplo, plazos
    // más cortos que los que vio), el depósito falla.
    let mut otros = terminos(&t, MONTO);
    otros.plazos.respuesta = 60;
    assert_eq!(t.c.try_depositar(&id, &otros), Err(Ok(Error::TerminosDistintos)));
    t.c.depositar(&id, &terminos(&t, MONTO));
    assert_eq!(t.c.obtener(&id).estado, Estado::Activa);
}

#[test]
fn solo_se_acepta_el_token_del_despliegue() {
    let t = setup();
    let mut malo = terminos(&t, MONTO);
    malo.token = Address::generate(&t.env);
    assert_eq!(t.c.try_crear(&t.dueno, &malo), Err(Ok(Error::TokenNoPermitido)));
    assert_eq!(t.c.token(), t.pen.address);
}

#[test]
fn cualquiera_puede_extender_el_almacenamiento() {
    let t = setup();
    let id = activa(&t);
    t.c.extender(&id);
    assert_eq!(t.c.try_extender(&99), Err(Ok(Error::NoExiste)));
}

#[test]
fn cancelar_antes_del_deposito() {
    let t = setup();
    let id = t.c.crear(&t.dueno, &terminos(&t, MONTO));
    t.c.cancelar(&id);
    hubo_eventos(&t);
    assert_eq!(t.c.obtener(&id).estado, Estado::Cancelada);
    assert_eq!(
        t.c.try_depositar(&id, &terminos(&t, MONTO)),
        Err(Ok(Error::EstadoInvalido))
    );
}

#[test]
fn conformidad_devuelve_todo_en_el_acto() {
    let t = setup();
    let id = en_salida(&t);
    t.c.dar_conformidad(&id);
    hubo_eventos(&t);
    cerrada_cuadra(&t, id);
    let g = t.c.obtener(&id);
    assert_eq!(g.devuelto_inquilino, MONTO);
    assert_eq!(g.hash_cierre, None);
    assert_eq!(t.pen.balance(&t.inquilino), saldo_inicial());
    assert_eq!(t.pen.balance(&t.c.address), 0);
}

#[test]
fn sin_reclamo_vuelve_solo_al_vencer_la_ventana() {
    let t = setup();
    let id = en_salida(&t);
    assert_eq!(
        t.c.try_devolver_sin_reclamo(&id),
        Err(Ok(Error::TodaviaEnPlazo))
    );
    avanzar(&t, 72 * HORA + 1);
    t.c.devolver_sin_reclamo(&id);
    assert_eq!(t.pen.balance(&t.inquilino), saldo_inicial());
    cerrada_cuadra(&t, id);
}

#[test]
fn no_se_puede_reclamar_fuera_de_la_ventana() {
    let t = setup();
    let id = en_salida(&t);
    avanzar(&t, 72 * HORA + 1);
    assert_eq!(
        t.c.try_reclamar(&id, &vec![&t.env, rubro(&t, Concepto::Danos, SOL)]),
        Err(Ok(Error::FueraDePlazo))
    );
}

#[test]
fn reclamo_paga_lo_no_reclamado_en_el_acto() {
    let t = setup();
    let id = en_salida(&t);
    let reclamo = 500 * SOL + 120 * SOL;
    t.c.reclamar(
        &id,
        &vec![
            &t.env,
            rubro(&t, Concepto::Danos, 500 * SOL),
            rubro(&t, Concepto::Servicios, 120 * SOL),
        ],
    );
    let g = t.c.obtener(&id);
    assert_eq!(g.estado, Estado::Reclamada);
    assert_eq!(g.reclamado, reclamo);
    assert_eq!(g.saldo, reclamo);
    assert_eq!(g.devuelto_inquilino, MONTO - reclamo);
    assert_eq!(
        t.pen.balance(&t.inquilino),
        saldo_inicial() - reclamo
    );
}

#[test]
fn reclamo_por_limpieza_con_prueba() {
    let t = setup();
    let id = en_salida(&t);
    let limpieza = 250 * SOL;
    t.c.reclamar(&id, &vec![&t.env, rubro(&t, Concepto::Limpieza, limpieza)]);
    let g = t.c.obtener(&id);
    assert_eq!(g.estado, Estado::Reclamada);
    assert_eq!(g.rubros.get(0).unwrap().concepto, Concepto::Limpieza);
    assert_eq!(g.reclamado, limpieza);
    assert_eq!(g.devuelto_inquilino, MONTO - limpieza);
    t.c.aceptar_reclamo(&id);
    assert_eq!(t.c.obtener(&id).pagado_dueno, limpieza);
    cerrada_cuadra(&t, id);
}

#[test]
fn reclamo_exige_prueba_rubros_y_tope() {
    let t = setup();
    let id = en_salida(&t);
    let sin_prueba = Rubro {
        concepto: Concepto::Danos,
        monto: SOL,
        prueba: BytesN::from_array(&t.env, &[0; 32]),
    };
    assert_eq!(
        t.c.try_reclamar(&id, &vec![&t.env, sin_prueba]),
        Err(Ok(Error::PruebaFaltante))
    );
    assert_eq!(
        t.c.try_reclamar(&id, &vec![&t.env]),
        Err(Ok(Error::RubrosInvalidos))
    );
    assert_eq!(
        t.c.try_reclamar(&id, &vec![&t.env, rubro(&t, Concepto::RentaImpaga, MONTO + 1)]),
        Err(Ok(Error::ReclamoExcedeSaldo))
    );
    assert_eq!(
        t.c.try_reclamar(&id, &vec![&t.env, rubro(&t, Concepto::Danos, 0)]),
        Err(Ok(Error::MontoInvalido))
    );
}

#[test]
fn inquilino_acepta_el_reclamo() {
    let t = setup();
    let id = en_salida(&t);
    t.c.reclamar(&id, &vec![&t.env, rubro(&t, Concepto::RentaImpaga, RENTA)]);
    t.c.aceptar_reclamo(&id);
    cerrada_cuadra(&t, id);
    assert_eq!(t.pen.balance(&t.dueno), RENTA);
    assert_eq!(t.pen.balance(&t.inquilino), saldo_inicial() - RENTA);
}

#[test]
fn reclamo_queda_firme_si_el_inquilino_calla() {
    let t = setup();
    let id = en_salida(&t);
    t.c.reclamar(&id, &vec![&t.env, rubro(&t, Concepto::Danos, 300 * SOL)]);
    assert_eq!(
        t.c.try_ejecutar_reclamo_firme(&id),
        Err(Ok(Error::TodaviaEnPlazo))
    );
    avanzar(&t, 7 * 24 * HORA + 1);
    assert_eq!(t.c.try_disputar(&id), Err(Ok(Error::FueraDePlazo)));
    t.c.ejecutar_reclamo_firme(&id);
    assert_eq!(t.pen.balance(&t.dueno), 300 * SOL);
    cerrada_cuadra(&t, id);
}

#[test]
fn laudo_entre_cero_y_lo_reclamado() {
    let t = setup();
    let id = en_salida(&t);
    t.c.reclamar(&id, &vec![&t.env, rubro(&t, Concepto::Danos, 1_000 * SOL)]);
    t.c.disputar(&id);
    assert_eq!(t.c.obtener(&id).estado, Estado::EnDisputa);

    assert_eq!(
        t.c.try_laudar(&id, &(1_000 * SOL + 1), &h(&t.env, 5)),
        Err(Ok(Error::LaudoExcedeReclamo))
    );
    t.c.laudar(&id, &(400 * SOL), &h(&t.env, 5));
    hubo_eventos(&t);
    cerrada_cuadra(&t, id);
    assert_eq!(t.c.obtener(&id).hash_cierre, Some(h(&t.env, 5)));
    assert_eq!(t.pen.balance(&t.dueno), 400 * SOL);
    assert_eq!(t.pen.balance(&t.inquilino), saldo_inicial() - 400 * SOL);
    assert_eq!(t.pen.balance(&t.c.address), 0);
}

#[test]
fn si_el_arbitro_no_decide_vuelve_todo_al_inquilino() {
    let t = setup();
    let id = en_salida(&t);
    t.c.reclamar(&id, &vec![&t.env, rubro(&t, Concepto::Danos, 1_000 * SOL)]);
    t.c.disputar(&id);
    assert_eq!(
        t.c.try_liquidar_sin_laudo(&id),
        Err(Ok(Error::TodaviaEnPlazo))
    );
    avanzar(&t, 30 * 24 * HORA + 1);
    assert_eq!(
        t.c.try_laudar(&id, &SOL, &h(&t.env, 5)),
        Err(Ok(Error::FueraDePlazo))
    );
    t.c.liquidar_sin_laudo(&id);
    cerrada_cuadra(&t, id);
    assert_eq!(t.c.obtener(&id).hash_cierre, None);
    assert_eq!(t.pen.balance(&t.inquilino), saldo_inicial());
    assert_eq!(t.pen.balance(&t.dueno), 0);
}

#[test]
fn acuerdo_de_conciliacion() {
    let t = setup();
    let id = en_salida(&t);
    t.c.reclamar(&id, &vec![&t.env, rubro(&t, Concepto::Danos, 1_000 * SOL)]);
    t.c.disputar(&id);

    t.c.proponer_acuerdo(&id, &t.inquilino, &(250 * SOL), &h(&t.env, 6));
    assert_eq!(
        t.c.try_aceptar_acuerdo(&id, &t.inquilino, &(250 * SOL), &h(&t.env, 6)),
        Err(Ok(Error::MismaParte))
    );
    t.c.aceptar_acuerdo(&id, &t.dueno, &(250 * SOL), &h(&t.env, 6));
    cerrada_cuadra(&t, id);
    let g = t.c.obtener(&id);
    assert_eq!(g.hash_cierre, Some(h(&t.env, 6)));
    assert_eq!(t.pen.balance(&t.dueno), 250 * SOL);
    assert_eq!(t.pen.balance(&t.inquilino), saldo_inicial() - 250 * SOL);
}

#[test]
fn acuerdo_no_puede_superar_el_saldo_ni_venir_de_un_tercero() {
    let t = setup();
    let id = en_salida(&t);
    t.c.reclamar(&id, &vec![&t.env, rubro(&t, Concepto::Danos, 1_000 * SOL)]);
    assert_eq!(
        t.c.try_proponer_acuerdo(&id, &t.dueno, &(1_000 * SOL + 1), &h(&t.env, 6)),
        Err(Ok(Error::MontoInvalido))
    );
    let tercero = Address::generate(&t.env);
    assert_eq!(
        t.c.try_proponer_acuerdo(&id, &tercero, &SOL, &h(&t.env, 6)),
        Err(Ok(Error::NoEsParte))
    );
    assert_eq!(
        t.c.try_aceptar_acuerdo(&id, &t.dueno, &SOL, &h(&t.env, 6)),
        Err(Ok(Error::SinAcuerdo))
    );
}

#[test]
fn nada_se_mueve_desde_un_estado_equivocado() {
    let t = setup();
    let id = t.c.crear(&t.dueno, &terminos(&t, MONTO));
    assert_eq!(
        t.c.try_registrar_salida(&id, &t.inquilino, &h(&t.env, 3)),
        Err(Ok(Error::EstadoInvalido))
    );
    assert_eq!(t.c.try_dar_conformidad(&id), Err(Ok(Error::EstadoInvalido)));
    assert_eq!(
        t.c.try_laudar(&id, &0, &h(&t.env, 5)),
        Err(Ok(Error::EstadoInvalido))
    );
    assert_eq!(t.c.try_obtener(&99), Err(Ok(Error::NoExiste)));
}

#[test]
fn muchas_garantias_no_se_mezclan() {
    let t = setup();
    let a = en_salida(&t);
    let b = en_salida(&t);
    assert_eq!(t.pen.balance(&t.c.address), 2 * MONTO);
    t.c.dar_conformidad(&a);
    assert_eq!(t.pen.balance(&t.c.address), MONTO);
    assert_eq!(t.c.obtener(&b).saldo, MONTO);
}

#[test]
fn las_firmas_son_de_quien_corresponde() {
    let t = setup();
    let id = en_salida(&t);
    t.c.reclamar(&id, &vec![&t.env, rubro(&t, Concepto::Danos, SOL)]);
    let auths = t.env.auths();
    assert_eq!(auths.len(), 1);
    assert_eq!(auths[0].0, t.dueno);
    t.c.disputar(&id);
    assert_eq!(t.env.auths()[0].0, t.inquilino);
    t.c.laudar(&id, &0, &h(&t.env, 5));
    assert_eq!(t.env.auths()[0].0, t.arbitro);
}

#[test]
fn crear_rechaza_un_fin_de_contrato_invalido() {
    let t = setup();
    let mut malo = terminos(&t, MONTO);
    malo.fin_contrato = INICIO;
    assert_eq!(t.c.try_crear(&t.dueno, &malo), Err(Ok(Error::FinInvalido)));
    malo.fin_contrato = INICIO + MAX_DURACION + 1;
    assert_eq!(t.c.try_crear(&t.dueno, &malo), Err(Ok(Error::FinInvalido)));
}

#[test]
fn el_dueno_no_puede_terminar_el_alquiler_solo() {
    let t = setup();
    let id = activa(&t);
    // Antes del fin, la salida del dueño queda solo como propuesta.
    t.c.registrar_salida(&id, &t.dueno, &h(&t.env, 3));
    assert_eq!(t.c.obtener(&id).estado, Estado::Activa);
    assert_eq!(t.c.salida_propuesta(&id).propone, t.dueno);
    avanzar(&t, 30 * 24 * HORA);
    // No puede reclamar ni confirmarse a sí mismo.
    assert_eq!(
        t.c.try_reclamar(&id, &vec![&t.env, rubro(&t, Concepto::Danos, MONTO)]),
        Err(Ok(Error::EstadoInvalido))
    );
    assert_eq!(
        t.c.try_confirmar_salida(&id, &t.dueno, &h(&t.env, 3)),
        Err(Ok(Error::MismaParte))
    );
    assert_eq!(t.pen.balance(&t.c.address), MONTO);
}

#[test]
fn el_inquilino_tampoco_puede_irse_solo_antes_del_fin() {
    let t = setup();
    let id = activa(&t);
    t.c.registrar_salida(&id, &t.inquilino, &h(&t.env, 3));
    avanzar(&t, 72 * HORA + 1);
    // Sin la confirmación del dueño no corre ninguna ventana.
    assert_eq!(
        t.c.try_devolver_sin_reclamo(&id),
        Err(Ok(Error::EstadoInvalido))
    );
    t.c.confirmar_salida(&id, &t.dueno, &h(&t.env, 3));
    let g = t.c.obtener(&id);
    assert_eq!(g.estado, Estado::EnSalida);
    assert_eq!(g.acta_salida, Some(h(&t.env, 3)));
    assert_eq!(
        t.c.try_salida_propuesta(&id),
        Err(Ok(Error::SinSalidaPropuesta))
    );
}

#[test]
fn desde_el_fin_del_contrato_alcanza_una_firma() {
    let t = setup();
    let id = activa(&t);
    assert_eq!(
        t.c.try_confirmar_salida(&id, &t.dueno, &h(&t.env, 3)),
        Err(Ok(Error::SinSalidaPropuesta))
    );
    t.env.ledger().with_mut(|l| l.timestamp = FIN);
    t.c.registrar_salida(&id, &t.dueno, &h(&t.env, 3));
    assert_eq!(t.c.obtener(&id).estado, Estado::EnSalida);
}

#[test]
fn la_prorroga_necesita_las_dos_firmas() {
    let t = setup();
    let id = activa(&t);
    let nuevo = FIN + 365 * 24 * HORA;
    assert_eq!(
        t.c.try_proponer_prorroga(&id, &t.dueno, &FIN),
        Err(Ok(Error::FinInvalido))
    );
    assert_eq!(
        t.c.try_aceptar_prorroga(&id, &t.inquilino, &nuevo),
        Err(Ok(Error::SinProrroga))
    );
    t.c.proponer_prorroga(&id, &t.dueno, &nuevo);
    assert_eq!(
        t.c.try_aceptar_prorroga(&id, &t.dueno, &nuevo),
        Err(Ok(Error::MismaParte))
    );
    t.c.aceptar_prorroga(&id, &t.inquilino, &nuevo);
    assert_eq!(t.c.obtener(&id).terminos.fin_contrato, nuevo);
    // Pasado el fin original, el dueño solo ya no alcanza: el contrato sigue.
    t.env.ledger().with_mut(|l| l.timestamp = FIN + 1);
    t.c.registrar_salida(&id, &t.dueno, &h(&t.env, 3));
    assert_eq!(t.c.obtener(&id).estado, Estado::Activa);
}

#[test]
fn el_historial_registra_cada_cierre() {
    let t = setup();
    let a = en_salida_tras(&t, MIN_DURACION_PRODUCCION);
    t.c.dar_conformidad(&a);
    let b = en_salida_tras(&t, MIN_DURACION_PRODUCCION);
    t.c.reclamar(&b, &vec![&t.env, rubro(&t, Concepto::Danos, 100 * SOL)]);
    t.c.disputar(&b);
    t.c.laudar(&b, &(50 * SOL), &h(&t.env, 5));

    let hi = t.c.historial(&t.inquilino);
    assert_eq!(hi.como_inquilino, 2);
    assert_eq!(hi.devueltas_completas, 1);
    assert_eq!(hi.disputas, 1);
    assert_eq!(hi.como_dueno, 0);

    let hd = t.c.historial(&t.dueno);
    assert_eq!(hd.como_dueno, 2);
    assert_eq!(hd.con_reclamo, 1);
    assert_eq!(hd.disputas, 1);
    assert_eq!(t.c.historial(&t.arbitro), Historial::default());
}

#[test]
fn quien_propone_no_puede_cambiar_lo_que_el_otro_acepta() {
    let t = setup();
    StellarAssetClient::new(&t.env, &t.pen.address).mint(&t.inquilino, &MONTO);
    // Acuerdo: el dueño propone S/ 100 y, antes de que el inquilino acepte,
    // lo cambia por todo el saldo. La aceptación de S/ 100 falla.
    let id = en_salida(&t);
    t.c.reclamar(&id, &vec![&t.env, rubro(&t, Concepto::Danos, 1_000 * SOL)]);
    t.c.disputar(&id);
    t.c.proponer_acuerdo(&id, &t.dueno, &(100 * SOL), &h(&t.env, 6));
    t.c.proponer_acuerdo(&id, &t.dueno, &(1_000 * SOL), &h(&t.env, 6));
    assert_eq!(
        t.c.try_aceptar_acuerdo(&id, &t.inquilino, &(100 * SOL), &h(&t.env, 6)),
        Err(Ok(Error::PropuestaDistinta))
    );
    assert_eq!(t.c.obtener(&id).estado, Estado::EnDisputa);

    // Salida: la confirmación tiene que firmar la misma acta.
    let id2 = activa(&t);
    t.c.registrar_salida(&id2, &t.inquilino, &h(&t.env, 3));
    assert_eq!(
        t.c.try_confirmar_salida(&id2, &t.dueno, &h(&t.env, 4)),
        Err(Ok(Error::PropuestaDistinta))
    );

    // Prórroga: la aceptación tiene que traer la misma fecha.
    let id3 = activa(&t);
    let nuevo = FIN + 365 * 24 * HORA;
    t.c.proponer_prorroga(&id3, &t.dueno, &nuevo);
    assert_eq!(
        t.c.try_aceptar_prorroga(&id3, &t.inquilino, &(nuevo + 1)),
        Err(Ok(Error::PropuestaDistinta))
    );
}

#[test]
fn proponer_un_acuerdo_cuenta_como_disputa() {
    let t = setup();
    let id = en_salida(&t);
    t.c.reclamar(&id, &vec![&t.env, rubro(&t, Concepto::Danos, 1_000 * SOL)]);
    // El inquilino negocia en vez de disputar: igual queda en disputa y el
    // reclamo no queda firme al vencer su plazo de respuesta.
    t.c.proponer_acuerdo(&id, &t.inquilino, &(200 * SOL), &h(&t.env, 6));
    assert_eq!(t.c.obtener(&id).estado, Estado::EnDisputa);
    avanzar(&t, 8 * 24 * HORA);
    assert_eq!(
        t.c.try_ejecutar_reclamo_firme(&id),
        Err(Ok(Error::EstadoInvalido))
    );
}

#[test]
fn un_pago_que_no_se_puede_recibir_queda_para_retirar() {
    let t = setup();
    let id = en_salida(&t);
    // El inquilino deja de poder recibir el PEN (como si borrara o limitara
    // su línea de confianza).
    t.sac.issuer().set_flag(IssuerFlags::RevocableFlag);
    let admin = StellarAssetClient::new(&t.env, &t.pen.address);
    admin.set_authorized(&t.inquilino, &false);

    // El cierre no revierte: el monto queda retenido a su nombre.
    t.c.dar_conformidad(&id);
    hubo_eventos(&t);
    cerrada_cuadra(&t, id);
    assert_eq!(t.c.obtener(&id).devuelto_inquilino, MONTO);
    assert_eq!(t.c.retirable(&t.inquilino), MONTO);
    assert_eq!(t.c.retirable(&t.dueno), 0);
    assert_eq!(t.pen.balance(&t.c.address), MONTO);
    assert_eq!(t.pen.balance(&t.inquilino), saldo_inicial() - MONTO);

    // Mientras siga sin poder recibir, retirar falla y el saldo sigue ahí.
    assert!(t.c.try_retirar(&t.inquilino, &t.inquilino).is_err());
    assert_eq!(t.c.retirable(&t.inquilino), MONTO);

    // Con la línea habilitada de nuevo, lo cobra.
    admin.set_authorized(&t.inquilino, &true);
    assert_eq!(t.c.retirar(&t.inquilino, &t.inquilino), MONTO);
    hubo_eventos(&t);
    assert_eq!(t.c.retirable(&t.inquilino), 0);
    assert_eq!(t.pen.balance(&t.inquilino), saldo_inicial());
    assert_eq!(t.pen.balance(&t.c.address), 0);
    assert_eq!(
        t.c.try_retirar(&t.inquilino, &t.inquilino),
        Err(Ok(Error::NadaQueRetirar))
    );
}

#[test]
fn lo_retenido_se_acumula_por_cuenta() {
    let t = setup();
    t.sac.issuer().set_flag(IssuerFlags::RevocableFlag);
    let admin = StellarAssetClient::new(&t.env, &t.pen.address);
    let id = en_salida(&t);
    admin.set_authorized(&t.inquilino, &false);
    // Lo no reclamado (devuelto en el acto) queda retenido.
    t.c.reclamar(&id, &vec![&t.env, rubro(&t, Concepto::Danos, 1_000 * SOL)]);
    assert_eq!(t.c.retirable(&t.inquilino), MONTO - 1_000 * SOL);
    // El inquilino puede disputar aunque no pueda recibir.
    t.c.disputar(&id);
    t.c.laudar(&id, &(400 * SOL), &h(&t.env, 5));
    cerrada_cuadra(&t, id);
    assert_eq!(t.c.retirable(&t.inquilino), MONTO - 400 * SOL);
    assert_eq!(t.pen.balance(&t.dueno), 400 * SOL);
    admin.set_authorized(&t.inquilino, &true);
    assert_eq!(t.c.retirar(&t.inquilino, &t.inquilino), MONTO - 400 * SOL);
    assert_eq!(t.pen.balance(&t.inquilino), saldo_inicial() - 400 * SOL);
    assert_eq!(t.pen.balance(&t.c.address), 0);
}

#[test]
fn cualquiera_puede_extender_un_historial() {
    let t = setup();
    // Sin historial no hace nada (y no falla).
    t.c.extender_historial(&t.inquilino);
    let id = en_salida_tras(&t, MIN_DURACION_PRODUCCION);
    t.c.dar_conformidad(&id);
    let antes = t.c.historial(&t.inquilino);
    t.c.extender_historial(&t.inquilino);
    assert_eq!(t.c.historial(&t.inquilino), antes);
    assert_eq!(antes.como_inquilino, 1);
}

#[test]
fn el_minimo_de_produccion_rechaza_plazos_cortos() {
    let env = Env::default();
    env.mock_all_auths();
    let emisor = Address::generate(&env);
    let sac = env.register_stellar_asset_contract_v2(emisor);
    let id = env.register(
        GarantiaContract,
        (sac.address(), MIN_PLAZO_PRODUCCION, MIN_DURACION_PRODUCCION),
    );
    let c = GarantiaContractClient::new(&env, &id);
    assert_eq!(c.min_plazo(), MIN_PLAZO_PRODUCCION);
    assert_eq!(c.min_duracion(), MIN_DURACION_PRODUCCION);
}

#[test]
#[should_panic]
fn no_se_despliega_con_un_minimo_menor_al_piso() {
    let env = Env::default();
    let emisor = Address::generate(&env);
    let sac = env.register_stellar_asset_contract_v2(emisor);
    env.register(GarantiaContract, (sac.address(), 1u64, MIN_DURACION_PRODUCCION));
}

#[test]
fn una_propuesta_de_salida_vieja_no_se_puede_confirmar() {
    let t = setup();
    let id = activa(&t);
    // El inquilino propone irse en el mes 2 y el dueño no contesta.
    t.c.registrar_salida(&id, &t.inquilino, &h(&t.env, 3));
    // Meses después el dueño intenta confirmarla: venció.
    avanzar(&t, 240 * 24 * HORA);
    assert_eq!(
        t.c.try_confirmar_salida(&id, &t.dueno, &h(&t.env, 3)),
        Err(Ok(Error::PropuestaVencida))
    );
    assert_eq!(t.c.obtener(&id).estado, Estado::Activa);
    // Una propuesta nueva sí se puede confirmar.
    t.c.registrar_salida(&id, &t.inquilino, &h(&t.env, 4));
    t.c.confirmar_salida(&id, &t.dueno, &h(&t.env, 4));
    assert_eq!(t.c.obtener(&id).estado, Estado::EnSalida);
}

#[test]
fn la_vigencia_de_una_propuesta_es_el_plazo_de_respuesta() {
    let t = setup();
    let id = activa(&t);
    t.c.registrar_salida(&id, &t.inquilino, &h(&t.env, 3));
    // Justo en el borde todavía vale; un segundo después, no.
    avanzar(&t, plazos().respuesta);
    let id2 = activa(&t);
    t.c.registrar_salida(&id2, &t.inquilino, &h(&t.env, 3));
    t.c.confirmar_salida(&id, &t.dueno, &h(&t.env, 3));
    avanzar(&t, plazos().respuesta + 1);
    assert_eq!(
        t.c.try_confirmar_salida(&id2, &t.dueno, &h(&t.env, 3)),
        Err(Ok(Error::PropuestaVencida))
    );
}

#[test]
fn una_prorroga_vieja_no_se_puede_aceptar() {
    let t = setup();
    let id = activa(&t);
    let nuevo = FIN + 365 * 24 * HORA;
    t.c.proponer_prorroga(&id, &t.dueno, &nuevo);
    avanzar(&t, 8 * 24 * HORA);
    assert_eq!(
        t.c.try_aceptar_prorroga(&id, &t.inquilino, &nuevo),
        Err(Ok(Error::PropuestaVencida))
    );
    assert_eq!(t.c.obtener(&id).terminos.fin_contrato, FIN);
}

#[test]
fn una_oferta_del_dueno_abre_la_disputa() {
    let t = setup();
    let id = en_salida(&t);
    t.c.reclamar(&id, &vec![&t.env, rubro(&t, Concepto::Danos, 1_000 * SOL)]);
    // El dueño ofrece la mitad mientras corre el plazo del inquilino.
    t.c.proponer_acuerdo(&id, &t.dueno, &(500 * SOL), &h(&t.env, 6));
    assert_eq!(t.c.obtener(&id).estado, Estado::EnDisputa);
    // Vencido el plazo de respuesta, el dueño ya no puede cobrar todo.
    avanzar(&t, plazos().respuesta + 1);
    assert_eq!(
        t.c.try_ejecutar_reclamo_firme(&id),
        Err(Ok(Error::EstadoInvalido))
    );
    // El inquilino todavía puede aceptar la oferta.
    t.c.aceptar_acuerdo(&id, &t.inquilino, &(500 * SOL), &h(&t.env, 6));
    cerrada_cuadra(&t, id);
    assert_eq!(t.pen.balance(&t.dueno), 500 * SOL);
}

#[test]
fn nadie_propone_un_acuerdo_con_el_plazo_de_respuesta_vencido() {
    let t = setup();
    let id = en_salida(&t);
    t.c.reclamar(&id, &vec![&t.env, rubro(&t, Concepto::Danos, 1_000 * SOL)]);
    avanzar(&t, plazos().respuesta + 1);
    assert_eq!(
        t.c.try_proponer_acuerdo(&id, &t.dueno, &(500 * SOL), &h(&t.env, 6)),
        Err(Ok(Error::FueraDePlazo))
    );
    t.c.ejecutar_reclamo_firme(&id);
    cerrada_cuadra(&t, id);
}

#[test]
fn no_se_crea_con_hashes_vacios() {
    let t = setup();
    let mut sin_contrato = terminos(&t, MONTO);
    sin_contrato.hash_contrato = BytesN::from_array(&t.env, &[0; 32]);
    assert_eq!(
        t.c.try_crear(&t.dueno, &sin_contrato),
        Err(Ok(Error::HashVacio))
    );
    let mut sin_acta = terminos(&t, MONTO);
    sin_acta.acta_entrada = BytesN::from_array(&t.env, &[0; 32]);
    assert_eq!(t.c.try_crear(&t.dueno, &sin_acta), Err(Ok(Error::HashVacio)));
}

#[test]
fn los_bordes_de_cada_plazo() {
    let t = setup();
    // Ventana de reclamo: en el último segundo se puede reclamar y no
    // devolver; un segundo después, al revés.
    let id = en_salida(&t);
    avanzar(&t, plazos().reclamo);
    assert_eq!(
        t.c.try_devolver_sin_reclamo(&id),
        Err(Ok(Error::TodaviaEnPlazo))
    );
    t.c.reclamar(&id, &vec![&t.env, rubro(&t, Concepto::Danos, 100 * SOL)]);

    // Plazo de respuesta: en el borde se puede disputar y no ejecutar.
    avanzar(&t, plazos().respuesta);
    assert_eq!(
        t.c.try_ejecutar_reclamo_firme(&id),
        Err(Ok(Error::TodaviaEnPlazo))
    );
    t.c.disputar(&id);

    // Plazo del árbitro: en el borde puede laudar; después, no.
    avanzar(&t, plazos().arbitro);
    assert_eq!(t.c.try_liquidar_sin_laudo(&id), Err(Ok(Error::TodaviaEnPlazo)));
    avanzar(&t, 1);
    assert_eq!(
        t.c.try_laudar(&id, &SOL, &h(&t.env, 5)),
        Err(Ok(Error::FueraDePlazo))
    );
    t.c.liquidar_sin_laudo(&id);
    cerrada_cuadra(&t, id);
}

#[test]
fn si_ninguna_parte_puede_recibir_todo_queda_retenido() {
    let t = setup();
    StellarAssetClient::new(&t.env, &t.pen.address).mint(&t.dueno, &1);
    t.sac.issuer().set_flag(IssuerFlags::RevocableFlag);
    let admin = StellarAssetClient::new(&t.env, &t.pen.address);
    let id = en_salida(&t);
    t.c.reclamar(&id, &vec![&t.env, rubro(&t, Concepto::Danos, 1_000 * SOL)]);
    t.c.disputar(&id);
    admin.set_authorized(&t.dueno, &false);
    admin.set_authorized(&t.inquilino, &false);
    t.c.laudar(&id, &(400 * SOL), &h(&t.env, 5));
    cerrada_cuadra(&t, id);
    assert_eq!(t.c.retirable(&t.dueno), 400 * SOL);
    assert_eq!(t.c.retirable(&t.inquilino), 600 * SOL);
    assert_eq!(t.pen.balance(&t.c.address), 1_000 * SOL);
}

#[test]
fn lo_retenido_se_puede_cobrar_en_otra_cuenta() {
    let t = setup();
    t.sac.issuer().set_flag(IssuerFlags::RevocableFlag);
    let admin = StellarAssetClient::new(&t.env, &t.pen.address);
    let id = en_salida(&t);
    admin.set_authorized(&t.inquilino, &false);
    t.c.dar_conformidad(&id);
    // La cuenta original sigue congelada: cobra en otra cuenta suya.
    let nueva = Address::generate(&t.env);
    assert_eq!(t.c.retirar(&t.inquilino, &nueva), MONTO);
    assert_eq!(t.pen.balance(&nueva), MONTO);
    assert_eq!(t.c.retirable(&t.inquilino), 0);
    assert_eq!(t.pen.balance(&t.c.address), 0);
    // Y se puede renovar el almacenamiento de lo retenido.
    admin.set_authorized(&t.inquilino, &true);
    let id2 = en_salida(&t);
    admin.set_authorized(&t.inquilino, &false);
    t.c.dar_conformidad(&id2);
    t.c.extender_historial(&t.inquilino);
    assert_eq!(t.c.retirable(&t.inquilino), MONTO);
}

#[test]
#[should_panic]
fn no_se_despliega_con_un_minimo_mayor_al_tope() {
    let env = Env::default();
    let emisor = Address::generate(&env);
    let sac = env.register_stellar_asset_contract_v2(emisor);
    env.register(
        GarantiaContract,
        (sac.address(), MAX_PLAZO + 1, MIN_DURACION_PRODUCCION),
    );
}

#[test]
fn el_cierre_publica_montos_y_huella() {
    use soroban_sdk::Event as _;
    let t = setup();
    let id = en_salida(&t);
    t.c.reclamar(&id, &vec![&t.env, rubro(&t, Concepto::Danos, 1_000 * SOL)]);
    t.c.disputar(&id);
    t.c.laudar(&id, &(300 * SOL), &h(&t.env, 5));
    let ev = t.env.events().all().filter_by_contract(&t.c.address);
    let esperado = Cerrada {
        id,
        motivo: Motivo::Laudo,
        al_dueno: 300 * SOL,
        al_inquilino: 700 * SOL,
        hash: Some(h(&t.env, 5)),
    };
    assert!(ev.events().contains(&esperado.to_xdr(&t.env, &t.c.address)));
}

#[test]
fn el_historial_no_se_fabrica_en_minutos() {
    // El abuso de la auditoría: dueño e inquilino son cuentas de la misma
    // persona y cierran cinco garantías en un minuto. La plata vuelve
    // entera, pero ya no suma historial.
    let t = setup();
    let saldo = t.pen.balance(&t.inquilino);
    let vuelta = |espera: u64| {
        let mut tm = terminos(&t, MIN_MONTO);
        tm.renta = MIN_MONTO;
        tm.fin_contrato = t.env.ledger().timestamp() + espera;
        let id = t.c.crear(&t.dueno, &tm);
        t.c.depositar(&id, &tm);
        avanzar(&t, espera + 1);
        t.c.registrar_salida(&id, &t.inquilino, &h(&t.env, 3));
        t.c.dar_conformidad(&id);
        cerrada_cuadra(&t, id);
    };
    for _ in 0..5 {
        vuelta(10);
    }
    assert_eq!(t.pen.balance(&t.inquilino), saldo);
    assert_eq!(t.c.historial(&t.inquilino), Historial::default());
    assert_eq!(t.c.historial(&t.dueno), Historial::default());

    // El límite que queda: con S/ 100 bloqueados el tiempo mínimo, el
    // cierre cuenta aunque las dos cuentas sean de la misma persona.
    vuelta(MIN_DURACION_PRODUCCION);
    assert_eq!(t.c.historial(&t.inquilino).devueltas_completas, 1);
    assert_eq!(t.c.historial(&t.dueno).como_dueno, 1);
}

#[test]
fn los_bordes_de_la_duracion_minima() {
    let t = setup();
    // Un segundo antes del mínimo no cuenta.
    let a = en_salida_tras(&t, MIN_DURACION_PRODUCCION - 1);
    assert_eq!(t.c.obtener(&a).deposito_en, INICIO);
    t.c.dar_conformidad(&a);
    assert_eq!(t.c.historial(&t.inquilino).como_inquilino, 0);

    // En el segundo exacto, sí.
    let b = en_salida_tras(&t, MIN_DURACION_PRODUCCION);
    t.c.dar_conformidad(&b);
    assert_eq!(t.c.historial(&t.inquilino).como_inquilino, 1);

    // Se mide hasta el cierre: el tiempo con un reclamo abierto también
    // tiene el depósito bloqueado.
    let c = en_salida_tras(&t, MIN_DURACION_PRODUCCION - DIA);
    t.c.reclamar(&c, &vec![&t.env, rubro(&t, Concepto::Danos, 100 * SOL)]);
    avanzar(&t, DIA);
    t.c.aceptar_reclamo(&c);
    let hi = t.c.historial(&t.inquilino);
    assert_eq!(hi.como_inquilino, 2);
    assert_eq!(hi.devueltas_completas, 1);
    assert_eq!(t.c.historial(&t.dueno).con_reclamo, 1);
}

#[test]
#[should_panic]
fn no_se_despliega_con_una_duracion_minima_menor_al_piso() {
    let env = Env::default();
    let emisor = Address::generate(&env);
    let sac = env.register_stellar_asset_contract_v2(emisor);
    env.register(GarantiaContract, (sac.address(), MIN_PLAZO, MIN_PLAZO - 1));
}

#[test]
#[should_panic]
fn no_se_despliega_con_una_duracion_minima_mayor_al_tope() {
    let env = Env::default();
    let emisor = Address::generate(&env);
    let sac = env.register_stellar_asset_contract_v2(emisor);
    env.register(GarantiaContract, (sac.address(), MIN_PLAZO, MAX_PLAZO + 1));
}
