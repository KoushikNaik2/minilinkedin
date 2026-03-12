/**
 * ===================================
 *  Notification Model (Mongoose Schema)
 * ===================================
 * Stores skill-match notifications and
 * other system notifications for users.
 */

const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    // The user who receives the notification
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },

    // Type of notification
    type: {
      type: String,
      enum: ['skill_match', 'like', 'comment', 'connection'],
      default: 'skill_match'
    },

    // Human-readable notification message
    message: {
      type: String,
      required: true
    },

    // Reference to related post (if applicable)
    relatedPost: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Post'
    },

    // Reference to related user (e.g. matched user)
    relatedUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },

    // Whether the notification has been read
    read: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Notification', notificationSchema);
