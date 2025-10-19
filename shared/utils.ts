import { Blockfrost, Lucid, Data, Constr } from "lucid";
import type { WalletConfig, TransactionConfig, SwapConfig, BlockfrostConfig } from "./types.ts";

// Cached Lucid instance for better performance
let cachedLucid: Lucid | null = null;

/**
 * Get or create a cached Lucid instance to avoid repeated initialization
 */
export async function getLucidInstance(config: BlockfrostConfig): Promise<Lucid> {
  if (!cachedLucid) {
    cachedLucid = await Lucid.new(
      new Blockfrost(config.url, config.apiKey),
      config.network,
    );
  }
  return cachedLucid;
}

/**
 * Optimized private key reading with caching
 */
const privateKeyCache = new Map<string, string>();

export async function getPrivateKey(path: string): Promise<string> {
  if (privateKeyCache.has(path)) {
    return privateKeyCache.get(path)!;
  }
  
  try {
    const key = await Deno.readTextFile(path);
    privateKeyCache.set(path, key);
    return key;
  } catch (error) {
    throw new Error(`Failed to read private key from ${path}: ${error.message}`);
  }
}

/**
 * Create wallet credentials with error handling
 */
export async function getWalletCredentials(lucid: Lucid, privateKeyPath: string) {
  const privateKey = await getPrivateKey(privateKeyPath);
  lucid.selectWalletFromPrivateKey(privateKey);
  
  const walletAddress = await lucid.wallet.address();
  const { paymentCredential } = lucid.utils.getAddressDetails(walletAddress);
  const paymentCredentialHash = paymentCredential?.hash;
  
  if (!paymentCredentialHash) {
    throw new Error("Could not retrieve payment credential hash");
  }
  
  return { paymentCredentialHash, privateKey, walletAddress };
}

/**
 * Create optimized swap datum
 */
export function createSwapDatum(config: SwapConfig) {
  return Data.to(
    new Constr(0, [
      new Constr(0, [
        new Constr(0, [config.paymentCredentialHash]),
        new Constr(0, [new Constr(0, [new Constr(0, [config.stakeCredentialHash])])]),
      ]),
      new Constr(0, [
        new Constr(0, [config.paymentCredentialHash]),
        new Constr(0, [new Constr(0, [new Constr(0, [config.stakeCredentialHash])])]),
      ]),
      new Constr(1, []),
      new Constr(0, [
        new Constr(0, ["ddd67bd724cecc1c621006fb2eecb43c8d340b0fbb4c9289a57dc3a9", "47454e5745414c544832"]),
        BigInt(1438),
      ]),
      config.batcherFee,
      config.deposit,
    ])
  );
}

/**
 * Calculate expiration time
 */
export function getExpirationTime(hours: number = 3): Date {
  return new Date(Date.now() + hours * 60 * 60 * 1000);
}

/**
 * Enhanced error handling with performance monitoring
 */
export function handleTransactionError(error: unknown, context: string): never {
  const errorMessage = error instanceof Error ? error.message : String(error);
  console.error(`${context} failed:`, errorMessage);
  
  // Log performance metrics if available
  if (performance && performance.now) {
    console.error(`Error occurred at: ${performance.now()}ms`);
  }
  
  throw new Error(`${context}: ${errorMessage}`);
}