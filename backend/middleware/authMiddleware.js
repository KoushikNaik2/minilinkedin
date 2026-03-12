/**
 * ===================================
 *  Firebase Auth Middleware
 * ===================================
 * Verifies the Firebase ID token from
 * the Authorization header. Attaches
 * the decoded token (including UID)
 * to req.user.
 */

const admin = require('firebase-admin');
const path = require('path');

// Initialize Firebase Admin SDK (singleton)
if (!admin.apps.length) {
  const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH || './firebase-service-account.json';

  try {
    const serviceAccount = require(path.resolve(serviceAccountPath));
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
    console.log('✅ Firebase Admin initialized');
  } catch (error) {
    console.warn('⚠️  Firebase service account not found. Auth middleware will reject all requests.');
    console.warn('   Place your firebase-service-account.json in the backend folder.');
  }
}

/**
 * Express middleware to authenticate requests.
 * Expects header: Authorization: Bearer <firebaseIdToken>
 */
const authMiddleware = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Unauthorized: No token provided'
    });
  }

  const idToken = authHeader.split('Bearer ')[1];

  try {
    // Verify the token with Firebase Admin
    const decodedToken = await admin.auth().verifyIdToken(idToken);
    req.user = decodedToken; // Contains uid, email, etc.
    next();
  } catch (error) {
    console.error('❌ Token verification failed:', error.message);
    return res.status(401).json({
      success: false,
      message: 'Unauthorized: Invalid token'
    });
  }
};

module.exports = authMiddleware;
