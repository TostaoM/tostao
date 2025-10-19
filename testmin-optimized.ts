// Optimized version of testmin with performance improvements
import { Blockfrost, Lucid, Data, Constr } from "https://deno.land/x/lucid@0.8.3/mod.ts";
import { 
  CARDANO_CONFIG, 
  CONTRACT_ADDRESSES, 
  STAKE_CREDENTIAL_HASH, 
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

// Optimized data structure creation with better performance
function createOptimizedDatumMinswap(
  paymentCredentialHash: string,
  stakeCredentialHash: string
) {
  // Pre-compute common structures to avoid repeated object creation
  const senderStakeKey = new Constr(0, [new Constr(0, [new Constr(0, [stakeCredentialHash])])]);
  const senderPubKey = new Constr(0, [new Constr(0, [paymentCredentialHash])]);
  const receiverStakeKey = new Constr(0, [new Constr(0, [new Constr(0, [stakeCredentialHash])])]);
  const receiverPubKey = new Constr(0, [new Constr(0, [paymentCredentialHash])]);

  return Data.to(
    new Constr(0, [
      new Constr(0, [senderPubKey, senderStakeKey]),
      new Constr(0, [receiverPubKey, receiverStakeKey]),
      new Constr(1, []),
      new Constr(0, [
        new Constr(0, ["ddd67bd724cecc1c621006fb2eecb43c8d340b0fbb4c9289a57dc3a9", "47454e5745414c544832"]),
        BigInt(1438)
      ]),
      CARDANO_CONFIG.DEFAULT_BATCHER_FEE,
      CARDANO_CONFIG.DEFAULT_DEPOSIT,
    ])
  );
}

async function performSwapOptimized() {
  const monitor = PerformanceMonitor.getInstance();
  monitor.startTimer('total_minswap_operation');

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
    const DatumMinswap = createOptimizedDatumMinswap(paymentCredentialHash, stakeCredentialHash);
    monitor.endTimer('datum_creation');

    // Define metadata once
    const metaData = { msg: ["Minswap: Swap Exact In Order"] };

    // Execute transaction with retry logic
    monitor.startTimer('transaction_execution');
    const expirationTime = Date.now() + (CARDANO_CONFIG.DEFAULT_TTL_HOURS * 60 * 60 * 1000);
    
    const tx = await withRetry(
      () => lucid.newTx()
        .payToContract(CONTRACT_ADDRESSES.MINSWAP, { asHash: DatumMinswap }, {
          lovelace: 6000000n,
        })
        .attachMetadata(674, metaData)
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
    monitor.endTimer('total_minswap_operation');

    console.log("✅ Transaction submitted successfully. TxHash:", txHash);
    
    // Log performance metrics
    const metrics = monitor.getMetrics();
    console.log("📊 Performance Metrics:", Object.fromEntries(metrics));

  } catch (error) {
    monitor.endTimer('total_minswap_operation');
    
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