/**
 * ===================================
 *  User Routes
 * ===================================
 * API endpoints for user profile CRUD,
 * connections, and user discovery.
 */

const express = require('express');
const router = express.Router();
const User = require('../models/User');
const authMiddleware = require('../middleware/authMiddleware');
const { uploadImage } = require('../utils/cloudinary');

// ─── POST /api/users/register ─────────────────────────────
// Create or fetch user on first login
router.post('/register', authMiddleware, async (req, res) => {
  try {
    const { uid, email } = req.user;
    const { name } = req.body;

    // Check if user already exists
    let user = await User.findOne({ firebaseUid: uid });
    if (user) {
      return res.json({ success: true, user, isNew: false });
    }

    // Create new user
    user = await User.create({
      firebaseUid: uid,
      name: name || email.split('@')[0],
      email: email
    });

    res.status(201).json({ success: true, user, isNew: true });
  } catch (error) {
    console.error('❌ Register error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── GET /api/users/me ────────────────────────────────────
// Get the logged-in user's profile
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const user = await User.findOne({ firebaseUid: req.user.uid })
      .populate('connections', 'name email profilePicture bio skills');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({ success: true, user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── GET /api/users/profile/:id ───────────────────────────
// Get any user's public profile by MongoDB ID
router.get('/profile/:id', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .populate('connections', 'name email profilePicture bio');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({ success: true, user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── PUT /api/users/profile ──────────────────────────────
// Update the logged-in user's profile
router.put('/profile', authMiddleware, async (req, res) => {
  try {
    const { name, bio, skills, profilePicture } = req.body;

    const user = await User.findOne({ firebaseUid: req.user.uid });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Update fields if provided
    if (name) user.name = name;
    if (bio !== undefined) user.bio = bio;
    if (skills) user.skills = skills;

    // Handle profile picture upload
    if (profilePicture && profilePicture.startsWith('data:')) {
      const uploadResult = await uploadImage(profilePicture, 'ai-mini-linkedin/profiles');
      user.profilePicture = uploadResult.url;
    }

    await user.save();
    res.json({ success: true, user });
  } catch (error) {
    console.error('❌ Profile update error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── POST /api/users/connect/:id ──────────────────────────
// Toggle connection with another user
router.post('/connect/:id', authMiddleware, async (req, res) => {
  try {
    const currentUser = await User.findOne({ firebaseUid: req.user.uid });
    const targetUser = await User.findById(req.params.id);

    if (!currentUser || !targetUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (currentUser._id.toString() === targetUser._id.toString()) {
      return res.status(400).json({ success: false, message: 'Cannot connect with yourself' });
    }

    const isConnected = currentUser.connections.includes(targetUser._id);

    if (isConnected) {
      // Remove connection (both directions)
      currentUser.connections = currentUser.connections.filter(
        (id) => id.toString() !== targetUser._id.toString()
      );
      targetUser.connections = targetUser.connections.filter(
        (id) => id.toString() !== currentUser._id.toString()
      );
    } else {
      // Add connection (both directions)
      currentUser.connections.push(targetUser._id);
      targetUser.connections.push(currentUser._id);
    }

    await currentUser.save();
    await targetUser.save();

    res.json({
      success: true,
      connected: !isConnected,
      message: isConnected ? 'Disconnected' : 'Connected'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── GET /api/users/suggestions ───────────────────────────
// Get suggested connections (users not yet connected)
router.get('/suggestions', authMiddleware, async (req, res) => {
  try {
    const currentUser = await User.findOne({ firebaseUid: req.user.uid });
    if (!currentUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Find users not in current connections and not self
    const excludeIds = [...currentUser.connections, currentUser._id];
    const suggestions = await User.find({ _id: { $nin: excludeIds } })
      .select('name email profilePicture bio skills')
      .limit(10);

    res.json({ success: true, users: suggestions });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── GET /api/users/all ───────────────────────────────────
// Get all users (for discovery)
router.get('/all', authMiddleware, async (req, res) => {
  try {
    const users = await User.find()
      .select('name email profilePicture bio skills')
      .limit(50);

    res.json({ success: true, users });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
