import { Blockfrost, Lucid } from "lucid";

// Configuration constants
export const BLOCKFROST_CONFIG = {
  url: "https://cardano-mainnet.blockfrost.io/api/v0",
  apiKey: "mainnetBFLQewPEEXwa74qT0kItFUiPKHA0Tfxl",
  network: "Mainnet" as const,
} as const;

// Singleton Lucid instance for connection pooling
let lucidInstance: Lucid | null = null;

/**
 * Get or create a Lucid instance with connection pooling
 * This reduces API connection overhead and improves performance
 */
export async function getLucidInstance(): Promise<Lucid> {
  if (!lucidInstance) {
    lucidInstance = await Lucid.new(
      new Blockfrost(BLOCKFROST_CONFIG.url, BLOCKFROST_CONFIG.apiKey),
      BLOCKFROST_CONFIG.network,
    );
  }
  return lucidInstance;
}

/**
 * Reset the Lucid instance (useful for testing or reconnection)
 */
export function resetLucidInstance(): void {
  lucidInstance = null;
}

/**
 * Get wallet credentials from address
 */
export async function getWalletCredentials(lucid: Lucid) {
  const walletAddress = await lucid.wallet.address();
  const { paymentCredential } = lucid.utils.getAddressDetails(walletAddress);
  const paymentCredentialHash = paymentCredential?.hash;
  
  return {
    walletAddress,
    paymentCredentialHash,
  };
}