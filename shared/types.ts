// Shared types for better type safety and performance
export interface WalletConfig {
  privateKeyPath: string;
  address?: string;
}

export interface TransactionConfig {
  amount: bigint;
  recipient: string;
  metadata?: string | Record<string, unknown>;
  ttlHours?: number;
}

export interface SwapConfig {
  paymentCredentialHash: string;
  stakeCredentialHash: string;
  contractAddress: string;
  amount: bigint;
  batcherFee: bigint;
  deposit: bigint;
}

export interface BlockfrostConfig {
  url: string;
  apiKey: string;
  network: "Mainnet" | "Testnet";
}