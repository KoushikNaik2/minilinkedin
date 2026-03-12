/**
 * ===================================
 *  Skill Matcher Utility
 * ===================================
 * Detects skills mentioned in post captions
 * and finds users with matching skills.
 * Generates skill-match notifications.
 */

const User = require('../models/User');
const Post = require('../models/Post');
const Notification = require('../models/Notification');

// Common tech & professional skills to detect in captions
const KNOWN_SKILLS = [
  'javascript', 'typescript', 'python', 'java', 'c++', 'c#', 'ruby', 'go', 'golang',
  'rust', 'swift', 'kotlin', 'php', 'scala', 'r', 'matlab', 'sql', 'nosql',
  'react', 'reactjs', 'angular', 'vue', 'vuejs', 'svelte', 'nextjs', 'next.js',
  'node', 'nodejs', 'node.js', 'express', 'expressjs', 'django', 'flask', 'fastapi',
  'spring', 'spring boot', 'laravel', 'rails', 'ruby on rails',
  'html', 'css', 'tailwind', 'tailwindcss', 'bootstrap', 'sass', 'less',
  'mongodb', 'mongoose', 'postgresql', 'postgres', 'mysql', 'redis', 'firebase',
  'aws', 'azure', 'gcp', 'google cloud', 'docker', 'kubernetes', 'k8s',
  'git', 'github', 'gitlab', 'ci/cd', 'devops', 'jenkins', 'terraform',
  'machine learning', 'deep learning', 'ai', 'artificial intelligence',
  'nlp', 'natural language processing', 'computer vision', 'data science',
  'data analysis', 'data engineering', 'big data', 'hadoop', 'spark',
  'tensorflow', 'pytorch', 'keras', 'scikit-learn', 'pandas', 'numpy',
  'blockchain', 'web3', 'solidity', 'ethereum', 'smart contracts',
  'cybersecurity', 'penetration testing', 'ethical hacking', 'networking',
  'ui/ux', 'ux design', 'ui design', 'figma', 'adobe xd', 'photoshop',
  'project management', 'agile', 'scrum', 'kanban', 'jira',
  'api', 'rest', 'restful', 'graphql', 'grpc', 'microservices',
  'linux', 'unix', 'bash', 'powershell', 'windows server',
  'mobile development', 'android', 'ios', 'react native', 'flutter', 'dart',
  'testing', 'jest', 'mocha', 'cypress', 'selenium', 'playwright',
  'cloud computing', 'serverless', 'lambda', 'vercel', 'netlify', 'heroku',
  'communication', 'leadership', 'teamwork', 'problem solving', 'critical thinking'
];

/**
 * Detect skills mentioned in a text string.
 * @param {string} text - The text to scan (e.g. post caption)
 * @returns {string[]} - Array of detected skill names
 */
const detectSkills = (text) => {
  if (!text) return [];
  const lowerText = text.toLowerCase();
  const found = [];

  for (const skill of KNOWN_SKILLS) {
    // Use word boundary matching for short skills, substring for multi-word
    const regex = new RegExp(`\\b${skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
    if (regex.test(lowerText)) {
      // Normalize the skill name (capitalize first letter)
      const normalized = skill
        .split(' ')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
      if (!found.includes(normalized)) {
        found.push(normalized);
      }
    }
  }

  return found;
};

/**
 * Find users who share the given skills (via profile or past posts).
 * Excludes the author themselves.
 * @param {string[]} skills - Skills to match
 * @param {string} authorId - MongoDB ObjectId of the post author
 * @returns {Promise<User[]>} - Array of matched users
 */
const findMatchingUsers = async (skills, authorId) => {
  if (!skills.length) return [];

  // Normalize skills for case-insensitive matching
  const skillPatterns = skills.map((s) => new RegExp(`^${s}$`, 'i'));

  // 1. Users who list matching skills in their profile
  const usersWithSkills = await User.find({
    _id: { $ne: authorId },
    skills: { $in: skillPatterns }
  }).select('_id name skills');

  // 2. Users who mentioned matching skills in past posts
  const postsWithSkills = await Post.find({
    author: { $ne: authorId },
    detectedSkills: { $in: skillPatterns }
  })
    .populate('author', '_id name')
    .select('author detectedSkills');

  // Combine and deduplicate
  const matchedMap = new Map();

  usersWithSkills.forEach((user) => {
    matchedMap.set(user._id.toString(), {
      userId: user._id,
      name: user.name,
      matchedSkills: user.skills.filter((s) =>
        skills.some((sk) => sk.toLowerCase() === s.toLowerCase())
      )
    });
  });

  postsWithSkills.forEach((post) => {
    if (post.author) {
      const key = post.author._id.toString();
      if (matchedMap.has(key)) {
        // Merge skills
        const existing = matchedMap.get(key);
        const newSkills = post.detectedSkills.filter(
          (s) =>
            skills.some((sk) => sk.toLowerCase() === s.toLowerCase()) &&
            !existing.matchedSkills.some((es) => es.toLowerCase() === s.toLowerCase())
        );
        existing.matchedSkills.push(...newSkills);
      } else {
        matchedMap.set(key, {
          userId: post.author._id,
          name: post.author.name,
          matchedSkills: post.detectedSkills.filter((s) =>
            skills.some((sk) => sk.toLowerCase() === s.toLowerCase())
          )
        });
      }
    }
  });

  return Array.from(matchedMap.values());
};

/**
 * Process a new post: detect skills, find matches, create notifications.
 * @param {object} post - The Mongoose Post document (with author populated)
 * @param {string} authorId - MongoDB ObjectId of the author
 */
const processSkillMatching = async (post, authorId) => {
  try {
    const detectedSkills = detectSkills(post.caption);
    if (!detectedSkills.length) return;

    // Save detected skills to the post
    post.detectedSkills = detectedSkills;
    await post.save();

    // Find users who share these skills
    const matches = await findMatchingUsers(detectedSkills, authorId);

    // Get author info
    const author = await User.findById(authorId).select('name');
    if (!author) return;

    // Create notifications for the post author about matched users
    for (const match of matches) {
      const sharedSkills = match.matchedSkills.join(', ');
      const message = `You and ${match.name} both mentioned ${sharedSkills}. Consider connecting since you share similar skills!`;

      await Notification.create({
        recipient: authorId,
        type: 'skill_match',
        message,
        relatedPost: post._id,
        relatedUser: match.userId
      });
    }
  } catch (error) {
    console.error('❌ Skill matching error:', error.message);
    // Don't throw — skill matching failures shouldn't break post creation
  }
};

module.exports = { detectSkills, findMatchingUsers, processSkillMatching };
