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
pub struct CreatePosition<'info> {
    /// CHECK: Owner of the position
    pub owner: UncheckedAccount<'info>,

    /// CHECK: Position NFT mint, will be validated by Meteora program
    #[account(mut)]
    pub position_nft_mint: Signer<'info>,

    /// CHECK: Will be created by Meteora program
    #[account(mut)]
    pub position_nft_account: UncheckedAccount<'info>,

    /// CHECK: Pool account
    #[account(mut)]
    pub pool: UncheckedAccount<'info>,

    /// CHECK: Position account derived from position_nft_mint
    #[account(mut)]
    pub position: UncheckedAccount<'info>,

    /// CHECK: Pool authority from Meteora
    #[account(address = POOL_AUTHORITY)]
    pub pool_authority: UncheckedAccount<'info>,

    #[account(mut)]
    pub payer: Signer<'info>,

    /// CHECK: Token 2022 program
    #[account(address = anchor_spl::token_2022::ID)]
    pub token_program: UncheckedAccount<'info>,

    pub system_program: Program<'info, System>,

    /// CHECK: Event authority PDA
    pub event_authority: UncheckedAccount<'info>,

    /// CHECK: Meteora DAMM v2 program
    #[account(address = METEORA_DAMM_V2_PROGRAM_ID)]
    pub meteora_program: UncheckedAccount<'info>,
}

impl<'info> CreatePosition<'info> {
    pub fn create_position(&mut self) -> Result<()> {
        // Create the CPI instruction for create_position
        let ix = anchor_lang::solana_program::instruction::Instruction {
            program_id: self.meteora_program.key(),
            accounts: vec![
                AccountMeta::new_readonly(self.owner.key(), false),
                AccountMeta {
                    pubkey: self.position_nft_mint.key(),
                    is_signer: true,
                    is_writable: true,
                },
                AccountMeta {
                    pubkey: self.position_nft_account.key(),
                    is_signer: false,
                    is_writable: true,
                },
                AccountMeta {
                    pubkey: self.pool.key(),
                    is_signer: false,
                    is_writable: true,
                },
                AccountMeta {
                    pubkey: self.position.key(),
                    is_signer: false,
                    is_writable: true,
                },
                AccountMeta::new_readonly(self.pool_authority.key(), false),
                AccountMeta {
                    pubkey: self.payer.key(),
                    is_signer: true,
                    is_writable: true,
                },
                AccountMeta::new_readonly(self.token_program.key(), false),
                AccountMeta::new_readonly(self.system_program.key(), false),
                AccountMeta::new_readonly(self.event_authority.key(), false),
                AccountMeta::new_readonly(self.meteora_program.key(), false),
            ],
            data: vec![48, 215, 197, 153, 96, 203, 180, 133], // create_position discriminator
        };

        let accounts = vec![
            self.owner.to_account_info(),
            self.position_nft_mint.to_account_info(),
            self.position_nft_account.to_account_info(),
            self.pool.to_account_info(),
            self.position.to_account_info(),
            self.pool_authority.to_account_info(),
            self.payer.to_account_info(),
            self.token_program.to_account_info(),
            self.system_program.to_account_info(),
            self.event_authority.to_account_info(),
            self.meteora_program.to_account_info(),
        ];

        anchor_lang::solana_program::program::invoke(&ix, &accounts)?;

        msg!("Position created successfully");
        msg!("Position: {}", self.position.key());
        msg!("Position NFT Mint: {}", self.position_nft_mint.key());

        Ok(())
    }
}
pub fn handle_create_position(ctx: Context<CreatePosition>) -> Result<()> {
    ctx.accounts.create_position()
}
