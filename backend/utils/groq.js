/**
 * ===================================
 *  Groq AI Utility
 * ===================================
 * Provides helper functions to interact
 * with the Groq API for bio and caption
 * enhancement.
 */

const Groq = require('groq-sdk');

// Initialize Groq client
const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY
});

/**
 * Enhance a user bio using Groq AI.
 * @param {string} roughBio - The rough/unpolished bio text
 * @returns {Promise<string>} - The enhanced professional bio
 */
const enhanceBio = async (roughBio) => {
  try {
    const chatCompletion = await groq.chat.completions.create({
      messages: [
        {
          role: 'system',
          content:
            'You are a professional LinkedIn profile writer. ' +
            'Take the rough bio provided and rewrite it as a polished, professional LinkedIn bio. ' +
            'Keep it concise (2-3 sentences max). Do NOT use quotes around the output. ' +
            'Only return the enhanced bio text, nothing else.'
        },
        {
          role: 'user',
          content: roughBio
        }
      ],
      model: 'llama-3.3-70b-versatile',
      temperature: 0.7,
      max_tokens: 200
    });

    return chatCompletion.choices[0]?.message?.content?.trim() || roughBio;
  } catch (error) {
    console.error('❌ Groq enhanceBio error:', error.message);
    throw new Error('AI bio enhancement failed');
  }
};

/**
 * Enhance a post caption using Groq AI.
 * @param {string} roughCaption - The rough/unpolished caption
 * @returns {Promise<string>} - The enhanced professional caption
 */
const enhanceCaption = async (roughCaption) => {
  try {
    const chatCompletion = await groq.chat.completions.create({
      messages: [
        {
          role: 'system',
          content:
            'You are a social media content expert specializing in LinkedIn posts. ' +
            'Take the rough caption provided and rewrite it as an engaging, professional LinkedIn post. ' +
            'Add relevant emojis sparingly. Keep it concise but impactful. ' +
            'Do NOT use quotes around the output. Only return the enhanced caption text.'
        },
        {
          role: 'user',
          content: roughCaption
        }
      ],
      model: 'llama-3.3-70b-versatile',
      temperature: 0.7,
      max_tokens: 500
    });

    return chatCompletion.choices[0]?.message?.content?.trim() || roughCaption;
  } catch (error) {
    console.error('❌ Groq enhanceCaption error:', error.message);
    throw new Error('AI caption enhancement failed');
  }
};

module.exports = { enhanceBio, enhanceCaption };
