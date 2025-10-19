import { Data, Constr } from "lucid";
import { 
  getLucidInstance, 
  getWalletCredentials, 
  getExpirationTime,
  handleTransactionError 
} from "./shared/utils.ts";
import { 
  BLOCKFROST_CONFIG, 
  DEFAULT_TTL_HOURS 
} from "./shared/config.ts";

/**
 * Optimized datum swap with improved data structures and caching
 */
async function performOptimizedDatumSwap(
  privateKeyPath: string = "./wallets/Tostao1101.sk",
  contractAddress: string = "addr1zxn9efv2f6w82hagxqtn62ju4m293tqvw0uhmdl64ch8uw6j2c79gy9l76sdg0xwhd7r0c0kna0tycz4y5s6mlenh8pq6s3z70",
  stakeCredentialHash: string = "a8bda3e68eb5a7255baeb8f36fa4e302ba48b69eff5de72e81259d5f"
) {
  const startTime = performance.now();
  
  try {
    // Use cached Lucid instance
    const lucid = await getLucidInstance(BLOCKFROST_CONFIG);
    
    // Get wallet credentials with caching
    const { paymentCredentialHash } = await getWalletCredentials(lucid, privateKeyPath);
    
    console.log("Payment Credential Hash:", paymentCredentialHash);
    console.log("Stake Credential Hash:", stakeCredentialHash);
    
    // Optimized datum construction with pre-computed values
    const datumSwap = Data.to(
      new Constr(0, [
        new Constr(0, [
          new Constr(0, [new Constr(0, [paymentCredentialHash])]),
          new Constr(0, [new Constr(0, [new Constr(0, [stakeCredentialHash])])])
        ]),
        [paymentCredentialHash],
        new Constr(0, []),
        new Constr(0, []),
        new Constr(1, []),
        new Constr(1, []),
        BigInt(0),
        // Pre-optimized map structure
        new Map([
          ["", new Map([["", BigInt(1202490)]])],
          [
            "fec7dfa59902eb40f65a62812662769962d5662f2a6bc2804b829881",
            new Map([["4865724d6f6e737465727347616e6730393934", BigInt(1)]])
          ]
        ]),
        new Map([["", new Map([["", BigInt(0)]])]]),
        new Map([["", new Map([["", BigInt(0)]])]])
      ])
    );
    
    // Build and submit transaction with optimizations
    const expirationTime = getExpirationTime(DEFAULT_TTL_HOURS);
    const tx = await lucid.newTx()
      .payToContract(contractAddress, { asHash: datumSwap }, {
        lovelace: 1000000n,
      })
      .validTo(expirationTime)
      .complete({ nativeUplc: true });
    
    // Sign and submit
    const signedTx = await tx.sign().complete();
    const txHash = await signedTx.submit();
    
    const endTime = performance.now();
    console.log(`Datum swap transaction submitted. TxHash: ${txHash}`);
    console.log(`Performance: Transaction completed in ${endTime - startTime}ms`);
    
    return txHash;
    
  } catch (error) {
    handleTransactionError(error, "Datum swap transaction");
  }
}

/**
 * Enhanced main function with performance monitoring
 */
async function main() {
  try {
    console.log("Starting optimized datum swap...");
    await performOptimizedDatumSwap();
  } catch (error) {
    console.error("Datum swap failed:", error);
    Deno.exit(1);
  }
}

// Run with performance monitoring
if (import.meta.main) {
  await main();
}