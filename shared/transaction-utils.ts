import { Lucid, Tx } from "lucid";
import { logger } from "./logger.ts";

/**
 * Optimized transaction utilities with performance monitoring
 */

export interface TransactionConfig {
  recipientAddress: string;
  amount: bigint;
  metadata?: any;
  metadataLabel?: number;
  ttlHours?: number;
}

/**
 * Create and submit a transaction with optimized error handling and performance monitoring
 */
export async function createAndSubmitTransaction(
  lucid: Lucid,
  config: TransactionConfig,
  walletPath?: string
): Promise<string> {
  const startTime = performance.now();
  
  try {
    logger.startTimer(`create-tx-${walletPath || 'unknown'}`);
    
    const ttlHours = config.ttlHours || 3;
    const expirationTime = Date.now() + ttlHours * 3600 * 1000;
    
    // Build transaction
    let tx = lucid.newTx()
      .payToAddress(config.recipientAddress, { lovelace: config.amount })
      .validTo(new Date(expirationTime));

    // Add metadata if provided
    if (config.metadata && config.metadataLabel) {
      tx = tx.attachMetadata(config.metadataLabel, config.metadata);
    }

    // Complete transaction
    const completedTx = await tx.complete();
    
    logger.endTimer(`create-tx-${walletPath || 'unknown'}`);
    
    // Sign and submit
    logger.startTimer(`sign-submit-tx-${walletPath || 'unknown'}`);
    const signedTx = await completedTx.sign().complete();
    const txHash = await signedTx.submit();
    logger.endTimer(`sign-submit-tx-${walletPath || 'unknown'}`);
    
    const totalDuration = performance.now() - startTime;
    logger.logTransaction(txHash, totalDuration, walletPath);
    
    return txHash;
  } catch (error) {
    const duration = performance.now() - startTime;
    logger.error(
      `Transaction failed${walletPath ? ` from ${walletPath}` : ''} (${duration.toFixed(2)}ms)`,
      error as Error
    );
    throw error;
  }
}

/**
 * Create a contract transaction with datum
 */
export async function createContractTransaction(
  lucid: Lucid,
  contractAddress: string,
  datum: string,
  amount: bigint,
  config: Omit<TransactionConfig, 'recipientAddress' | 'amount'> = {}
): Promise<string> {
  const startTime = performance.now();
  
  try {
    logger.startTimer('create-contract-tx');
    
    const ttlHours = config.ttlHours || 3;
    const expirationTime = Date.now() + ttlHours * 3600 * 1000;
    
    let tx = lucid.newTx()
      .payToContract(contractAddress, { asHash: datum }, { lovelace: amount })
      .validTo(new Date(expirationTime));

    if (config.metadata && config.metadataLabel) {
      tx = tx.attachMetadata(config.metadataLabel, config.metadata);
    }

    const completedTx = await tx.complete({ nativeUplc: true });
    
    logger.endTimer('create-contract-tx');
    
    logger.startTimer('sign-submit-contract-tx');
    const signedTx = await completedTx.sign().complete();
    const txHash = await signedTx.submit();
    logger.endTimer('sign-submit-contract-tx');
    
    const totalDuration = performance.now() - startTime;
    logger.logTransaction(txHash, totalDuration);
    
    return txHash;
  } catch (error) {
    const duration = performance.now() - startTime;
    logger.error(`Contract transaction failed (${duration.toFixed(2)}ms)`, error as Error);
    throw error;
  }
}