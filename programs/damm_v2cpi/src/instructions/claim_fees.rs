use anchor_lang::prelude::*;
use anchor_spl::{
    associated_token::AssociatedToken,
    token_2022::Token2022,
    token_interface::{Mint, TokenAccount, TokenInterface},
};

// Meteora DAMM v2 program ID
pub const METEORA_DAMM_V2_PROGRAM_ID: Pubkey =
    pubkey!("cpamdpZCGKUy5JxQXB4dcpGPiikHawvSWAd6mEn1sGG");

// Pool authority from the IDL
pub const POOL_AUTHORITY: Pubkey = pubkey!("HLnpSz9h2S4hiLQ43rnSD9XkcUThA7B8hQMKmDaiTLcC");

#[derive(Accounts)]
pub struct ClaimPositionFee<'info> {
    /// CHECK: Pool authority from Meteora
    #[account(address = POOL_AUTHORITY)]
    pub pool_authority: UncheckedAccount<'info>,

    /// CHECK: Pool account
    pub pool: UncheckedAccount<'info>,

    /// CHECK: Position account
    #[account(mut)]
    pub position: UncheckedAccount<'info>,

    #[account(mut)]
    pub token_a_account: InterfaceAccount<'info, TokenAccount>,

    #[account(mut)]
    pub token_b_account: InterfaceAccount<'info, TokenAccount>,

    /// CHECK: Token A vault
    #[account(mut)]
    pub token_a_vault: UncheckedAccount<'info>,

    /// CHECK: Token B vault
    #[account(mut)]
    pub token_b_vault: UncheckedAccount<'info>,

    pub token_a_mint: InterfaceAccount<'info, Mint>,
    pub token_b_mint: InterfaceAccount<'info, Mint>,

    /// CHECK: Position NFT account
    pub position_nft_account: UncheckedAccount<'info>,

    pub owner: Signer<'info>,

    pub token_a_program: Interface<'info, TokenInterface>,
    pub token_b_program: Interface<'info, TokenInterface>,

    /// CHECK: Event authority PDA
    pub event_authority: UncheckedAccount<'info>,

    /// CHECK: Meteora DAMM v2 program
    #[account(address = METEORA_DAMM_V2_PROGRAM_ID)]
    pub meteora_program: UncheckedAccount<'info>,
}

impl<'info> ClaimPositionFee<'info> {
    pub fn claim_position_fee(&mut self) -> Result<()> {
        // Create the CPI instruction for claim_position_fee
        let ix = anchor_lang::solana_program::instruction::Instruction {
            program_id: self.meteora_program.key(),
            accounts: vec![
                AccountMeta::new_readonly(self.pool_authority.key(), false),
                AccountMeta::new_readonly(self.pool.key(), false),
                AccountMeta {
                    pubkey: self.position.key(),
                    is_signer: false,
                    is_writable: true,
                },
                AccountMeta {
                    pubkey: self.token_a_account.key(),
                    is_signer: false,
                    is_writable: true,
                },
                AccountMeta {
                    pubkey: self.token_b_account.key(),
                    is_signer: false,
                    is_writable: true,
                },
                AccountMeta {
                    pubkey: self.token_a_vault.key(),
                    is_signer: false,
                    is_writable: true,
                },
                AccountMeta {
                    pubkey: self.token_b_vault.key(),
                    is_signer: false,
                    is_writable: true,
                },
                AccountMeta::new_readonly(self.token_a_mint.key(), false),
                AccountMeta::new_readonly(self.token_b_mint.key(), false),
                AccountMeta::new_readonly(self.position_nft_account.key(), false),
                AccountMeta {
                    pubkey: self.owner.key(),
                    is_signer: true,
                    is_writable: true,
                },
                AccountMeta::new_readonly(self.token_a_program.key(), false),
                AccountMeta::new_readonly(self.token_b_program.key(), false),
                AccountMeta::new_readonly(self.event_authority.key(), false),
                AccountMeta::new_readonly(self.meteora_program.key(), false),
            ],
            data: vec![180, 38, 154, 17, 133, 33, 162, 211], // claim_position_fee discriminator
        };

        let accounts = vec![
            self.pool_authority.to_account_info(),
            self.pool.to_account_info(),
            self.position.to_account_info(),
            self.token_a_account.to_account_info(),
            self.token_b_account.to_account_info(),
            self.token_a_vault.to_account_info(),
            self.token_b_vault.to_account_info(),
            self.token_a_mint.to_account_info(),
            self.token_b_mint.to_account_info(),
            self.position_nft_account.to_account_info(),
            self.owner.to_account_info(),
            self.token_a_program.to_account_info(),
            self.token_b_program.to_account_info(),
            self.event_authority.to_account_info(),
            self.meteora_program.to_account_info(),
        ];

        anchor_lang::solana_program::program::invoke(&ix, &accounts)?;

        msg!("Position fees claimed successfully");
        msg!("Position: {}", self.position.key());
        msg!("Owner: {}", self.owner.key());

        Ok(())
    }
}

pub fn handle_claim_position_fee(ctx: Context<ClaimPositionFee>) -> Result<()> {
    ctx.accounts.claim_position_fee()
}
