import type { BlockfrostConfig } from "./types.ts";

// Centralized configuration for better performance and maintainability
export const BLOCKFROST_CONFIG: BlockfrostConfig = {
  url: "https://cardano-mainnet.blockfrost.io/api/v0",
  apiKey: "mainnetBFLQewPEEXwa74qT0kItFUiPKHA0Tfxl",
  network: "Mainnet",
};

export const DEFAULT_TTL_HOURS = 3;
export const DEFAULT_BATCHER_FEE = 2000000n;
export const DEFAULT_DEPOSIT = 2000000n;

// Wallet configurations
export const WALLET_PATHS = [
  "./wallets/Tostao1101.sk",
  // Add more wallet paths if needed
];

// Contract addresses
export const MINSWAP_ADDRESS = "addr1zxn9efv2f6w82hagxqtn62ju4m293tqvw0uhmdl64ch8uw6j2c79gy9l76sdg0xwhd7r0c0kna0tycz4y5s6mlenh8pq6s3z70";

// Known credentials
export const KNOWN_STAKE_CREDENTIAL = "a8bda3e68eb5a7255baeb8f36fa4e302ba48b69eff5de72e81259d5f";