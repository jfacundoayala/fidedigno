//! Canilla de PEN de prueba, solo para Testnet.
//!
//! Es el admin del Stellar Asset Contract de un PEN de prueba (un asset
//! clásico, como el PEN de Anclap en mainnet). Cualquiera puede pedir una
//! cantidad fija para probar la garantía. No existe en mainnet: allí el PEN
//! se deposita por SEP-24 en el ancla.

#![no_std]

use soroban_sdk::{contract, contractimpl, contracttype, token::StellarAssetClient, Address, Env};

/// 10.000 PEN con 7 decimales.
pub const MONTO: i128 = 10_000 * 10_000_000;

#[contracttype]
enum DataKey {
    Token,
}

#[contract]
pub struct PenPrueba;

#[contractimpl]
impl PenPrueba {
    pub fn __constructor(env: Env, token: Address) {
        env.storage().instance().set(&DataKey::Token, &token);
    }

    /// Acredita 10.000 PEN de prueba a `a`. La cuenta tiene que tener la
    /// línea de confianza del PEN.
    pub fn pedir(env: Env, a: Address) -> i128 {
        a.require_auth();
        let token: Address = env.storage().instance().get(&DataKey::Token).unwrap();
        StellarAssetClient::new(&env, &token).mint(&a, &MONTO);
        MONTO
    }

    pub fn token(env: Env) -> Address {
        env.storage().instance().get(&DataKey::Token).unwrap()
    }
}

#[cfg(test)]
mod test {
    use super::*;
    use soroban_sdk::{testutils::Address as _, token::TokenClient};

    #[test]
    fn la_canilla_acredita_pen() {
        let env = Env::default();
        env.mock_all_auths();
        let emisor = Address::generate(&env);
        let sac = env.register_stellar_asset_contract_v2(emisor);
        let canilla = env.register(PenPrueba, (sac.address(),));
        StellarAssetClient::new(&env, &sac.address()).set_admin(&canilla);

        let quien = Address::generate(&env);
        PenPruebaClient::new(&env, &canilla).pedir(&quien);
        assert_eq!(TokenClient::new(&env, &sac.address()).balance(&quien), MONTO);
    }
}
