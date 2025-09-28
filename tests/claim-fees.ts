import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import {
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  TransactionMessage,
  VersionedTransaction,
} from "@solana/web3.js";
import { getKeypairFromFile } from "@solana-developers/helpers";
import {
  createAssociatedTokenAccount,
  TOKEN_PROGRAM_ID,
} from "@solana/spl-token";
import { DammV2cpi } from "../target/types/damm_v2cpi";

// Meteora DAMM v2 constants
const METEORA_DAMM_V2_PROGRAM = new PublicKey(
  "cpamdpZCGKUy5JxQXB4dcpGPiikHawvSWAd6mEn1sGG"
);
const POOL_AUTHORITY = new PublicKey(
  "HLnpSz9h2S4hiLQ43rnSD9XkcUThA7B8hQMKmDaiTLcC"
);

// Seeds from Meteora IDL
const POSITION_NFT_ACCOUNT_SEED = Buffer.from("position_nft_account");
const TOKEN_VAULT_SEED = Buffer.from("token_vault");
const EVENT_AUTHORITY_SEED = Buffer.from("__event_authority");

describe("Create Meteora Customizable Pool", () => {
  let program = anchor.workspace.DammV2cpi as Program<DammV2cpi>;
  let provider: anchor.AnchorProvider;
  let connection: anchor.web3.Connection;

  let creator: Keypair;
  let payer: Keypair;
  let tokenAMint: PublicKey;
  let tokenBMint: PublicKey;

  before(async () => {
    provider = anchor.AnchorProvider.env();
    anchor.setProvider(provider);
    connection = provider.connection;
    program = new anchor.Program(program.idl, provider);

    // Load or create keypairs
    creator = await getKeypairFromFile("./keys/creator_key.json");
    payer = await getKeypairFromFile("./keys/payer_key.json");
  });

  it("Claim Position Fee", async () => {
    // This test assumes a pool and position already exist with accumulated fees
    // Replace these values with create-position tests
    const existingPool = new PublicKey(
      "2Hd6Mgy6DwFectEC7357Xt3pBUds6Z5XvgmJY5V3UuLc"
    );
    const existingPosition = new PublicKey(
      "3W8XWQHCwbeEF4oeqju1eyXRzLSBtGeM8U4hRjB1BFCs"
    );
    const existingPositionNftMint = new PublicKey(
      "58yzXitT2mwnPerLmTznY3iAd6kBGZWoSZgrGiqpGxKM"
    );

    // Tokens used
    tokenAMint = new PublicKey("47pYcKcYMsSoCgGYDe9etZCNUTxeSFgEN3JGo7RAsnhM");
    tokenBMint = new PublicKey("62YjVf4bqM3JpDzph3UPsvB48wc7n6d4bQ9vwytwuTD7");

    // Derive position NFT account
    const [positionNftAccount] = PublicKey.findProgramAddressSync(
      [POSITION_NFT_ACCOUNT_SEED, existingPositionNftMint.toBuffer()],
      METEORA_DAMM_V2_PROGRAM
    );

    // Derive token vaults (assuming you know the token mints from pool creation)
    const [tokenAVault] = PublicKey.findProgramAddressSync(
      [TOKEN_VAULT_SEED, tokenAMint.toBuffer(), existingPool.toBuffer()],
      METEORA_DAMM_V2_PROGRAM
    );

    const [tokenBVault] = PublicKey.findProgramAddressSync(
      [TOKEN_VAULT_SEED, tokenBMint.toBuffer(), existingPool.toBuffer()],
      METEORA_DAMM_V2_PROGRAM
    );

    const [eventAuthority] = PublicKey.findProgramAddressSync(
      [EVENT_AUTHORITY_SEED],
      METEORA_DAMM_V2_PROGRAM
    );

    // Get or create user token accounts for receiving fees
    const userTokenA = await createAssociatedTokenAccount(
      connection,
      creator,
      tokenAMint,
      creator.publicKey
    );

    const userTokenB = await createAssociatedTokenAccount(
      connection,
      creator,
      tokenBMint,
      creator.publicKey
    );

    console.log("=== CLAIM POSITION FEE ACCOUNTS ===");
    console.log("poolAuthority:", POOL_AUTHORITY.toBase58());
    console.log("pool:", existingPool.toBase58());
    console.log("position:", existingPosition.toBase58());
    console.log("tokenAAccount:", userTokenA.toBase58());
    console.log("tokenBAccount:", userTokenB.toBase58());
    console.log("tokenAVault:", tokenAVault.toBase58());
    console.log("tokenBVault:", tokenBVault.toBase58());
    console.log("tokenAMint:", tokenAMint.toBase58());
    console.log("tokenBMint:", tokenBMint.toBase58());
    console.log("positionNftAccount:", positionNftAccount.toBase58());
    console.log("owner:", creator.publicKey.toBase58());

    // Get token balances before claiming fees
    const tokenABalanceBefore = await connection.getTokenAccountBalance(
      userTokenA
    );
    const tokenBBalanceBefore = await connection.getTokenAccountBalance(
      userTokenB
    );

    console.log("Token A balance before:", tokenABalanceBefore.value.uiAmount);
    console.log("Token B balance before:", tokenBBalanceBefore.value.uiAmount);

    // Create the instruction
    const ix = await program.methods
      .claimPositionFee()
      .accountsStrict({
        poolAuthority: POOL_AUTHORITY,
        pool: existingPool,
        position: existingPosition,
        tokenAAccount: userTokenA,
        tokenBAccount: userTokenB,
        tokenAVault: tokenAVault,
        tokenBVault: tokenBVault,
        tokenAMint: tokenAMint,
        tokenBMint: tokenBMint,
        positionNftAccount: positionNftAccount,
        owner: creator.publicKey,
        tokenAProgram: TOKEN_PROGRAM_ID,
        tokenBProgram: TOKEN_PROGRAM_ID,
        eventAuthority,
        meteoraProgram: METEORA_DAMM_V2_PROGRAM,
      })
      .instruction();

    // Create and send transaction
    const latestBlockHash = await connection.getLatestBlockhash();
    const message = new TransactionMessage({
      instructions: [ix],
      payerKey: creator.publicKey,
      recentBlockhash: latestBlockHash.blockhash,
    }).compileToV0Message();

    const tx = new VersionedTransaction(message);
    tx.sign([creator]);

    try {
      const signature = await connection.sendTransaction(tx);
      await provider.connection.confirmTransaction({
        blockhash: latestBlockHash.blockhash,
        lastValidBlockHeight: latestBlockHash.lastValidBlockHeight,
        signature,
      });

      console.log("Claim Position Fee Signature:", signature);

      // Get token balances after claiming fees
      const tokenABalanceAfter = await connection.getTokenAccountBalance(
        userTokenA
      );
      const tokenBBalanceAfter = await connection.getTokenAccountBalance(
        userTokenB
      );

      console.log("Token A balance after:", tokenABalanceAfter.value.uiAmount);
      console.log("Token B balance after:", tokenBBalanceAfter.value.uiAmount);

      // Calculate fees claimed
      const tokenAFeesClaimed =
        (tokenABalanceAfter.value.uiAmount || 0) -
        (tokenABalanceBefore.value.uiAmount || 0);
      const tokenBFeesClaimed =
        (tokenBBalanceAfter.value.uiAmount || 0) -
        (tokenBBalanceBefore.value.uiAmount || 0);

      console.log("Token A fees claimed:", tokenAFeesClaimed);
      console.log("Token B fees claimed:", tokenBFeesClaimed);

      if (tokenAFeesClaimed > 0 || tokenBFeesClaimed > 0) {
        console.log("Position fees claimed successfully!");
      } else {
        console.log(
          "No fees to claim (position may not have accumulated fees yet)"
        );
      }
    } catch (error) {
      console.error("Error claiming position fees:", error);
      // Note: This might fail if the position doesn't have any accumulated fees
      // or if the position doesn't exist yet
      throw error;
    }
  });
});
