// Optimized version of datum test with performance improvements
import { Blockfrost, Lucid, Data, Constr } from "https://deno.land/x/lucid@0.8.3/mod.ts";
import { CARDANO_CONFIG, STAKE_CREDENTIAL_HASH, PerformanceMonitor, withRetry, OptimizedError } from "./shared-config.ts";

// Cache for Lucid instances to avoid repeated initialization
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

// Optimized data structure creation
function createOptimizedDatumSwap(
  paymentCredentialHash: string,
  stakeCredentialHash: string
) {
  return Data.to(
    new Constr(0, [
      new Constr(0, [
        new Constr(0, [new Constr(0, [paymentCredentialHash])]), // pubKey Of Sender Wallet
        new Constr(0, [new Constr(0, [new Constr(0, [stakeCredentialHash])])]) // StakeKey Of Sender Wallet
      ]),
      [paymentCredentialHash], // pubKey Of Receiver Wallet
      new Constr(0, []),
      new Constr(0, []),
      new Constr(1, []),
      new Constr(1, []),
      BigInt(0),
      new Map([
        ["", new Map([["", BigInt(1202490)]])],
        [
          "fec7dfa59902eb40f65a62812662769962d5662f2a6bc2804b829881",
          new Map([["4865724d6f6e737465727347616e6730393934", BigInt(1)]])
        ]
      ]),
      new Map([["", new Map([["", BigInt(0)]])]]),
      new Map([["", new Map([["", BigInt(0)]])]]),
    ])
  );
}

async function performSwapOptimized() {
  const monitor = PerformanceMonitor.getInstance();
  monitor.startTimer('total_swap_operation');

  try {
    // Initialize Lucid with caching
    monitor.startTimer('lucid_initialization');
    const lucid = await withRetry(
      () => getLucidInstance(CARDANO_CONFIG.API_KEY),
      3,
      1000
    );
    monitor.endTimer('lucid_initialization');

    // Read private key with error handling
    monitor.startTimer('wallet_setup');
    const botPrivateKeyFilePath = "./wallets/Tostao1101.sk";
    const botPrivateKey = await withRetry(
      () => Deno.readTextFile(botPrivateKeyFilePath),
      2,
      500
    );
    
    const wallet = await lucid.selectWalletFromPrivateKey(botPrivateKey);
    monitor.endTimer('wallet_setup');

    // Get wallet details with validation
    monitor.startTimer('wallet_details');
    const walletAddress = await lucid.wallet.address();
    const { paymentCredential } = lucid.utils.getAddressDetails(walletAddress);
    const paymentCredentialHash = paymentCredential?.hash;

    if (!paymentCredentialHash) {
      throw new OptimizedError(
        "Could not retrieve paymentCredential hash",
        'MISSING_PAYMENT_CREDENTIAL',
        false,
        { walletAddress }
      );
    }

    const stakeCredentialHash = STAKE_CREDENTIAL_HASH;
    monitor.endTimer('wallet_details');

    console.log("Payment Credential Hash:", paymentCredentialHash);
    console.log("Stake Credential Hash:", stakeCredentialHash);

    // Create optimized datum
    monitor.startTimer('datum_creation');
    const Datumswap = createOptimizedDatumSwap(paymentCredentialHash, stakeCredentialHash);
    monitor.endTimer('datum_creation');

    // Execute transaction with retry logic
    monitor.startTimer('transaction_execution');
    const expirationTime = Date.now() + (CARDANO_CONFIG.DEFAULT_TTL_HOURS * 60 * 60 * 1000);
    
    const tx = await withRetry(
      () => lucid.newTx()
        .payToContract("YOUR_CONTRACT_ADDRESS", { asHash: Datumswap }, {
          lovelace: 1000000n,
        })
        .validTo(new Date(expirationTime))
        .complete({ nativeUplc: true }),
      3,
      2000
    );

    const signedTx = await withRetry(
      () => tx.sign(botPrivateKey).complete(),
      2,
      1000
    );

    const txHash = await withRetry(
      () => signedTx.submit(),
      3,
      2000
    );
    
    monitor.endTimer('transaction_execution');
    monitor.endTimer('total_swap_operation');

    console.log("✅ Transaction submitted successfully. TxHash:", txHash);
    
    // Log performance metrics
    const metrics = monitor.getMetrics();
    console.log("📊 Performance Metrics:", Object.fromEntries(metrics));

  } catch (error) {
    monitor.endTimer('total_swap_operation');
    
    if (error instanceof OptimizedError) {
      console.error(`❌ Optimized Error [${error.code}]:`, error.message);
      if (error.context) {
        console.error("Context:", error.context);
      }
    } else {
      console.error("❌ Unexpected error:", error);
    }
    
    throw error;
  }
}

// Run the optimized function
if (import.meta.main) {
  performSwapOptimized().catch(console.error);
}