import { Data, Constr } from "lucid";
import { 
  getLucidInstance, 
  getWalletCredentials, 
  createSwapDatum, 
  getExpirationTime,
  handleTransactionError 
} from "./shared/utils.ts";
import { 
  BLOCKFROST_CONFIG, 
  MINSWAP_ADDRESS, 
  KNOWN_STAKE_CREDENTIAL,
  DEFAULT_BATCHER_FEE,
  DEFAULT_DEPOSIT,
  DEFAULT_TTL_HOURS 
} from "./shared/config.ts";
import type { SwapConfig } from "./shared/types.ts";

/**
 * Optimized swap function with improved performance and error handling
 */
async function performOptimizedSwap(privateKeyPath: string = "./wallets/Tostao1101.sk") {
  const startTime = performance.now();
  
  try {
    // Use cached Lucid instance
    const lucid = await getLucidInstance(BLOCKFROST_CONFIG);
    
    // Get wallet credentials with caching
    const { paymentCredentialHash, privateKey } = await getWalletCredentials(
      lucid, 
      privateKeyPath
    );
    
    console.log("Payment Credential Hash:", paymentCredentialHash);
    console.log("Stake Credential Hash:", KNOWN_STAKE_CREDENTIAL);
    
    // Create swap configuration
    const swapConfig: SwapConfig = {
      paymentCredentialHash,
      stakeCredentialHash: KNOWN_STAKE_CREDENTIAL,
      contractAddress: MINSWAP_ADDRESS,
      amount: 6000000n,
      batcherFee: DEFAULT_BATCHER_FEE,
      deposit: DEFAULT_DEPOSIT,
    };
    
    // Create optimized datum
    const swapDatum = createSwapDatum(swapConfig);
    
    // Transaction metadata
    const metaData = { msg: ["Minswap: Swap Exact In Order"] };
    
    // Build and submit transaction
    const expirationTime = getExpirationTime(DEFAULT_TTL_HOURS);
    const tx = await lucid.newTx()
      .payToContract(MINSWAP_ADDRESS, { asHash: swapDatum }, {
        lovelace: swapConfig.amount,
      })
      .attachMetadata(674, metaData)
      .validTo(expirationTime)
      .complete({ nativeUplc: true });
    
    // Sign and submit
    const signedTx = await tx.sign().complete();
    const txHash = await signedTx.submit();
    
    const endTime = performance.now();
    console.log(`Transaction submitted successfully. TxHash: ${txHash}`);
    console.log(`Performance: Transaction completed in ${endTime - startTime}ms`);
    
    return txHash;
    
  } catch (error) {
    handleTransactionError(error, "Swap transaction");
  }
}

// Enhanced main function with better error handling
async function main() {
  try {
    await performOptimizedSwap();
  } catch (error) {
    console.error("Application failed:", error);
    Deno.exit(1);
  }
}

// Run with performance monitoring
if (import.meta.main) {
  await main();
}