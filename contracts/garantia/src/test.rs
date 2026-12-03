#![cfg(test)]

use super::*;
use soroban_sdk::{
    testutils::{Address as _, Ledger},
    token::{StellarAssetClient, TokenClient},
    vec, Address, BytesN, Env,
};

const SOL: i128 = 10_000_000;
const RENTA: i128 = 3_356 * SOL;
const MONTO: i128 = 2 * RENTA;
const HORA: u64 = 3_600;
const INICIO: u64 = 1_800_000_000;

struct T<'a> {
    env: Env,
    c: GarantiaContractClient<'a>,
    pen: TokenClient<'a>,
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

    let id = env.register(GarantiaContract, ());
    let c = GarantiaContractClient::new(&env, &id);
    T {
        env,
        c,
        pen,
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
        fin_contrato: INICIO + 365 * 24 * HORA,
        plazos: plazos(),
        hash_contrato: h(&t.env, 1),
        acta_entrada: h(&t.env, 2),
    }
}

/// Crea, deposita y registra la salida. Devuelve el id.
fn en_salida(t: &T) -> u64 {
    let id = t.c.crear(&t.dueno, &terminos(t, MONTO));
    t.c.depositar(&id, &h(&t.env, 2));
    t.c.registrar_salida(&id, &t.inquilino, &h(&t.env, 3));
    id
}

fn avanzar(t: &T, segundos: u64) {
    t.env
        .ledger()
        .with_mut(|l| l.timestamp = l.timestamp + segundos);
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

#[test]
fn crear_y_depositar() {
    let t = setup();
    let id = t.c.crear(&t.dueno, &terminos(&t, MONTO));
    assert_eq!(id, 1);
    assert_eq!(t.c.total(), 1);
    assert_eq!(t.c.obtener(&id).estado, Estado::Creada);

    t.c.depositar(&id, &h(&t.env, 2));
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
fn el_acta_de_entrada_tiene_que_coincidir() {
    let t = setup();
    let id = t.c.crear(&t.dueno, &terminos(&t, MONTO));
    assert_eq!(
        t.c.try_depositar(&id, &h(&t.env, 7)),
        Err(Ok(Error::ActaDistinta))
    );
}

#[test]
fn cancelar_antes_del_deposito() {
    let t = setup();
    let id = t.c.crear(&t.dueno, &terminos(&t, MONTO));
    t.c.cancelar(&id);
    assert_eq!(t.c.obtener(&id).estado, Estado::Cancelada);
    assert_eq!(
        t.c.try_depositar(&id, &h(&t.env, 2)),
        Err(Ok(Error::EstadoInvalido))
    );
}

#[test]
fn conformidad_devuelve_todo_en_el_acto() {
    let t = setup();
    let id = en_salida(&t);
    t.c.dar_conformidad(&id);
    let g = t.c.obtener(&id);
    assert_eq!(g.estado, Estado::Cerrada);
    assert_eq!(g.devuelto_inquilino, MONTO);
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
    assert_eq!(t.c.obtener(&id).estado, Estado::Cerrada);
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
    let g = t.c.obtener(&id);
    assert_eq!(g.estado, Estado::Cerrada);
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
        t.c.try_aceptar_acuerdo(&id, &t.inquilino),
        Err(Ok(Error::MismaParte))
    );
    t.c.aceptar_acuerdo(&id, &t.dueno);
    let g = t.c.obtener(&id);
    assert_eq!(g.estado, Estado::Cerrada);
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
        t.c.try_aceptar_acuerdo(&id, &t.dueno),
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
