import express from 'express';
import jwt from 'jsonwebtoken';
import admin from '../config/firebase.js';
import User from '../models/User.js';

const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || 'mygoal_secret_key';

// ─── Helper: Create or update user from Firebase token ───────────────────────
const upsertUserFromFirebase = async (decodedToken) => {
  const { uid, email, phone_number, name, picture, firebase } = decodedToken;
  const provider = firebase?.sign_in_provider?.replace('.com', '') || 'email';
  const normalizedProvider = provider === 'google' ? 'google'
    : provider === 'facebook' ? 'facebook'
    : provider === 'phone' ? 'phone'
    : 'email';

  let user = await User.findOne({ $or: [{ firebaseUid: uid }, { email }] });

  if (!user) {
    // Auto-generate a username
    const baseName = (name || email?.split('@')[0] || phone_number || 'user').toLowerCase().replace(/\s+/g, '.');
    let username = baseName;
    let counter = 1;
    while (await User.findOne({ username })) {
      username = `${baseName}${counter++}`;
    }

    user = new User({
      firebaseUid: uid,
      displayName: name || email?.split('@')[0] || phone_number || 'Anonymous User',
      username,
      email: email || undefined,
      phone: phone_number || undefined,
      photoURL: picture || '',
      authProviders: [normalizedProvider],
    });
    await user.save();
  } else {
    // Ensure displayName is never empty
    if (!user.displayName) {
      user.displayName = name || email?.split('@')[0] || phone_number || 'Anonymous User';
    }

    // Update fields if they changed
    if (email && !user.email) user.email = email;
    if (phone_number && !user.phone) user.phone = phone_number;
    if (picture && !user.photoURL) user.photoURL = picture;
    if (!user.authProviders.includes(normalizedProvider)) {
      user.authProviders.push(normalizedProvider);
    }
    if (uid && !user.firebaseUid) user.firebaseUid = uid;
    
    // Explicitly set displayName again if it's still empty string
    if (!user.displayName || user.displayName.trim() === '') {
      user.displayName = 'Anonymous User';
    }

    await user.save();
  }
  return user;
};

// ─── POST /api/auth/firebase ──────────────────────────────────────────────────
// Accepts a Firebase ID token, verifies it, upserts user in MongoDB, returns JWT
router.post('/firebase', async (req, res) => {
  try {
    const { idToken } = req.body;
    if (!idToken) return res.status(400).json({ message: 'Firebase ID token required.' });

    let decodedToken;
    try {
      decodedToken = await admin.auth().verifyIdToken(idToken);
    } catch (err) {
      return res.status(401).json({ message: 'Invalid or expired Firebase token.', detail: err.message });
    }

    console.log('Decoded Firebase Token UID:', decodedToken.uid);
    const user = await upsertUserFromFirebase(decodedToken);

    const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: '30d' });
    res.json({
      token,
      user: {
        id: user._id,
        firebaseUid: user.firebaseUid,
        username: user.username,
        displayName: user.displayName,
        email: user.email,
        phone: user.phone,
        photoURL: user.photoURL,
        bio: user.bio,
        authProviders: user.authProviders,
      }
    });
  } catch (err) {
    console.error('Auth Error:', err);
    res.status(500).json({ message: err.message });
  }
});

// ─── POST /api/auth/register (Email fallback without Firebase) ────────────────
router.post('/register', async (req, res) => {
  try {
    const { username, displayName, email, password } = req.body;
    if (!username || !displayName || !email || !password) {
      return res.status(400).json({ message: 'All fields are required.' });
    }
    const existing = await User.findOne({ $or: [{ email }, { username }] });
    if (existing) return res.status(409).json({ message: 'Username or email already taken.' });

    import('bcryptjs').then(async ({ default: bcrypt }) => {
      const hashed = await bcrypt.hash(password, 12);
      const user = new User({
        displayName,
        username,
        email,
        authProviders: ['email'],
        // Store hashed password in a separate field if needed; using Firebase is preferred
      });
      await user.save();
      const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: '30d' });
      res.status(201).json({ token, user: { id: user._id, username, displayName, email, photoURL: '', authProviders: ['email'] } });
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── POST /api/auth/login ─────────────────────────────────────────────────────
router.post('/login', async (req, res) => {
  res.status(400).json({ message: 'Use Firebase authentication or POST /api/auth/firebase with an ID token.' });
});

export default router;
