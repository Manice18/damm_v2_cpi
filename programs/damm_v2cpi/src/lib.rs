use anchor_lang::prelude::*;

mod instructions;

use instructions::*;

declare_id!("DQkmMyRSsgN7kdZtgGJw2vXnvhytDTwp3jpyadWgA4kF");

#[program]
pub mod damm_v2cpi {
    use super::*;

    pub fn create_pool(
        ctx: Context<CreatePool>,
        liquidity: u128,
        sqrt_price: u128,
        activation_point: Option<u64>,
    ) -> Result<()> {
        handle_create_pool(ctx, liquidity, sqrt_price, activation_point)?;
        Ok(())
    }

    pub fn create_position(ctx: Context<CreatePosition>) -> Result<()> {
        handle_create_position(ctx)?;
        Ok(())
    }

    pub fn claim_position_fee(ctx: Context<ClaimPositionFee>) -> Result<()> {
        handle_claim_position_fee(ctx)?;
        Ok(())
    }
}
