import fs from 'fs';
import path from 'path';

/**
 * Logger
 * Simple logging utility with console and file output
 */
export class Logger {
  constructor(name) {
    this.name = name;
    this.logDir = './logs';
    this.ensureLogDir();
  }

  /**
   * Ensure logs directory exists
   */
  ensureLogDir() {
    if (!fs.existsSync(this.logDir)) {
      fs.mkdirSync(this.logDir, { recursive: true });
    }
  }

  /**
   * Get timestamp
   */
  getTimestamp() {
    const now = new Date();
    return now.toISOString();
  }

  /**
   * Format log message
   */
  formatMessage(level, message) {
    return `[${this.getTimestamp()}] [${this.name}] [${level}] ${message}`;
  }

  /**
   * Write to log file
   */
  writeToFile(message) {
    const logFile = path.join(this.logDir, 'spline-mcp-bridge.log');
    fs.appendFileSync(logFile, message + '\n');
  }

  /**
   * Log info message
   */
  info(message) {
    const formatted = this.formatMessage('INFO', message);
    console.log('\x1b[36m%s\x1b[0m', formatted); // Cyan
    this.writeToFile(formatted);
  }

  /**
   * Log warning message
   */
  warn(message) {
    const formatted = this.formatMessage('WARN', message);
    console.warn('\x1b[33m%s\x1b[0m', formatted); // Yellow
    this.writeToFile(formatted);
  }

  /**
   * Log error message
   */
  error(message) {
    const formatted = this.formatMessage('ERROR', message);
    console.error('\x1b[31m%s\x1b[0m', formatted); // Red
    this.writeToFile(formatted);
  }

  /**
   * Log debug message
   */
  debug(message) {
    const formatted = this.formatMessage('DEBUG', message);
    console.log('\x1b[90m%s\x1b[0m', formatted); // Gray
    this.writeToFile(formatted);
  }

  /**
   * Log success message
   */
  success(message) {
    const formatted = this.formatMessage('SUCCESS', message);
    console.log('\x1b[32m%s\x1b[0m', formatted); // Green
    this.writeToFile(formatted);
  }
}
