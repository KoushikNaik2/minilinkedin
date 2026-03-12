/**
 * ===================================
 *  Post Model (Mongoose Schema)
 * ===================================
 * Stores posts with text, optional image,
 * likes, and comments.
 */

const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema(
  {
    // Reference to the commenter
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    // Comment text
    text: {
      type: String,
      required: true,
      maxlength: 1000
    }
  },
  {
    timestamps: true
  }
);

const postSchema = new mongoose.Schema(
  {
    // Author of the post
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    // Post caption / text content
    caption: {
      type: String,
      required: true,
      maxlength: 3000
    },

    // Optional image URL (Cloudinary)
    image: {
      type: String,
      default: ''
    },

    // Array of user IDs who liked the post
    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    ],

    // Embedded comments
    comments: [commentSchema],

    // Skills detected in the caption (used for skill matching)
    detectedSkills: {
      type: [String],
      default: []
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Post', postSchema);
