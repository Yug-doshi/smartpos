/**
 * Token Generation Utility
 * Creates a JWT token from the user's ID, sets it as an httpOnly cookie,
 * and returns the token for JSON response use.
 */
const jwt = require('jsonwebtoken');

/**
 * Generate JWT token, set it as an httpOnly cookie on the response,
 * and return the token string.
 *
 * @param {Object} user - Mongoose user document (must have _id)
 * @param {Object} res - Express response object
 * @returns {string} The generated JWT token
 */
const generateToken = (user, res) => {
  // Sign the token with the user's ID as payload
  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });

  // Cookie options for security
  const cookieOptions = {
    httpOnly: true, // Prevents client-side JS from reading the cookie
    secure: process.env.NODE_ENV === 'production', // HTTPS only in production
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in milliseconds
    path: '/',
  };

  // Set the token as a cookie named 'token'
  res.cookie('token', token, cookieOptions);

  return token;
};

module.exports = generateToken;
