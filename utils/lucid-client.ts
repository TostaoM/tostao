import { Blockfrost, Lucid } from "lucid";

// Cache for Lucid instances to avoid repeated initialization
const lucidCache = new Map<string, Lucid>();

// Configuration with environment variables
const config = {
  blockfrostUrl: Deno.env.get("BLOCKFROST_URL") || "https://cardano-mainnet.blockfrost.io/api/v0",
  blockfrostApiKey: Deno.env.get("BLOCKFROST_API_KEY") || "mainnetBFLQewPEEXwa74qT0kItFUiPKHA0Tfxl",
  network: (Deno.env.get("NETWORK") || "Mainnet") as "Mainnet" | "Preprod" | "Preview",
};

/**
 * Get or create a cached Lucid instance
 * This improves performance by reusing connections
 */
export async function getLucidInstance(): Promise<Lucid> {
  const cacheKey = `${config.network}-${config.blockfrostApiKey}`;
  
  if (lucidCache.has(cacheKey)) {
    return lucidCache.get(cacheKey)!;
  }

  const lucid = await Lucid.new(
    new Blockfrost(config.blockfrostUrl, config.blockfrostApiKey),
    config.network,
  );

  lucidCache.set(cacheKey, lucid);
  return lucid;
}

/**
 * Retry logic wrapper for network operations
 * Improves reliability by automatically retrying failed operations
 */
export async function withRetry<T>(
  operation: () => Promise<T>,
  maxRetries = 3,
  delayMs = 1000,
): Promise<T> {
  let lastError: Error;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error as Error;
      console.warn(`Attempt ${attempt + 1} failed: ${error.message}`);
      
      if (attempt < maxRetries - 1) {
        // Exponential backoff
        const delay = delayMs * Math.pow(2, attempt);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError!;
}

/**
 * Load private key with caching
 * Reduces file I/O operations
 */
const privateKeyCache = new Map<string, string>();

export async function loadPrivateKey(filePath: string): Promise<string> {
  if (privateKeyCache.has(filePath)) {
    return privateKeyCache.get(filePath)!;
  }

  const privateKey = await Deno.readTextFile(filePath);
  privateKeyCache.set(filePath, privateKey);
  return privateKey;
}

/**
 * Create a wallet from a private key file with caching
 */
export async function createWallet(privateKeyPath: string): Promise<Lucid> {
  const lucid = await getLucidInstance();
  const privateKey = await loadPrivateKey(privateKeyPath);
  lucid.selectWalletFromPrivateKey(privateKey);
  return lucid;
}

/**
 * Get wallet credentials (payment and stake)
 */
export async function getWalletCredentials(lucid: Lucid): Promise<{
  paymentCredentialHash: string | undefined;
  stakeCredentialHash: string | undefined;
}> {
  const walletAddress = await lucid.wallet.address();
  const { paymentCredential, stakeCredential } = lucid.utils.getAddressDetails(walletAddress);
  
  return {
    paymentCredentialHash: paymentCredential?.hash,
    stakeCredentialHash: stakeCredential?.hash,
  };
}

/**
 * Clear all caches (useful for testing or memory management)
 */
export function clearCaches(): void {
  lucidCache.clear();
  privateKeyCache.clear();
}
