// Optimized version of Transaction with metadata with performance improvements
import { Blockfrost, Lucid, Tx } from "https://deno.land/x/lucid@0.10.1/mod.ts";
import { 
  CARDANO_CONFIG, 
  WALLET_PATHS, 
  CONTRACT_ADDRESSES, 
  PerformanceMonitor, 
  withRetry, 
  OptimizedError 
} from "./shared-config.ts";

// Cache for Lucid instances
const lucidCache = new Map<string, Lucid>();

async function getLucidInstance(apiKey: string): Promise<Lucid> {
  const cacheKey = apiKey;
  
  if (lucidCache.has(cacheKey)) {
    return lucidCache.get(cacheKey)!;
  }

  const lucid = await Lucid.new(
    new Blockfrost(CARDANO_CONFIG.BLOCKFROST_URL, apiKey),
    CARDANO_CONFIG.NETWORK,
  );
  
  lucidCache.set(cacheKey, lucid);
  return lucid;
}

// Optimized transaction sending with better error handling and performance
async function sendTransactionFromWalletOptimized(privateKeyPath: string): Promise<string> {
  const monitor = PerformanceMonitor.getInstance();
  const operationId = `wallet_${privateKeyPath.split('/').pop()?.split('.')[0]}`;
  
  monitor.startTimer(`${operationId}_total`);

  try {
    // Initialize Lucid with caching
    monitor.startTimer(`${operationId}_lucid_init`);
    const lucid = await withRetry(
      () => getLucidInstance(CARDANO_CONFIG.API_KEY),
      3,
      1000
    );
    monitor.endTimer(`${operationId}_lucid_init`);

    // Read private key with error handling
    monitor.startTimer(`${operationId}_wallet_setup`);
    const botPrivateKey = await withRetry(
      () => Deno.readTextFile(privateKeyPath),
      2,
      500
    );
    
    lucid.selectWalletFromPrivateKey(botPrivateKey);
    monitor.endTimer(`${operationId}_wallet_setup`);

    // Pre-compute metadata and expiration time
    const metadata = "mamamia";
    const expirationTime = Date.now() + (CARDANO_CONFIG.DEFAULT_TTL_HOURS * 60 * 60 * 1000);

    // Execute transaction with retry logic
    monitor.startTimer(`${operationId}_transaction`);
    const tx: Tx = await withRetry(
      () => lucid.newTx()
        .payToAddress(CONTRACT_ADDRESSES.DESTINATION, { lovelace: 1000000n })
        .attachMetadata(674, metadata)
        .validTo(new Date(expirationTime))
        .complete(),
      3,
      2000
    );

    const signedTx = await withRetry(
      () => tx.sign().complete(),
      2,
      1000
    );

    const txHash = await withRetry(
      () => signedTx.submit(),
      3,
      2000
    );
    
    monitor.endTimer(`${operationId}_transaction`);
    monitor.endTimer(`${operationId}_total`);

    console.log(`✅ Transaction from ${privateKeyPath} submitted. TxHash:`, txHash);
    return txHash;

  } catch (error) {
    monitor.endTimer(`${operationId}_total`);
    
    if (error instanceof OptimizedError) {
      console.error(`❌ Optimized Error [${error.code}] for ${privateKeyPath}:`, error.message);
      if (error.context) {
        console.error("Context:", error.context);
      }
    } else {
      console.error(`❌ Unexpected error for ${privateKeyPath}:`, error);
    }
    
    throw error;
  }
}

// Optimized main function with better concurrency control
async function mainOptimized() {
  const monitor = PerformanceMonitor.getInstance();
  monitor.startTimer('main_total');

  try {
    console.log(`🚀 Starting optimized transaction processing for ${WALLET_PATHS.length} wallets...`);
    
    // Process wallets with controlled concurrency to avoid overwhelming the API
    const BATCH_SIZE = 3; // Process 3 wallets at a time
    const results: (string | Error)[] = [];
    
    for (let i = 0; i < WALLET_PATHS.length; i += BATCH_SIZE) {
      const batch = WALLET_PATHS.slice(i, i + BATCH_SIZE);
      console.log(`📦 Processing batch ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(WALLET_PATHS.length / BATCH_SIZE)}`);
      
      const batchPromises = batch.map(async (walletPath) => {
        try {
          return await sendTransactionFromWalletOptimized(walletPath);
        } catch (error) {
          return error as Error;
        }
      });
      
      const batchResults = await Promise.allSettled(batchPromises);
      
      // Process results
      batchResults.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          if (result.value instanceof Error) {
            results.push(result.value);
          } else {
            results.push(result.value);
          }
        } else {
          results.push(result.reason);
        }
      });
      
      // Add delay between batches to avoid rate limiting
      if (i + BATCH_SIZE < WALLET_PATHS.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
    
    // Summary
    const successful = results.filter(r => typeof r === 'string').length;
    const failed = results.filter(r => r instanceof Error).length;
    
    console.log(`📊 Batch Processing Complete:`);
    console.log(`   ✅ Successful: ${successful}`);
    console.log(`   ❌ Failed: ${failed}`);
    console.log(`   📈 Success Rate: ${((successful / results.length) * 100).toFixed(1)}%`);
    
    monitor.endTimer('main_total');
    
    // Log performance metrics
    const metrics = monitor.getMetrics();
    console.log("📊 Performance Metrics:", Object.fromEntries(metrics));
    
    if (failed > 0) {
      console.log("❌ Some transactions failed. Check logs above for details.");
    }

  } catch (error) {
    monitor.endTimer('main_total');
    console.error("❌ Critical error in main process:", error);
    throw error;
  }
}

// Run the optimized main function
if (import.meta.main) {
  mainOptimized().catch(console.error);
}