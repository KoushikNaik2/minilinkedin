/**
 * ===================================
 *  Cloudinary Configuration
 * ===================================
 * Configures Cloudinary SDK and exports
 * a helper function to upload images.
 */

const cloudinary = require('cloudinary').v2;

// Configure Cloudinary with env variables
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

/**
 * Upload a base64 image string to Cloudinary.
 * @param {string} base64Image - The base64 encoded image (with data URI prefix)
 * @param {string} folder - Cloudinary folder name
 * @returns {Promise<object>} - Cloudinary upload result
 */
const uploadImage = async (base64Image, folder = 'ai-mini-linkedin') => {
  try {
    const result = await cloudinary.uploader.upload(base64Image, {
      folder: folder,
      resource_type: 'auto',
      transformation: [
        { width: 800, height: 800, crop: 'limit' }, // Limit max dimensions
        { quality: 'auto' }
      ]
    });
    return {
      url: result.secure_url,
      publicId: result.public_id
    };
  } catch (error) {
    console.error('❌ Cloudinary upload error:', error.message);
    throw new Error('Image upload failed');
  }
};

module.exports = { cloudinary, uploadImage };
