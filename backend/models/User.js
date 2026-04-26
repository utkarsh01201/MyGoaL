import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  // Firebase UID — the single source of truth for identity
  firebaseUid: { type: String, unique: true, sparse: true },

  // Auth methods used by this user
  authProviders: [{
    type: String,
    enum: ['google', 'facebook', 'email', 'phone']
  }],

  // Profile
  displayName: { type: String, required: true, trim: true },
  username: { type: String, unique: true, sparse: true, trim: true },
  email: { type: String, unique: true, sparse: true, lowercase: true },
  phone: { type: String, unique: true, sparse: true },
  photoURL: { type: String, default: '' },
  bio: { type: String, default: '' },
  coverColor: { type: String, default: '#2b5278' },

  // Status
  status: { type: String, enum: ['online', 'offline', 'away'], default: 'offline' },
  lastSeen: { type: Date, default: Date.now },

  // Timestamps
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

userSchema.pre('save', function (next) {
  this.updatedAt = new Date();
  next();
});

export default mongoose.model('User', userSchema);
