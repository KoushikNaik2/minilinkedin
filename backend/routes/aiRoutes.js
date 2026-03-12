/**
 * ===================================
 *  AI Routes
 * ===================================
 * API endpoints for AI-powered
 * enhancements (Bio and Caption).
 */

const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const { enhanceBio, enhanceCaption } = require('../utils/groq');

// ─── POST /api/ai/enhance-bio ─────────────────────────────
router.post('/enhance-bio', authMiddleware, async (req, res) => {
  try {
    const { bio } = req.body;

    if (!bio || bio.trim() === '') {
      return res.status(400).json({ success: false, message: 'Bio text is required' });
    }

    const enhancedBio = await enhanceBio(bio);
    res.json({ success: true, enhancedBio });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ─── POST /api/ai/enhance-caption ─────────────────────────
router.post('/enhance-caption', authMiddleware, async (req, res) => {
  try {
    const { caption } = req.body;

    if (!caption || caption.trim() === '') {
      return res.status(400).json({ success: false, message: 'Caption text is required' });
    }

    const enhancedCaption = await enhanceCaption(caption);
    res.json({ success: true, enhancedCaption });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
