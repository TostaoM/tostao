import { Tx } from "lucid";
import { 
  getLucidInstance, 
  getWalletCredentials, 
  getExpirationTime,
  handleTransactionError 
} from "./shared/utils.ts";
import { 
  BLOCKFROST_CONFIG, 
  WALLET_PATHS, 
  DEFAULT_TTL_HOURS 
} from "./shared/config.ts";
import type { TransactionConfig } from "./shared/types.ts";

/**
 * Optimized transaction sender with connection pooling and caching
 */
async function sendOptimizedTransaction(
  privateKeyPath: string, 
  config: TransactionConfig
): Promise<string> {
  const startTime = performance.now();
  
  try {
    // Use cached Lucid instance
    const lucid = await getLucidInstance(BLOCKFROST_CONFIG);
    
    // Get wallet credentials with caching
    const { privateKey } = await getWalletCredentials(lucid, privateKeyPath);
    
    // Build transaction with optimized parameters
    const expirationTime = getExpirationTime(config.ttlHours || DEFAULT_TTL_HOURS);
    const tx: Tx = await lucid.newTx()
      .payToAddress(config.recipient, { lovelace: config.amount })
      .attachMetadata(674, config.metadata || "optimized-transaction")
      .validTo(expirationTime)
      .complete();
    
    // Sign and submit
    const signedTx = await tx.sign().complete();
    const txHash = await signedTx.submit();
    
    const endTime = performance.now();
    console.log(`Transaction from ${privateKeyPath} submitted. TxHash: ${txHash}`);
    console.log(`Performance: Transaction completed in ${endTime - startTime}ms`);
    
    return txHash;
    
  } catch (error) {
    handleTransactionError(error, `Transaction from ${privateKeyPath}`);
  }
}

/**
 * Batch transaction processing with concurrency control
 */
async function processBatchTransactions(
  wallets: string[] = WALLET_PATHS,
  maxConcurrency: number = 3
): Promise<string[]> {
  const defaultConfig: TransactionConfig = {
    amount: 1000000n,
    recipient: "addr1qycvq797prl6m39p3y287xcu2j05tnnhusrcyf7aq3nl3y2hlpx5nss4msg5e3zhwd6rh2qxkeh6zjmnna8yt69qkurqvk0qtm",
    metadata: "batch-transaction",
    ttlHours: DEFAULT_TTL_HOURS,
  };
  
  const results: string[] = [];
  
  // Process wallets in batches to avoid overwhelming the network
  for (let i = 0; i < wallets.length; i += maxConcurrency) {
    const batch = wallets.slice(i, i + maxConcurrency);
    const batchPromises = batch.map(wallet => 
      sendOptimizedTransaction(wallet, defaultConfig)
    );
    
    try {
      const batchResults = await Promise.all(batchPromises);
      results.push(...batchResults);
      
      // Small delay between batches to be respectful to the network
      if (i + maxConcurrency < wallets.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    } catch (error) {
      console.error(`Batch ${i / maxConcurrency + 1} failed:`, error);
      // Continue with next batch instead of failing completely
    }
  }
  
  return results;
}

/**
 * Enhanced main function with performance monitoring
 */
async function main() {
  const startTime = performance.now();
  
  try {
    console.log("Starting optimized batch transaction processing...");
    const results = await processBatchTransactions();
    
    const endTime = performance.now();
    console.log(`\nBatch processing completed successfully!`);
    console.log(`Processed ${results.length} transactions`);
    console.log(`Total execution time: ${endTime - startTime}ms`);
    console.log(`Average time per transaction: ${(endTime - startTime) / results.length}ms`);
    
  } catch (error) {
    console.error("Batch processing failed:", error);
    Deno.exit(1);
  }
}

// Run with performance monitoring
if (import.meta.main) {
  await main();
}