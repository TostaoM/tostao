// Shared configuration and utilities for Cardano transaction scripts
// This reduces bundle size by centralizing common functionality

export const CARDANO_CONFIG = {
  BLOCKFROST_URL: "https://cardano-mainnet.blockfrost.io/api/v0",
  API_KEY: "mainnetBFLQewPEEXwa74qT0kItFUiPKHA0Tfxl",
  NETWORK: "Mainnet" as const,
  DEFAULT_TTL_HOURS: 3,
  DEFAULT_BATCHER_FEE: 2000000n,
  DEFAULT_DEPOSIT: 2000000n,
} as const;

export const WALLET_PATHS = [
  "./wallets/Tostao1101.sk",
] as const;

export const CONTRACT_ADDRESSES = {
  MINSWAP: "addr1zxn9efv2f6w82hagxqtn62ju4m293tqvw0uhmdl64ch8uw6j2c79gy9l76sdg0xwhd7r0c0kna0tycz4y5s6mlenh8pq6s3z70",
  DESTINATION: "addr1qycvq797prl6m39p3y287xcu2j05tnnhusrcyf7aq3nl3y2hlpx5nss4msg5e3zhwd6rh2qxkeh6zjmnna8yt69qkurqvk0qtm",
} as const;

export const STAKE_CREDENTIAL_HASH = "a8bda3e68eb5a7255baeb8f36fa4e302ba48b69eff5de72e81259d5f";

// Performance monitoring utilities
export class PerformanceMonitor {
  private static instance: PerformanceMonitor;
  private metrics: Map<string, number> = new Map();

  static getInstance(): PerformanceMonitor {
    if (!PerformanceMonitor.instance) {
      PerformanceMonitor.instance = new PerformanceMonitor();
    }
    return PerformanceMonitor.instance;
  }

  startTimer(label: string): void {
    this.metrics.set(`${label}_start`, performance.now());
  }

  endTimer(label: string): number {
    const startTime = this.metrics.get(`${label}_start`);
    if (!startTime) {
      console.warn(`Timer ${label} was not started`);
      return 0;
    }
    const duration = performance.now() - startTime;
    this.metrics.set(`${label}_duration`, duration);
    console.log(`⏱️ ${label} took ${duration.toFixed(2)}ms`);
    return duration;
  }

  getMetrics(): Map<string, number> {
    return new Map(this.metrics);
  }
}

// Error handling utilities
export class OptimizedError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly retryable: boolean = false,
    public readonly context?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'OptimizedError';
  }
}

// Retry mechanism for failed operations
export async function withRetry<T>(
  operation: () => Promise<T>,
  maxRetries: number = 3,
  delayMs: number = 1000
): Promise<T> {
  let lastError: Error;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error as Error;
      
      if (attempt === maxRetries) {
        throw new OptimizedError(
          `Operation failed after ${maxRetries} attempts: ${lastError.message}`,
          'MAX_RETRIES_EXCEEDED',
          false,
          { attempts: maxRetries, lastError: lastError.message }
        );
      }
      
      console.warn(`Attempt ${attempt} failed, retrying in ${delayMs}ms...`, lastError.message);
      await new Promise(resolve => setTimeout(resolve, delayMs * attempt));
    }
  }
  
  throw lastError!;
}