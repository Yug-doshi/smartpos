/**
 * Custom Error Response Class
 * Extends the native Error class with an HTTP status code property.
 * Used throughout the app to throw structured errors that the
 * errorHandler middleware can catch and format consistently.
 */
class ErrorResponse extends Error {
  /**
   * @param {string} message - Human-readable error message
   * @param {number} statusCode - HTTP status code (e.g. 400, 404, 500)
   */
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;

    // Capture the stack trace, excluding the constructor call from it
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = ErrorResponse;
