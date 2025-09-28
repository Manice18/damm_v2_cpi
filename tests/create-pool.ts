import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import {
  Keypair,
  PublicKey,
  SystemProgram,
  TransactionMessage,
  VersionedTransaction,
} from "@solana/web3.js";
import { getKeypairFromFile } from "@solana-developers/helpers";
import {
  createMint,
  createAssociatedTokenAccount,
  mintTo,
  TOKEN_PROGRAM_ID,
  TOKEN_2022_PROGRAM_ID,
} from "@solana/spl-token";
import { BN } from "bn.js";
import { DammV2cpi } from "../target/types/damm_v2cpi";

// Meteora DAMM v2 constants
const METEORA_DAMM_V2_PROGRAM = new PublicKey(
  "cpamdpZCGKUy5JxQXB4dcpGPiikHawvSWAd6mEn1sGG"
);
const POOL_AUTHORITY = new PublicKey(
  "HLnpSz9h2S4hiLQ43rnSD9XkcUThA7B8hQMKmDaiTLcC"
);

// Seeds from Meteora IDL
const POSITION_SEED = Buffer.from("position");
const POSITION_NFT_ACCOUNT_SEED = Buffer.from("position_nft_account");
const TOKEN_VAULT_SEED = Buffer.from("token_vault");
const EVENT_AUTHORITY_SEED = Buffer.from("__event_authority");

describe("Create Meteora Pool", () => {
  let program = anchor.workspace.DammV2cpi as Program<DammV2cpi>;
  let provider: anchor.AnchorProvider;
  let connection: anchor.web3.Connection;

  let creator: Keypair;
  let payer: Keypair;
  let tokenAMint: PublicKey;
  let tokenBMint: PublicKey;
  let positionNftMint: Keypair;

  before(async () => {
    provider = anchor.AnchorProvider.env();
    anchor.setProvider(provider);
    connection = provider.connection;
    program = new anchor.Program(program.idl, provider);

    // Load or create keypairs
    creator = await getKeypairFromFile("./keys/creator_key.json"); // crD5TZtDdmwZjwz9j9cjveXDj9zugzWn6ZLCgYfTtBo
    payer = await getKeypairFromFile("./keys/payer_key.json"); // py133GHyRJktubdSqs9ybNzhmyWG8rUXBnnFH5CGXQo

    // Create position NFT mint keypair
    positionNftMint = Keypair.generate();

    // Airdrop SOL to accounts if needed
    // await connection.requestAirdrop(creator.publicKey, 2 * LAMPORTS_PER_SOL);
    // await connection.requestAirdrop(payer.publicKey, 2 * LAMPORTS_PER_SOL);
    // await new Promise((resolve) => setTimeout(resolve, 12000));
  });

  it("Create Meteora Pool", async () => {
    tokenAMint = await createMint(
      connection,
      payer,
      payer.publicKey,
      payer.publicKey,
      6, // decimals
      undefined,
      undefined,
      TOKEN_PROGRAM_ID
    );

    tokenBMint = await createMint(
      connection,
      payer,
      payer.publicKey,
      payer.publicKey,
      6, // decimals
      undefined,
      undefined,
      TOKEN_PROGRAM_ID
    );

    console.log("Token A Mint:", tokenAMint.toBase58());
    console.log("Token B Mint:", tokenBMint.toBase58());

    // Create token accounts for payer
    const payerTokenA = await createAssociatedTokenAccount(
      connection,
      payer,
      tokenAMint,
      payer.publicKey
    );

    const payerTokenB = await createAssociatedTokenAccount(
      connection,
      payer,
      tokenBMint,
      payer.publicKey
    );

    // Mint tokens to payer accounts
    await mintTo(
      connection,
      payer,
      tokenAMint,
      payerTokenA,
      payer.publicKey,
      1000000 * Math.pow(10, 6) // 1M tokens
    );

    await mintTo(
      connection,
      payer,
      tokenBMint,
      payerTokenB,
      payer.publicKey,
      1000000 * Math.pow(10, 6) // 1M tokens
    );

    // Derive necessary PDAs
    // const [config] = PublicKey.findProgramAddressSync(
    //   [CONFIG_SEED, new BN(0).toArrayLike(Buffer, "le", 8)], // assuming config index 0
    //   METEORA_DAMM_V2_PROGRAM
    // );
    const config = new PublicKey(
      "8CNy9goNQNLM4wtgRw528tUQGMKD3vSuFRZY2gLGLLvF"
    );

    const [position] = PublicKey.findProgramAddressSync(
      [POSITION_SEED, positionNftMint.publicKey.toBuffer()],
      METEORA_DAMM_V2_PROGRAM
    );

    const [positionNftAccount] = PublicKey.findProgramAddressSync(
      [POSITION_NFT_ACCOUNT_SEED, positionNftMint.publicKey.toBuffer()],
      METEORA_DAMM_V2_PROGRAM
    );

    const [eventAuthority] = PublicKey.findProgramAddressSync(
      [EVENT_AUTHORITY_SEED],
      METEORA_DAMM_V2_PROGRAM
    );

    // Derive pool PDA based on token mints and config
    const [pool] = PublicKey.findProgramAddressSync(
      [
        Buffer.from("pool"),
        config.toBuffer(),
        getFirstKey(tokenAMint, tokenBMint),
        getSecondKey(tokenAMint, tokenBMint),
      ],
      METEORA_DAMM_V2_PROGRAM
    );

    // Derive token vaults
    const [tokenAVault] = PublicKey.findProgramAddressSync(
      [TOKEN_VAULT_SEED, tokenAMint.toBuffer(), pool.toBuffer()],
      METEORA_DAMM_V2_PROGRAM
    );

    const [tokenBVault] = PublicKey.findProgramAddressSync(
      [TOKEN_VAULT_SEED, tokenBMint.toBuffer(), pool.toBuffer()],
      METEORA_DAMM_V2_PROGRAM
    );

    console.log("=== METEORA CREATE POOL ACCOUNTS ===");
    console.log("creator:", creator.publicKey.toBase58());
    console.log("payer:", payer.publicKey.toBase58());
    console.log("positionNftMint:", positionNftMint.publicKey.toBase58());
    console.log("positionNftAccount:", positionNftAccount.toBase58());
    console.log("config:", config.toBase58());
    console.log("poolAuthority:", POOL_AUTHORITY.toBase58());
    console.log("pool:", pool.toBase58());
    console.log("position:", position.toBase58());
    console.log("tokenAVault:", tokenAVault.toBase58());
    console.log("tokenBVault:", tokenBVault.toBase58());
    console.log("payerTokenA:", payerTokenA.toBase58());
    console.log("payerTokenB:", payerTokenB.toBase58());
    console.log("eventAuthority:", eventAuthority.toBase58());

    // Pool parameters
    const liquidity = new BN("100000"); // 100K tokens liquidity (smaller amount)
    // Use a very conservative sqrt price based on typical AMM ranges
    // This should be well within the min/max price constraints
    const sqrtPrice = new BN("4295128740"); // Much smaller, conservative sqrt price
    const activationPoint = null; // No activation point

    // Create the instruction
    const ix = await program.methods
      .createPool(liquidity, sqrtPrice, activationPoint)
      .accountsStrict({
        creator: creator.publicKey,
        payer: payer.publicKey,
        positionNftMint: positionNftMint.publicKey,
        positionNftAccount,
        config,
        poolAuthority: POOL_AUTHORITY,
        pool: pool,
        position,
        tokenAMint,
        tokenBMint,
        tokenAVault,
        tokenBVault,
        payerTokenA,
        payerTokenB,
        tokenAProgram: TOKEN_PROGRAM_ID,
        tokenBProgram: TOKEN_PROGRAM_ID,
        token2022Program: TOKEN_2022_PROGRAM_ID,
        eventAuthority,
        meteoraProgram: METEORA_DAMM_V2_PROGRAM,
        systemProgram: SystemProgram.programId,
      })
      .instruction();

    // Create and send transaction
    const latestBlockHash = await connection.getLatestBlockhash();
    const message = new TransactionMessage({
      instructions: [ix],
      payerKey: payer.publicKey,
      recentBlockhash: latestBlockHash.blockhash,
    }).compileToV0Message();

    const tx = new VersionedTransaction(message);
    tx.sign([payer, creator, positionNftMint]);

    try {
      const signature = await connection.sendTransaction(tx);
      await provider.connection.confirmTransaction({
        blockhash: latestBlockHash.blockhash,
        lastValidBlockHeight: latestBlockHash.lastValidBlockHeight,
        signature,
      });

      console.log("Create Pool Signature:", signature);

      // Verify pool was created
      const poolAccount = await connection.getAccountInfo(pool);
      if (poolAccount) {
        console.log("Pool created successfully!");
        console.log("Pool data length:", poolAccount.data.length);
      } else {
        throw new Error("Pool account not found after creation");
      }
    } catch (error) {
      console.error("Error creating pool:", error);
      throw error;
    }
  });

  // Helper function to calculate sqrt price in Q128 format
  function calculateSqrtPrice(priceRatio: number): anchor.BN {
    // Price ratio is tokenB/tokenA
    // sqrt_price = sqrt(price) * 2^128
    const sqrt = Math.sqrt(priceRatio);
    const q128 = sqrt * Math.pow(2, 128);
    return new BN(q128.toString());
  }
});

export function getSecondKey(key1: PublicKey, key2: PublicKey) {
  const buf1 = key1.toBuffer();
  const buf2 = key2.toBuffer();
  // Buf1 > buf2
  if (Buffer.compare(buf1, buf2) === 1) {
    return buf2;
  }
  return buf1;
}

export function getFirstKey(key1: PublicKey, key2: PublicKey) {
  const buf1 = key1.toBuffer();
  const buf2 = key2.toBuffer();
  // Buf1 > buf2
  if (Buffer.compare(buf1, buf2) === 1) {
    return buf1;
  }
  return buf2;
}
