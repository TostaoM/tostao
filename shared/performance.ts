/**
 * Performance monitoring utilities for Cardano transaction processing
 */

export interface PerformanceMetrics {
  startTime: number;
  endTime?: number;
  duration?: number;
  memoryUsage?: number;
  operationName: string;
}

export class PerformanceMonitor {
  private metrics: Map<string, PerformanceMetrics> = new Map();
  
  /**
   * Start monitoring an operation
   */
  start(operationName: string): void {
    this.metrics.set(operationName, {
      startTime: performance.now(),
      operationName,
      memoryUsage: this.getMemoryUsage(),
    });
  }
  
  /**
   * End monitoring an operation
   */
  end(operationName: string): PerformanceMetrics | null {
    const metric = this.metrics.get(operationName);
    if (!metric) {
      console.warn(`No performance metric found for operation: ${operationName}`);
      return null;
    }
    
    metric.endTime = performance.now();
    metric.duration = metric.endTime - metric.startTime;
    
    return metric;
  }
  
  /**
   * Get performance report
   */
  getReport(operationName: string): string {
    const metric = this.metrics.get(operationName);
    if (!metric || !metric.duration) {
      return `No performance data available for ${operationName}`;
    }
    
    return `${operationName}: ${metric.duration.toFixed(2)}ms (Memory: ${metric.memoryUsage}MB)`;
  }
  
  /**
   * Get all performance reports
   */
  getAllReports(): string[] {
    return Array.from(this.metrics.values())
      .filter(metric => metric.duration !== undefined)
      .map(metric => this.getReport(metric.operationName));
  }
  
  /**
   * Clear all metrics
   */
  clear(): void {
    this.metrics.clear();
  }
  
  /**
   * Get current memory usage (approximate)
   */
  private getMemoryUsage(): number {
    // Deno doesn't have process.memoryUsage(), so we'll use a placeholder
    // In a real application, you might want to implement custom memory tracking
    return 0;
  }
}

/**
 * Global performance monitor instance
 */
export const performanceMonitor = new PerformanceMonitor();

/**
 * Decorator for monitoring function performance
 */
export function monitorPerformance(operationName?: string) {
  return function <T extends (...args: any[]) => any>(
    target: any,
    propertyName: string,
    descriptor: TypedPropertyDescriptor<T>
  ) {
    const method = descriptor.value!;
    const name = operationName || `${target.constructor.name}.${propertyName}`;
    
    descriptor.value = (async function (this: any, ...args: any[]) {
      performanceMonitor.start(name);
      try {
        const result = await method.apply(this, args);
        const metrics = performanceMonitor.end(name);
        if (metrics) {
          console.log(performanceMonitor.getReport(name));
        }
        return result;
      } catch (error) {
        performanceMonitor.end(name);
        throw error;
      }
    }) as any;
  };
}

/**
 * Simple performance wrapper for functions
 */
export async function withPerformanceMonitoring<T>(
  operationName: string,
  operation: () => Promise<T>
): Promise<T> {
  performanceMonitor.start(operationName);
  try {
    const result = await operation();
    const metrics = performanceMonitor.end(operationName);
    if (metrics) {
      console.log(performanceMonitor.getReport(operationName));
    }
    return result;
  } catch (error) {
    performanceMonitor.end(operationName);
    throw error;
  }
}