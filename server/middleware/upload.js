/**
 * File Upload Middleware
 *
 * Uses multer with memory storage (files stored as buffers in memory).
 * Limits: 5MB max file size, image mimetypes only.
 *
 * Also exports uploadToCloudinary() to push a buffer to Cloudinary's CDN.
 */
const multer = require('multer');
const cloudinary = require('../config/cloudinary');
const streamifier = require('streamifier');

// Configure multer to store files in memory as Buffer objects
const storage = multer.memoryStorage();

/**
 * File filter - only accept image mimetypes
 * Rejects non-image files with a descriptive error message.
 */
const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed (jpg, png, gif, webp, etc.)'), false);
  }
};

// Create the multer instance with configuration
const multerUpload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max file size
  },
});

/**
 * Single file upload middleware.
 * Expects the file field to be named 'image' in the form data.
 */
const upload = multerUpload.single('image');

/**
 * Upload a file buffer to Cloudinary.
 * Uses streamifier to convert the buffer into a readable stream
 * for Cloudinary's upload_stream API.
 *
 * @param {Buffer} buffer - The file buffer from multer
 * @param {string} [folder='smartpos'] - Cloudinary folder name
 * @returns {Promise<{url: string, public_id: string}>} Upload result
 */
const uploadToCloudinary = (buffer, folder = 'smartpos') => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [
          { width: 800, height: 800, crop: 'limit' }, // Resize large images
          { quality: 'auto', fetch_format: 'auto' },  // Optimize format/quality
        ],
      },
      (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve({
            url: result.secure_url,
            public_id: result.public_id,
          });
        }
      }
    );

    // Pipe the buffer as a stream into Cloudinary's upload endpoint
    streamifier.createReadStream(buffer).pipe(uploadStream);
  });
};

module.exports = { upload, uploadToCloudinary };
