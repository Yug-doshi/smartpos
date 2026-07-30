/**
 * User Model
 * Represents system users with role-based access control.
 * Supports password hashing, password comparison, and password reset tokens.
 */
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide a name'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Please provide an email'],
      unique: true,
      lowercase: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,10})+$/,
        'Please provide a valid email',
      ],
    },
    password: {
      type: String,
      required: [true, 'Please provide a password'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false, // Don't include password in queries by default
    },
    role: {
      type: String,
      enum: [
        'super_admin',
        'business_owner',
        'store_manager',
        'cashier',
        'inventory_manager',
        'accountant',
      ],
      default: 'cashier',
    },
    avatar: {
      type: String,
      default: function () {
        // Generate a Gravatar URL based on the email hash
        const hash = crypto
          .createHash('md5')
          .update(this.email || '')
          .digest('hex');
        return `https://www.gravatar.com/avatar/${hash}?d=identicon&s=200`;
      },
    },
    phone: {
      type: String,
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    resetPasswordToken: String,
    resetPasswordExpire: Date,
  },
  {
    timestamps: true, // Adds createdAt and updatedAt fields
  }
);

/**
 * Pre-save hook: Hash password before saving.
 * Only hashes if the password field has been modified (avoids re-hashing on other updates).
 */
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    return next();
  }

  // Generate a salt with 12 rounds and hash the password
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

/**
 * Compare an entered password with the stored hashed password.
 * @param {string} enteredPassword - Plain text password to compare
 * @returns {Promise<boolean>} True if passwords match
 */
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

/**
 * Generate a password reset token.
 * Creates a random token, hashes it for storage, and sets a 10-minute expiry.
 * @returns {string} The unhashed token (to send to user via email)
 */
userSchema.methods.getResetPasswordToken = function () {
  // Generate a random 20-byte token
  const resetToken = crypto.randomBytes(20).toString('hex');

  // Hash the token and store it in the database
  this.resetPasswordToken = crypto
    .createHash('sha256')
    .update(resetToken)
    .digest('hex');

  // Set expiry to 10 minutes from now
  this.resetPasswordExpire = Date.now() + 10 * 60 * 1000;

  // Return the unhashed token (this is what gets emailed to the user)
  return resetToken;
};

module.exports = mongoose.model('User', userSchema);
