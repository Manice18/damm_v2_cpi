use anchor_lang::prelude::*;
use anchor_spl::{
    token_2022::Token2022,
    token_interface::{Mint, TokenAccount, TokenInterface},
};

// Meteora DAMM v2 program ID
pub const METEORA_DAMM_V2_PROGRAM_ID: Pubkey =
    pubkey!("cpamdpZCGKUy5JxQXB4dcpGPiikHawvSWAd6mEn1sGG");

// Pool authority from the IDL
pub const POOL_AUTHORITY: Pubkey = pubkey!("HLnpSz9h2S4hiLQ43rnSD9XkcUThA7B8hQMKmDaiTLcC");

#[derive(AnchorSerialize, AnchorDeserialize, Clone)]
pub struct InitializePoolParameters {
    pub liquidity: u128,
    pub sqrt_price: u128,
    pub activation_point: Option<u64>,
}

#[derive(Accounts)]
pub struct CreatePool<'info> {
    #[account(mut)]
    pub creator: Signer<'info>,

    #[account(mut)]
    pub payer: Signer<'info>,

    /// CHECK: Position NFT mint, will be validated by Meteora program
    #[account(mut)]
    pub position_nft_mint: Signer<'info>,

    /// CHECK: Will be created by Meteora program
    #[account(mut)]
    pub position_nft_account: UncheckedAccount<'info>,

    /// CHECK: Config account for the pool
    pub config: UncheckedAccount<'info>,

    /// CHECK: Pool authority from Meteora
    #[account(address = POOL_AUTHORITY)]
    pub pool_authority: UncheckedAccount<'info>,

    /// CHECK: Pool account to be initialized
    #[account(mut)]
    pub pool: UncheckedAccount<'info>,

    /// CHECK: Position account derived from position_nft_mint
    #[account(mut)]
    pub position: UncheckedAccount<'info>,

    pub token_a_mint: InterfaceAccount<'info, Mint>,
    pub token_b_mint: InterfaceAccount<'info, Mint>,

    /// CHECK: Token A vault, will be created by Meteora
    #[account(mut)]
    pub token_a_vault: UncheckedAccount<'info>,

    /// CHECK: Token B vault, will be created by Meteora
    #[account(mut)]
    pub token_b_vault: UncheckedAccount<'info>,

    #[account(mut)]
    pub payer_token_a: InterfaceAccount<'info, TokenAccount>,

    #[account(mut)]
    pub payer_token_b: InterfaceAccount<'info, TokenAccount>,

    pub token_a_program: Interface<'info, TokenInterface>,
    pub token_b_program: Interface<'info, TokenInterface>,

    pub token_2022_program: Program<'info, Token2022>,

    /// CHECK: Event authority PDA
    pub event_authority: UncheckedAccount<'info>,

    /// CHECK: Meteora DAMM v2 program
    #[account(address = METEORA_DAMM_V2_PROGRAM_ID)]
    pub meteora_program: UncheckedAccount<'info>,

    pub system_program: Program<'info, System>,
}

impl<'info> CreatePool<'info> {
    pub fn create_pool(&mut self, params: InitializePoolParameters) -> Result<()> {
        // Create the CPI instruction for initialize_pool
        let ix = anchor_lang::solana_program::instruction::Instruction {
            program_id: self.meteora_program.key(),
            accounts: vec![
                AccountMeta::new_readonly(self.creator.key(), false),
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
                    pubkey: self.payer.key(),
                    is_signer: true,
                    is_writable: true,
                },
                AccountMeta::new_readonly(self.config.key(), false),
                AccountMeta::new_readonly(self.pool_authority.key(), false),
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
                AccountMeta::new_readonly(self.token_a_mint.key(), false),
                AccountMeta::new_readonly(self.token_b_mint.key(), false),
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
                AccountMeta {
                    pubkey: self.payer_token_a.key(),
                    is_signer: false,
                    is_writable: true,
                },
                AccountMeta {
                    pubkey: self.payer_token_b.key(),
                    is_signer: false,
                    is_writable: true,
                },
                AccountMeta::new_readonly(self.token_a_program.key(), false),
                AccountMeta::new_readonly(self.token_b_program.key(), false),
                AccountMeta::new_readonly(self.token_2022_program.key(), false),
                AccountMeta::new_readonly(self.system_program.key(), false),
                AccountMeta::new_readonly(self.event_authority.key(), false),
                AccountMeta::new_readonly(self.meteora_program.key(), false),
            ],
            data: {
                let mut data = vec![95, 180, 10, 172, 84, 174, 232, 40]; // initialize_pool discriminator
                data.extend_from_slice(&params.try_to_vec().unwrap());
                data
            },
        };

        let accounts = vec![
            self.creator.to_account_info(),
            self.position_nft_mint.to_account_info(),
            self.position_nft_account.to_account_info(),
            self.payer.to_account_info(),
            self.config.to_account_info(),
            self.pool_authority.to_account_info(),
            self.pool.to_account_info(),
            self.position.to_account_info(),
            self.token_a_mint.to_account_info(),
            self.token_b_mint.to_account_info(),
            self.token_a_vault.to_account_info(),
            self.token_b_vault.to_account_info(),
            self.payer_token_a.to_account_info(),
            self.payer_token_b.to_account_info(),
            self.token_a_program.to_account_info(),
            self.token_b_program.to_account_info(),
            self.token_2022_program.to_account_info(),
            self.system_program.to_account_info(),
            self.event_authority.to_account_info(),
            self.meteora_program.to_account_info(),
        ];

        anchor_lang::solana_program::program::invoke(&ix, &accounts)?;

        msg!("Pool created successfully");
        msg!("Pool: {}", self.pool.key());
        msg!("Token A Mint: {}", self.token_a_mint.key());
        msg!("Token B Mint: {}", self.token_b_mint.key());

        Ok(())
    }
}

pub fn handle_create_pool(
    ctx: Context<CreatePool>,
    liquidity: u128,
    sqrt_price: u128,
    activation_point: Option<u64>,
) -> Result<()> {
    let params = InitializePoolParameters {
        liquidity,
        sqrt_price,
        activation_point,
    };

    ctx.accounts.create_pool(params)
}
