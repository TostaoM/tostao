/**
 * Optimized logging utility with performance monitoring
 */

export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
}

class Logger {
  private level: LogLevel = LogLevel.INFO;
  private startTimes = new Map<string, number>();

  setLevel(level: LogLevel): void {
    this.level = level;
  }

  private shouldLog(level: LogLevel): boolean {
    return level >= this.level;
  }

  private formatMessage(level: string, message: string, ...args: any[]): string {
    const timestamp = new Date().toISOString();
    return `[${timestamp}] [${level}] ${message}`;
  }

  debug(message: string, ...args: any[]): void {
    if (this.shouldLog(LogLevel.DEBUG)) {
      console.log(this.formatMessage("DEBUG", message), ...args);
    }
  }

  info(message: string, ...args: any[]): void {
    if (this.shouldLog(LogLevel.INFO)) {
      console.log(this.formatMessage("INFO", message), ...args);
    }
  }

  warn(message: string, ...args: any[]): void {
    if (this.shouldLog(LogLevel.WARN)) {
      console.warn(this.formatMessage("WARN", message), ...args);
    }
  }

  error(message: string, error?: Error, ...args: any[]): void {
    if (this.shouldLog(LogLevel.ERROR)) {
      const errorMessage = error ? `${message}: ${error.message}` : message;
      console.error(this.formatMessage("ERROR", errorMessage), ...args);
      if (error?.stack) {
        console.error(error.stack);
      }
    }
  }

  /**
   * Start a performance timer
   */
  startTimer(label: string): void {
    this.startTimes.set(label, performance.now());
    this.debug(`Timer started: ${label}`);
  }

  /**
   * End a performance timer and log the duration
   */
  endTimer(label: string): number {
    const startTime = this.startTimes.get(label);
    if (!startTime) {
      this.warn(`Timer not found: ${label}`);
      return 0;
    }
    
    const duration = performance.now() - startTime;
    this.startTimes.delete(label);
    this.info(`Timer completed: ${label} (${duration.toFixed(2)}ms)`);
    return duration;
  }

  /**
   * Log transaction details with performance metrics
   */
  logTransaction(txHash: string, duration: number, walletPath?: string): void {
    const message = walletPath 
      ? `Transaction from ${walletPath} submitted. TxHash: ${txHash} (${duration.toFixed(2)}ms)`
      : `Transaction submitted. TxHash: ${txHash} (${duration.toFixed(2)}ms)`;
    this.info(message);
  }
}

// Export singleton instance
export const logger = new Logger();

// Set log level based on environment
if (Deno.env.get("DEBUG") === "true") {
  logger.setLevel(LogLevel.DEBUG);
}