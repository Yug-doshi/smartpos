/**
 * Authentication & Authorization Middleware
 *
 * protect: Validates JWT from cookies or Authorization header,
 *          attaches the authenticated user to req.user.
 *
 * authorize: Role-based access control - restricts route access
 *            to users with specific roles.
 */
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ErrorResponse = require('../utils/ErrorResponse');

/**
 * Protect routes - requires valid JWT token.
 * Extracts token from either:
 *   1. httpOnly cookie named 'token'
 *   2. Authorization header in "Bearer <token>" format
 */
const protect = async (req, res, next) => {
  let token;

  // Check for token in cookies first (preferred method)
  if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }
  // Fallback: check Authorization header
  else if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  // No token found - not authenticated
  if (!token) {
    return next(
      new ErrorResponse('Not authorized to access this route. Please log in.', 401)
    );
  }

  try {
    // Verify the token and extract the payload
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Find the user by ID from the token payload
    const user = await User.findById(decoded.id);

    if (!user) {
      return next(new ErrorResponse('User not found. Token is invalid.', 401));
    }

    // Check if the user account is active
    if (!user.isActive) {
      return next(
        new ErrorResponse('Your account has been deactivated. Contact admin.', 401)
      );
    }

    // Attach user to the request object for downstream middleware/handlers
    req.user = user;
    next();
  } catch (error) {
    return next(
      new ErrorResponse('Not authorized to access this route.', 401)
    );
  }
};

/**
 * Role-based authorization middleware.
 * Must be used AFTER protect middleware since it depends on req.user.
 *
 * @param  {...string} roles - Allowed roles (e.g. 'super_admin', 'business_owner')
 * @returns {Function} Express middleware
 *
 * Usage: authorize('super_admin', 'business_owner')
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(
        new ErrorResponse(
          `User role '${req.user.role}' is not authorized to access this route.`,
          403
        )
      );
    }
    next();
  };
};

module.exports = { protect, authorize };
