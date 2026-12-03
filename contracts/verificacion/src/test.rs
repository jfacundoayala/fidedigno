#![cfg(test)]

extern crate std;

use super::*;
use ed25519_dalek::{Signer, SigningKey};
use soroban_sdk::{
    testutils::{
        storage::{Instance as _, Persistent as _},
        Address as _, Ledger,
    },
    token::{StellarAssetClient, TokenClient},
    Address, Bytes, BytesN, Env,
};
use std::{format, string::String};

const UNIT: i128 = 10_000_000; // 1 unidad del token, con 7 decimales
const START_LEDGER: u32 = 1_000;
const START_TIME: u64 = 1_800_000_000;
const DAY: u64 = 86_400;
const MAX_ANCHOR_AGE: u32 = 20;

const LOW: u32 = 1;
const MEDIUM: u32 = 2;
const HIGH: u32 = 3;

struct Setup<'a> {
    env: Env,
    client: VerificationContractClient<'a>,
    token: TokenClient<'a>,
    issuer: Address,
    /// Clave con la que el emisor firma sus capturas.
    capture_key: SigningKey,
    verifier: Address,
    arbiter: Address,
    challenger: Address,
}

fn setup<'a>() -> Setup<'a> {
    let env = Env::default();
    env.mock_all_auths();
    env.ledger().with_mut(|l| {
        l.sequence_number = START_LEDGER;
        l.timestamp = START_TIME;
    });

    let admin = Address::generate(&env);
    let issuer = Address::generate(&env);
    let verifier = Address::generate(&env);
    let arbiter = Address::generate(&env);
    let challenger = Address::generate(&env);
    let capture_key = SigningKey::from_bytes(&[7; 32]);

    let sac = env.register_stellar_asset_contract_v2(admin.clone());
    let token = TokenClient::new(&env, &sac.address());
    let asset_admin = StellarAssetClient::new(&env, &sac.address());
    asset_admin.mint(&issuer, &(1_000 * UNIT));
    asset_admin.mint(&challenger, &(1_000 * UNIT));

    let id = env.register(
        VerificationContract,
        (admin.clone(), sac.address(), MAX_ANCHOR_AGE),
    );
    let client = VerificationContractClient::new(&env, &id);

    client.register_issuer(&issuer, &public_key(&env, &capture_key));
    client.register_verifier(&verifier);
    client.register_arbiter(&arbiter);
    client.set_policy(&LOW, &policy(5_000, 2 * 3_600, 1, false));
    client.set_policy(&MEDIUM, &policy(8_000, DAY, 2, true));
    client.set_policy(&HIGH, &policy(9_500, 3 * DAY, 3, true));

    Setup {
        env,
        client,
        token,
        issuer,
        capture_key,
        verifier,
        arbiter,
        challenger,
    }
}

fn policy(min_ice_bps: u32, window_secs: u64, k: u32, capture_required: bool) -> Policy {
    Policy {
        min_ice_bps,
        window_secs,
        k,
        min_bond: UNIT / 10,
        capture_required,
    }
}

fn public_key(env: &Env, key: &SigningKey) -> BytesN<32> {
    BytesN::from_array(env, &key.verifying_key().to_bytes())
}

fn hash(env: &Env, n: u8) -> BytesN<32> {
    BytesN::from_array(env, &[n; 32])
}

fn result(env: &Env, ice_bps: u32) -> VerificationResult {
    VerificationResult {
        ice_bps,
        signals_hash: hash(env, 0xAA),
        rules_version: 1,
    }
}

fn hex_string(bytes: &BytesN<32>) -> String {
    bytes.to_array().iter().map(|b| format!("{b:02x}")).collect()
}

/// Firma el registro de captura como lo haría una wallet (SEP-53). El mensaje
/// se arma acá por separado, sin usar el código del contrato.
fn sign_capture(
    env: &Env,
    key: &SigningKey,
    hash: &BytesN<32>,
    anchor_ledger: u32,
    issuer: &Address,
) -> CaptureProof {
    let details_hash = BytesN::from_array(env, &[0xDD; 32]);
    let mut address = [0u8; 56];
    issuer.to_string().copy_into_slice(&mut address);
    let message = format!(
        "Stellar Signed Message:\nfidedigno:captura:v2\n{}\n{}\n{}\n{}",
        hex_string(hash),
        anchor_ledger,
        hex_string(&details_hash),
        std::str::from_utf8(&address).unwrap(),
    );
    let digest = env
        .crypto()
        .sha256(&Bytes::from_slice(env, message.as_bytes()))
        .to_array();
    CaptureProof {
        details_hash,
        signature: BytesN::from_array(env, &key.sign(&digest).to_bytes()),
    }
}

/// Envío con una captura firmada válida y el ancla en el ledger inicial.
fn submit(s: &Setup, h: &BytesN<32>, level: u32, ice_bps: u32) -> i128 {
    let proof = sign_capture(&s.env, &s.capture_key, h, START_LEDGER, &s.issuer);
    s.client.submit(
        h,
        &s.issuer,
        &s.verifier,
        &(100 * UNIT),
        &level,
        &result(&s.env, ice_bps),
        &START_LEDGER,
        &Some(proof),
    )
}

fn advance(env: &Env, secs: u64) {
    env.ledger().with_mut(|l| {
        l.timestamp += secs;
        l.sequence_number += (secs / 5) as u32;
    });
}

#[test]
fn evidencia_sin_disputa_queda_verificada_y_devuelve_la_fianza() {
    let s = setup();
    let h = hash(&s.env, 1);
    let before = s.token.balance(&s.issuer);

    // ICE 0,9677, nivel medio (k = 2), hito de 100: fianza = 2 × 0,0323 × 100 = 6,46.
    let bond = submit(&s, &h, MEDIUM, 9_677);
    assert_eq!(bond, 64_600_000);
    assert_eq!(s.token.balance(&s.issuer), before - bond);
    assert!(s.client.get(&h).unwrap().captured);
    assert!(!s.client.require_verified(&h, &MEDIUM));
    assert_eq!(s.client.try_finalize(&h), Err(Ok(Error::WindowOpen)));

    advance(&s.env, DAY);
    s.client.finalize(&h);

    assert!(s.client.require_verified(&h, &MEDIUM));
    assert_eq!(s.token.balance(&s.issuer), before);
    assert_eq!(s.client.get(&h).unwrap().status, Status::Verified);
}

#[test]
fn a_menor_confianza_la_fianza_es_mayor() {
    let s = setup();

    // ICE 0,7826, nivel bajo (k = 1), hito de 100: fianza = 0,2174 × 100 = 21,74.
    assert_eq!(submit(&s, &hash(&s.env, 1), LOW, 7_826), 217_400_000);
}

#[test]
fn se_aplica_la_fianza_minima() {
    let s = setup();

    // ICE 1,0: la fianza proporcional es 0 y rige la mínima.
    assert_eq!(submit(&s, &hash(&s.env, 1), HIGH, 10_000), UNIT / 10);
}

#[test]
fn el_nivel_bajo_acepta_envios_sin_captura() {
    let s = setup();
    let h = hash(&s.env, 1);

    s.client.submit(
        &h,
        &s.issuer,
        &s.verifier,
        &(100 * UNIT),
        &LOW,
        &result(&s.env, 7_826),
        &START_LEDGER,
        &None,
    );
    assert!(!s.client.get(&h).unwrap().captured);
}

#[test]
fn los_niveles_medio_y_alto_exigen_captura_firmada() {
    let s = setup();

    for (level, ice_bps) in [(MEDIUM, 9_677), (HIGH, 9_677)] {
        let res = s.client.try_submit(
            &hash(&s.env, 1),
            &s.issuer,
            &s.verifier,
            &(100 * UNIT),
            &level,
            &result(&s.env, ice_bps),
            &START_LEDGER,
            &None,
        );
        assert_eq!(res, Err(Ok(Error::CaptureRequired)));
    }
}

#[test]
fn rechaza_una_captura_firmada_con_otra_clave() {
    let s = setup();
    let h = hash(&s.env, 1);
    let other_key = SigningKey::from_bytes(&[8; 32]);
    let proof = sign_capture(&s.env, &other_key, &h, START_LEDGER, &s.issuer);

    let res = s.client.try_submit(
        &h,
        &s.issuer,
        &s.verifier,
        &(100 * UNIT),
        &MEDIUM,
        &result(&s.env, 9_677),
        &START_LEDGER,
        &Some(proof),
    );
    assert!(res.is_err());
    assert_eq!(s.client.get(&h), None);
}

#[test]
fn rechaza_una_captura_firmada_para_otra_huella_ancla_o_emisor() {
    let s = setup();
    let h = hash(&s.env, 1);
    let other_issuer = Address::generate(&s.env);
    let proofs = [
        sign_capture(&s.env, &s.capture_key, &hash(&s.env, 2), START_LEDGER, &s.issuer),
        sign_capture(&s.env, &s.capture_key, &h, START_LEDGER - 1, &s.issuer),
        sign_capture(&s.env, &s.capture_key, &h, START_LEDGER, &other_issuer),
    ];

    for proof in proofs {
        let res = s.client.try_submit(
            &h,
            &s.issuer,
            &s.verifier,
            &(100 * UNIT),
            &MEDIUM,
            &result(&s.env, 9_677),
            &START_LEDGER,
            &Some(proof),
        );
        assert!(res.is_err());
    }
    assert_eq!(s.client.get(&h), None);
}

#[test]
fn el_mensaje_de_captura_coincide_con_el_del_modulo() {
    // Mismo caso que la prueba "el mensaje de captura coincide con el que
    // arma el contrato" del módulo de verificación.
    let env = Env::default();
    let from_hex = |hex: &str| {
        let mut out = [0u8; 32];
        for (i, byte) in out.iter_mut().enumerate() {
            *byte = u8::from_str_radix(&hex[2 * i..2 * i + 2], 16).unwrap();
        }
        BytesN::from_array(&env, &out)
    };
    let issuer = Address::from_str(
        &env,
        "GCJ24M745K64LRZOQYHKEFDZPTCVKPKO4FBW2GJYNBO5VMN342NBL5MZ",
    );

    let digest = VerificationContract::capture_digest(
        &env,
        &hash(&env, 1),
        1_000,
        &from_hex("eabc6fadf4c6677de61ce832fc759523fd3a9611abd1584d683f79e485005100"),
        &issuer,
    );

    assert_eq!(
        digest,
        from_hex("cc320186b23900a9a3ec3336ce4738b344ed576b53cf658db04806b566d6b003")
    );
}

#[test]
fn el_verificador_no_puede_ser_el_emisor() {
    let s = setup();
    s.client.register_verifier(&s.issuer);

    let res = s.client.try_submit(
        &hash(&s.env, 1),
        &s.issuer,
        &s.issuer,
        &(100 * UNIT),
        &LOW,
        &result(&s.env, 9_677),
        &START_LEDGER,
        &None,
    );
    assert_eq!(res, Err(Ok(Error::VerifierIsIssuer)));
}

#[test]
fn rechaza_emisor_o_verificador_sin_registrar() {
    let s = setup();
    let stranger = Address::generate(&s.env);

    let res = s.client.try_submit(
        &hash(&s.env, 1),
        &stranger,
        &s.verifier,
        &(100 * UNIT),
        &LOW,
        &result(&s.env, 9_677),
        &START_LEDGER,
        &None,
    );
    assert_eq!(res, Err(Ok(Error::IssuerNotRegistered)));

    let res = s.client.try_submit(
        &hash(&s.env, 1),
        &s.issuer,
        &stranger,
        &(100 * UNIT),
        &LOW,
        &result(&s.env, 9_677),
        &START_LEDGER,
        &None,
    );
    assert_eq!(res, Err(Ok(Error::VerifierNotRegistered)));
}

#[test]
fn rechaza_un_ice_menor_al_minimo_del_nivel() {
    let s = setup();
    let h = hash(&s.env, 1);
    let proof = sign_capture(&s.env, &s.capture_key, &h, START_LEDGER, &s.issuer);

    let res = s.client.try_submit(
        &h,
        &s.issuer,
        &s.verifier,
        &(100 * UNIT),
        &MEDIUM,
        &result(&s.env, 7_826),
        &START_LEDGER,
        &Some(proof),
    );
    assert_eq!(res, Err(Ok(Error::IceBelowMinimum)));
}

#[test]
fn rechaza_un_ancla_vieja_o_futura() {
    let s = setup();
    let submit_at = |anchor: u32| {
        s.client.try_submit(
            &hash(&s.env, 1),
            &s.issuer,
            &s.verifier,
            &(100 * UNIT),
            &LOW,
            &result(&s.env, 9_677),
            &anchor,
            &None,
        )
    };

    assert_eq!(
        submit_at(START_LEDGER - MAX_ANCHOR_AGE - 1),
        Err(Ok(Error::AnchorTooOld))
    );
    assert_eq!(submit_at(START_LEDGER + 1), Err(Ok(Error::AnchorInFuture)));
}

#[test]
fn una_huella_no_se_puede_enviar_dos_veces() {
    let s = setup();
    let h = hash(&s.env, 1);
    let proof = sign_capture(&s.env, &s.capture_key, &h, START_LEDGER, &s.issuer);
    let submit = || {
        s.client.try_submit(
            &h,
            &s.issuer,
            &s.verifier,
            &(100 * UNIT),
            &MEDIUM,
            &result(&s.env, 9_677),
            &START_LEDGER,
            &Some(proof.clone()),
        )
    };

    assert!(submit().is_ok());
    assert_eq!(submit(), Err(Ok(Error::AlreadySubmitted)));
}

#[test]
fn disputa_ganada_por_quien_disputa() {
    let s = setup();
    let h = hash(&s.env, 1);
    let issuer_before = s.token.balance(&s.issuer);
    let challenger_before = s.token.balance(&s.challenger);

    let bond = submit(&s, &h, MEDIUM, 9_677);
    s.client.dispute(&h, &s.challenger);
    assert_eq!(s.client.try_finalize(&h), Err(Ok(Error::NotPending)));

    s.client.resolve(&h, &s.arbiter, &false);

    assert_eq!(s.client.get(&h).unwrap().status, Status::Rejected);
    assert!(!s.client.require_verified(&h, &LOW));
    assert_eq!(s.token.balance(&s.issuer), issuer_before - bond);
    assert_eq!(s.token.balance(&s.challenger), challenger_before + bond);
}

#[test]
fn disputa_ganada_por_el_emisor() {
    let s = setup();
    let h = hash(&s.env, 1);
    let issuer_before = s.token.balance(&s.issuer);

    let bond = submit(&s, &h, MEDIUM, 9_677);
    s.client.dispute(&h, &s.challenger);
    s.client.resolve(&h, &s.arbiter, &true);

    assert!(s.client.require_verified(&h, &MEDIUM));
    assert_eq!(s.token.balance(&s.issuer), issuer_before + bond);
}

#[test]
fn no_se_puede_disputar_con_el_plazo_vencido() {
    let s = setup();
    let h = hash(&s.env, 1);

    submit(&s, &h, MEDIUM, 9_677);
    advance(&s.env, DAY);

    assert_eq!(
        s.client.try_dispute(&h, &s.challenger),
        Err(Ok(Error::WindowClosed))
    );
}

#[test]
fn el_arbitro_no_puede_ser_parte_ni_estar_sin_registrar() {
    let s = setup();
    let h = hash(&s.env, 1);

    submit(&s, &h, MEDIUM, 9_677);
    s.client.dispute(&h, &s.challenger);

    s.client.register_arbiter(&s.challenger);
    assert_eq!(
        s.client.try_resolve(&h, &s.challenger, &false),
        Err(Ok(Error::ArbiterIsParty))
    );

    let stranger = Address::generate(&s.env);
    assert_eq!(
        s.client.try_resolve(&h, &stranger, &true),
        Err(Ok(Error::ArbiterNotRegistered))
    );
}

#[test]
fn la_consulta_respeta_nivel_emisor_y_monto() {
    let s = setup();
    let h = hash(&s.env, 1);

    submit(&s, &h, LOW, 7_826);
    advance(&s.env, 2 * 3_600);
    s.client.finalize(&h);

    assert!(s.client.require_verified(&h, &LOW));
    assert!(!s.client.require_verified(&h, &MEDIUM));
    assert!(!s.client.require_verified(&hash(&s.env, 9), &LOW));

    let amount = 100 * UNIT;
    assert!(s.client.require_verified_for(&h, &s.issuer, &LOW, &amount));
    assert!(!s.client.require_verified_for(&h, &s.issuer, &LOW, &(amount + 1)));
    assert!(!s.client.require_verified_for(&h, &s.challenger, &LOW, &amount));
}

#[test]
fn el_registro_sigue_disponible_pasado_el_umbral_y_el_ttl_se_renueva() {
    let s = setup();
    let h = hash(&s.env, 1);
    let id = s.client.address.clone();
    let record_ttl = || {
        s.env.as_contract(&id, || {
            s.env
                .storage()
                .persistent()
                .get_ttl(&DataKey::Record(h.clone()))
        })
    };
    let instance_ttl = || s.env.as_contract(&id, || s.env.storage().instance().get_ttl());

    submit(&s, &h, MEDIUM, 9_677);
    assert_eq!(record_ttl(), TTL_EXTEND_TO);
    assert_eq!(instance_ttl(), TTL_EXTEND_TO);

    // Pasan 45 días: más que el umbral de renovación (30) y menos que el TTL (60).
    let elapsed = 45 * DAY_IN_LEDGERS;
    s.env.ledger().with_mut(|l| {
        l.sequence_number += elapsed;
        l.timestamp += 45 * DAY;
    });
    assert_eq!(record_ttl(), TTL_EXTEND_TO - elapsed);
    assert_eq!(s.client.get(&h).unwrap().status, Status::Pending);

    // Una escritura renueva el TTL de la instancia del contrato.
    s.client.register_verifier(&Address::generate(&s.env));
    assert_eq!(instance_ttl(), TTL_EXTEND_TO);
}
