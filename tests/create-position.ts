import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import {
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  TransactionMessage,
  VersionedTransaction,
} from "@solana/web3.js";
import { getKeypairFromFile } from "@solana-developers/helpers";
import { TOKEN_2022_PROGRAM_ID } from "@solana/spl-token";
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
const EVENT_AUTHORITY_SEED = Buffer.from("__event_authority");

describe("Create Meteora Customizable Pool", () => {
  let program = anchor.workspace.DammV2cpi as Program<DammV2cpi>;
  let provider: anchor.AnchorProvider;
  let connection: anchor.web3.Connection;

  let creator: Keypair;
  let payer: Keypair;

  before(async () => {
    provider = anchor.AnchorProvider.env();
    anchor.setProvider(provider);
    connection = provider.connection;
    program = new anchor.Program(program.idl, provider);

    // Load or create keypairs
    creator = await getKeypairFromFile("./keys/creator_key.json");
    payer = await getKeypairFromFile("./keys/payer_key.json");
  });

  it("Create Position", async () => {
    // This test assumes a pool already exists
    // Replace these values with create-pool tests
    const existingPool = new PublicKey(
      "2Hd6Mgy6DwFectEC7357Xt3pBUds6Z5XvgmJY5V3UuLc"
    );

    // Create a new position NFT mint keypair
    const newPositionNftMint = Keypair.generate();

    // Derive position PDA
    const [position] = PublicKey.findProgramAddressSync(
      [POSITION_SEED, newPositionNftMint.publicKey.toBuffer()],
      METEORA_DAMM_V2_PROGRAM
    );

    const [positionNftAccount] = PublicKey.findProgramAddressSync(
      [POSITION_NFT_ACCOUNT_SEED, newPositionNftMint.publicKey.toBuffer()],
      METEORA_DAMM_V2_PROGRAM
    );

    const [eventAuthority] = PublicKey.findProgramAddressSync(
      [EVENT_AUTHORITY_SEED],
      METEORA_DAMM_V2_PROGRAM
    );

    console.log("=== CREATE POSITION ACCOUNTS ===");
    console.log("owner:", creator.publicKey.toBase58());
    console.log("positionNftMint:", newPositionNftMint.publicKey.toBase58());
    console.log("positionNftAccount:", positionNftAccount.toBase58());
    console.log("pool:", existingPool.toBase58());
    console.log("position:", position.toBase58());
    console.log("poolAuthority:", POOL_AUTHORITY.toBase58());
    console.log("payer:", payer.publicKey.toBase58());

    // Create the instruction
    const ix = await program.methods
      .createPosition()
      .accountsStrict({
        owner: creator.publicKey,
        positionNftMint: newPositionNftMint.publicKey,
        positionNftAccount,
        pool: existingPool,
        position,
        poolAuthority: POOL_AUTHORITY,
        payer: payer.publicKey,
        tokenProgram: TOKEN_2022_PROGRAM_ID,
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
    tx.sign([payer, newPositionNftMint]);

    try {
      const signature = await connection.sendTransaction(tx);
      await provider.connection.confirmTransaction({
        blockhash: latestBlockHash.blockhash,
        lastValidBlockHeight: latestBlockHash.lastValidBlockHeight,
        signature,
      });

      console.log("Create Position Signature:", signature);

      // Verify position was created
      const positionAccount = await connection.getAccountInfo(position);
      if (positionAccount) {
        console.log("Position created successfully!");
        console.log("Position data length:", positionAccount.data.length);
      } else {
        throw new Error("Position account not found after creation");
      }
    } catch (error) {
      console.error("Error creating position:", error);
      throw error;
    }
  });
});
