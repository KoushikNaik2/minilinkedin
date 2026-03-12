/**
 * ===================================
 *  User Model (Mongoose Schema)
 * ===================================
 * Stores user profile data including
 * Firebase UID, skills, and connections.
 */

const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    // Firebase UID — links this user to Firebase Auth
    firebaseUid: {
      type: String,
      required: true,
      unique: true,
      index: true
    },

    // Display name
    name: {
      type: String,
      required: true,
      trim: true
    },

    // Email address
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },

    // Profile picture URL (stored on Cloudinary)
    profilePicture: {
      type: String,
      default: ''
    },

    // User bio / headline
    bio: {
      type: String,
      default: '',
      maxlength: 500
    },

    // Array of skill strings
    skills: {
      type: [String],
      default: []
    },

    // Connections — references to other User documents
    connections: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    ]
  },
  {
    timestamps: true // adds createdAt and updatedAt
  }
);

module.exports = mongoose.model('User', userSchema);
