/**
 * Validation Middleware
 * Runs express-validator's validationResult on the request.
 * If validation errors exist, returns a 400 response with the errors array.
 * Otherwise, passes control to the next middleware/handler.
 */
const { validationResult } = require('express-validator');

const validate = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    // Extract error messages into a clean array
    const extractedErrors = errors.array().map((err) => ({
      field: err.path,
      message: err.msg,
    }));

    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: extractedErrors,
    });
  }

  next();
};

module.exports = validate;
