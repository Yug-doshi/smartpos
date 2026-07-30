/**
 * Global Error Handler Middleware
 * Catches all errors thrown in route handlers and middleware.
 * Normalizes Mongoose-specific errors (CastError, duplicate key, validation)
 * into consistent JSON responses.
 */
const ErrorResponse = require('../utils/ErrorResponse');

const errorHandler = (err, req, res, next) => {
  // Clone the error properties so we can modify them
  let error = { ...err };
  error.message = err.message;

  // Log the error for debugging in development
  if (process.env.NODE_ENV === 'development') {
    console.error('Error:', err);
  }

  // Mongoose CastError - Invalid ObjectId format
  // e.g. GET /api/products/invalid-id
  if (err.name === 'CastError') {
    const message = `Resource not found with id: ${err.value}`;
    error = new ErrorResponse(message, 404);
  }

  // Mongoose Duplicate Key Error (code 11000)
  // e.g. Creating a user with an email that already exists
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue).join(', ');
    const message = `Duplicate field value entered for: ${field}. Please use another value.`;
    error = new ErrorResponse(message, 400);
  }

  // Mongoose Validation Error
  // e.g. Missing required fields, invalid enum values
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((val) => val.message);
    const message = messages.join('. ');
    error = new ErrorResponse(message, 400);
  }

  // JSON Web Token Error - malformed token
  if (err.name === 'JsonWebTokenError') {
    const message = 'Invalid token. Please log in again.';
    error = new ErrorResponse(message, 401);
  }

  // JWT Expired Error
  if (err.name === 'TokenExpiredError') {
    const message = 'Token has expired. Please log in again.';
    error = new ErrorResponse(message, 401);
  }

  // Send the error response
  res.status(error.statusCode || 500).json({
    success: false,
    message: error.message || 'Internal Server Error',
  });
};

module.exports = errorHandler;
