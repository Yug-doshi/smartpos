/**
 * Cloudinary Configuration
 * Configures the Cloudinary v2 SDK with credentials from environment variables.
 * Used for uploading product/category images to the cloud.
 */
const cloudinary = require('cloudinary').v2;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

module.exports = cloudinary;
