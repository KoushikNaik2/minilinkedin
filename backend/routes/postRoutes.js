/**
 * ===================================
 *  Post Routes
 * ===================================
 * API endpoints for creating posts,
 * fetching feed, liking, and commenting.
 */

const express = require('express');
const router = express.Router();
const Post = require('../models/Post');
const User = require('../models/User');
const authMiddleware = require('../middleware/authMiddleware');
const { uploadImage } = require('../utils/cloudinary');
const { processSkillMatching } = require('../utils/skillMatcher');

// ─── POST /api/posts ─────────────────────────────────────
// Create a new post
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { caption, image } = req.body;

    // Find the logged-in user
    const user = await User.findOne({ firebaseUid: req.user.uid });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    let imageUrl = '';

    // Upload image to Cloudinary if provided
    if (image && image.startsWith('data:')) {
      const uploadResult = await uploadImage(image, 'ai-mini-linkedin/posts');
      imageUrl = uploadResult.url;
    }

    // Create the post
    const post = await Post.create({
      author: user._id,
      caption,
      image: imageUrl
    });

    // Run skill matching in the background (non-blocking)
    processSkillMatching(post, user._id);

    // Populate author info before returning
    await post.populate('author', 'name email profilePicture');

    res.status(201).json({ success: true, post });
  } catch (error) {
    console.error('❌ Create post error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── GET /api/posts/feed ──────────────────────────────────
// Get all posts for the public feed (newest first)
router.get('/feed', authMiddleware, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const posts = await Post.find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('author', 'name email profilePicture')
      .populate('comments.user', 'name profilePicture')
      .populate('likes', 'name');

    const total = await Post.countDocuments();

    res.json({
      success: true,
      posts,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── POST /api/posts/:id/like ─────────────────────────────
// Toggle like on a post
router.post('/:id/like', authMiddleware, async (req, res) => {
  try {
    const user = await User.findOne({ firebaseUid: req.user.uid });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    const likeIndex = post.likes.indexOf(user._id);

    if (likeIndex > -1) {
      // Unlike
      post.likes.splice(likeIndex, 1);
    } else {
      // Like
      post.likes.push(user._id);
    }

    await post.save();

    res.json({
      success: true,
      liked: likeIndex === -1,
      likesCount: post.likes.length
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── POST /api/posts/:id/comment ──────────────────────────
// Add a comment to a post
router.post('/:id/comment', authMiddleware, async (req, res) => {
  try {
    const { text } = req.body;

    const user = await User.findOne({ firebaseUid: req.user.uid });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    post.comments.push({
      user: user._id,
      text
    });

    await post.save();

    // Populate the new comment's user info
    await post.populate('comments.user', 'name profilePicture');

    const newComment = post.comments[post.comments.length - 1];

    res.status(201).json({ success: true, comment: newComment });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── GET /api/posts/:id ──────────────────────────────────
// Get a single post by ID
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate('author', 'name email profilePicture')
      .populate('comments.user', 'name profilePicture')
      .populate('likes', 'name');

    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    res.json({ success: true, post });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
