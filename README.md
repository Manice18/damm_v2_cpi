# Simple Demonstration to CPI into Meteora DAMM_V2

### Setup for testing Locally

1. **Clone and Install Dependencies**

   ```bash
   git clone <your-repo-url>
   cd damm_v2cpi
   yarn install
   ```

2. **Generate Keypairs**

   ```bash
   anchor keys sync
   ```

3. **Start Local Validator**

   ```bash
   yarn run start-validator
   ```

4. **Build and Deploy**
   ```bash
   anchor build
   anchor deploy --provider.cluster http://localhost:8899
   ```

\*Config used [8CNy9goNQNLM4wtgRw528tUQGMKD3vSuFRZY2gLGLLvF](https://docs.meteora.ag/developer-guide/guides/damm-v2/pool-fee-configs#view-all-public-config-key-addresses-mainnet)

### Testing

Run the following commands in sequence:

1.  Create Pool

```bash
anchor run create-pool
```

Creates a new Meteora DAMM v2 pool with:

- Token A and Token B mints
- Initial liquidity provision
- Conservative sqrt price ratio

2.  Create Position

```bash
anchor run create-position
```

**Note:** Update the pool address in `tests/create-position.ts` with the pool ID from step 1.

3.  Claim Fees

```bash
anchor run claim-fees
```

**Note:** Update the position and pool addresses in `tests/claim-fees.ts` accordingly.
