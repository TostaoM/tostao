import { Lucid } from "lucid";
import { logger } from "./logger.ts";

/**
 * Optimized wallet utilities with error handling and performance monitoring
 */

export interface WalletConfig {
  privateKeyPath: string;
  stakeCredentialHash?: string;
}

/**
 * Load and select wallet with optimized error handling
 */
export async function loadWallet(
  lucid: Lucid, 
  privateKeyPath: string
): Promise<void> {
  try {
    logger.startTimer(`load-wallet-${privateKeyPath}`);
    
    // Use Deno.readTextFile with proper error handling
    const privateKey = await Deno.readTextFile(privateKeyPath);
    await lucid.selectWalletFromPrivateKey(privateKey);
    
    logger.endTimer(`load-wallet-${privateKeyPath}`);
    logger.debug(`Wallet loaded successfully: ${privateKeyPath}`);
  } catch (error) {
    logger.error(`Failed to load wallet: ${privateKeyPath}`, error as Error);
    throw new Error(`Wallet loading failed: ${(error as Error).message}`);
  }
}

/**
 * Get wallet credentials with caching
 */
const credentialCache = new Map<string, { paymentCredentialHash: string; walletAddress: string }>();

export async function getWalletCredentials(
  lucid: Lucid, 
  privateKeyPath: string
): Promise<{ paymentCredentialHash: string; walletAddress: string }> {
  // Check cache first
  if (credentialCache.has(privateKeyPath)) {
    logger.debug(`Using cached credentials for: ${privateKeyPath}`);
    return credentialCache.get(privateKeyPath)!;
  }

  try {
    logger.startTimer(`get-credentials-${privateKeyPath}`);
    
    const walletAddress = await lucid.wallet.address();
    const { paymentCredential } = lucid.utils.getAddressDetails(walletAddress);
    const paymentCredentialHash = paymentCredential?.hash;

    if (!paymentCredentialHash) {
      throw new Error("Could not retrieve paymentCredential hash");
    }

    const credentials = { paymentCredentialHash, walletAddress };
    
    // Cache the credentials
    credentialCache.set(privateKeyPath, credentials);
    
    logger.endTimer(`get-credentials-${privateKeyPath}`);
    logger.debug(`Credentials retrieved for: ${privateKeyPath}`);
    
    return credentials;
  } catch (error) {
    logger.error(`Failed to get wallet credentials: ${privateKeyPath}`, error as Error);
    throw error;
  }
}

/**
 * Clear credential cache (useful for testing or when wallets change)
 */
export function clearCredentialCache(): void {
  credentialCache.clear();
  logger.debug("Credential cache cleared");
}