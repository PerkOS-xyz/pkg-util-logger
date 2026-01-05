/**
 * @perkos/util-logger
 *
 * Structured logging utility for x402 protocol services.
 * Provides environment-aware logging with JSON output for production
 * and readable output for development.
 */

export type LogLevel = "info" | "warn" | "error" | "debug";

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  [key: string]: unknown;
}

export interface LoggerOptions {
  /** Force development mode output (readable format) */
  isDev?: boolean;
  /** Minimum log level to output */
  minLevel?: LogLevel;
  /** Custom log handler */
  handler?: (entry: LogEntry) => void;
}

const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

export class Logger {
  private isDev: boolean;
  private minLevel: LogLevel;
  private handler?: (entry: LogEntry) => void;

  constructor(options: LoggerOptions = {}) {
    this.isDev = options.isDev ?? (typeof process !== "undefined" && process.env?.NODE_ENV === "development");
    this.minLevel = options.minLevel ?? "info";
    this.handler = options.handler;
  }

  private shouldLog(level: LogLevel): boolean {
    return LOG_LEVELS[level] >= LOG_LEVELS[this.minLevel];
  }

  private log(level: LogLevel, message: string, meta?: Record<string, unknown>): void {
    if (!this.shouldLog(level)) return;

    const timestamp = new Date().toISOString();
    const logEntry: LogEntry = {
      timestamp,
      level,
      message,
      ...(meta && { ...meta }),
    };

    if (this.handler) {
      this.handler(logEntry);
      return;
    }

    if (this.isDev) {
      const metaStr = meta ? ` ${JSON.stringify(meta)}` : "";
      console.log(`[${timestamp}] [${level.toUpperCase()}] ${message}${metaStr}`);
    } else {
      console.log(JSON.stringify(logEntry));
    }
  }

  info(message: string, meta?: Record<string, unknown>): void {
    this.log("info", message, meta);
  }

  warn(message: string, meta?: Record<string, unknown>): void {
    this.log("warn", message, meta);
  }

  error(message: string, meta?: Record<string, unknown>): void {
    this.log("error", message, meta);
  }

  debug(message: string, meta?: Record<string, unknown>): void {
    this.log("debug", message, meta);
  }

  /**
   * Create a child logger with additional context
   */
  child(context: Record<string, unknown>): Logger {
    const parent = this;
    const childLogger = new Logger({
      isDev: this.isDev,
      minLevel: this.minLevel,
    });

    // Override log method to include context
    const originalLog = childLogger["log"].bind(childLogger);
    childLogger["log"] = (level: LogLevel, message: string, meta?: Record<string, unknown>) => {
      originalLog(level, message, { ...context, ...meta });
    };

    return childLogger;
  }
}

/** Default logger instance */
export const logger = new Logger();

/** Create a new logger with custom options */
export function createLogger(options: LoggerOptions): Logger {
  return new Logger(options);
}
