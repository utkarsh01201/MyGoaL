import express from 'express';
import jwt from 'jsonwebtoken';
import Room from '../models/Room.js';
import User from '../models/User.js';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'mygoal_secret_key';

// Middleware to verify token
const requireAuth = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'No token provided' });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.id;
    next();
  } catch (err) {
    res.status(401).json({ message: 'Invalid token' });
  }
};

// ─── Profile Update ──────────────────────────────────────────────────────────
router.put('/profile', requireAuth, async (req, res) => {
  try {
    const { displayName, bio, photoURL, emojiStatus, username } = req.body;
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (username && username !== user.username) {
      // Check for uniqueness
      const existing = await User.findOne({ username });
      if (existing) return res.status(400).json({ message: 'Username is already taken' });
      user.username = username;
    }

    if (displayName) user.displayName = displayName;
    if (bio !== undefined) user.bio = bio;
    if (photoURL !== undefined) user.photoURL = photoURL;
    if (emojiStatus !== undefined) user.emojiStatus = emojiStatus;

    await user.save();
    res.json({ message: 'Profile updated successfully', user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── Create Group / Channel ──────────────────────────────────────────────────
router.post('/', requireAuth, async (req, res) => {
  try {
    const { name, description, type, isPrivate } = req.body;
    if (!name || !type) return res.status(400).json({ message: 'Name and type are required' });

    const newRoom = new Room({
      name,
      description,
      type, // 'group' or 'channel'
      isPrivate: isPrivate || false,
      ownerId: req.userId,
      members: [req.userId], // Owner is automatically a member
      admins: [req.userId],
    });

    await newRoom.save();
    res.status(201).json(newRoom);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── Get User's Groups and Channels ──────────────────────────────────────────
router.get('/', requireAuth, async (req, res) => {
  try {
    // Fetch rooms where user is a member OR rooms that are public
    const rooms = await Room.find({
      $or: [
        { members: req.userId },
        { isPrivate: false }
      ]
    }).sort({ createdAt: -1 });
    
    res.json(rooms);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── Join a Group / Channel ──────────────────────────────────────────────────
router.post('/:id/join', requireAuth, async (req, res) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) return res.status(404).json({ message: 'Room not found' });

    if (!room.members.includes(req.userId)) {
      room.members.push(req.userId);
      await room.save();
    }
    
    res.json({ message: 'Joined successfully', room });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
