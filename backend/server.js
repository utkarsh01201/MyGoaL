import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { GoogleGenerativeAI } from '@google/generative-ai';

import authRoutes from './routes/auth.js';
import roomRoutes from './routes/rooms.js';
import userRoutes from './routes/users.js';
import messageRoutes from './routes/messages.js';
import User from './models/User.js';
import Message from './models/Message.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

// MongoDB
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('✅ Connected to MongoDB Atlas'))
  .catch(err => console.error('MongoDB error:', err));

// Gemini AI
let ai = null;
if (process.env.GEMINI_API_KEY) {
  ai = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  console.log('✅ Gemini AI initialized');
}

// Routes
app.get('/', (req, res) => res.json({ status: 'MyGoaL v2.0 running' }));
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/messages', messageRoutes);

// --- Socket.io ---
const onlineUsers = new Map(); // socketId -> { userId, username, displayName, avatar }
const userSocketMap = new Map(); // userId -> socketId
const vibeMeters = new Map();

// Middleware: authenticate socket
io.use(async (socket, next) => {
  const token = socket.handshake.auth?.token;
  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'mygoal_secret');
      const user = await User.findById(decoded.id).select('-password');
      if (user) {
        socket.user = user;
        return next();
      }
    } catch {}
  }
  // Allow anonymous access for the anonymous room only
  socket.user = null;
  next();
});

io.on('connection', async (socket) => {
  const user = socket.user;
  console.log(`🔌 Connected: ${user ? user.displayName : 'Anonymous'} (${socket.id})`);

  if (user) {
    // Track online
    onlineUsers.set(socket.id, {
      userId: user._id.toString(),
      username: user.username,
      displayName: user.displayName,
      avatar: user.avatar
    });
    userSocketMap.set(user._id.toString(), socket.id);

    // Update status
    await User.findByIdAndUpdate(user._id, { status: 'online' });

    // Broadcast online status
    io.emit('user_status', { userId: user._id.toString(), status: 'online' });

    // Send full online list to this user
    const allOnline = [...onlineUsers.values()].map(u => ({ ...u, status: 'online' }));
    socket.emit('online_users', allOnline);
  }

  // --- DM: send message to specific user ---
  socket.on('send_dm', async (data) => {
    const { toUserId, message, type } = data;
    if (!user) return;

    const roomId = [user._id.toString(), toUserId].sort().join('_');
    const msg = new Message({
      roomId,
      senderId: user._id,
      senderName: user.displayName,
      senderAvatar: user.avatar,
      message,
      type: type || 'text',
      isAnonymous: false
    });
    await msg.save();

    const msgData = {
      id: msg._id,
      roomId,
      senderId: user._id.toString(),
      senderName: user.displayName,
      senderAvatar: user.avatar,
      message,
      type: type || 'text',
      timestamp: msg.timestamp
    };

    // Send to recipient if online
    const toSocketId = userSocketMap.get(toUserId);
    if (toSocketId) io.to(toSocketId).emit('receive_dm', msgData);

    // Echo back to sender
    socket.emit('receive_dm', { ...msgData, isMine: true });
  });

  // --- Join a chat room (group DM or anonymous room) ---
  socket.on('join_room', async (roomId) => {
    socket.join(roomId);

    if (!vibeMeters.has(roomId)) vibeMeters.set(roomId, 50);
    socket.emit('vibe_update', { vibe: vibeMeters.get(roomId) });

    // Load recent messages from DB
    const history = await Message.find({ roomId }).sort({ timestamp: 1 }).limit(100);
    socket.emit('room_history', history);
  });

  // --- Send room message (anonymous room or group) ---
  socket.on('send_room_message', async (data) => {
    const { roomId, message, isAnonymous, type = 'text', fileName = '' } = data;
    const senderName = isAnonymous ? 'Anonymous' : (user?.displayName || 'Anonymous');
    const senderId = isAnonymous ? null : user?._id || null;

    // Vibe
    if (vibeMeters.has(roomId)) {
      let v = vibeMeters.get(roomId);
      const pos = ['happy', 'good', 'great', 'awesome', 'cool', 'love', 'haha', 'lol'];
      const neg = ['sad', 'bad', 'hate', 'angry', 'mad'];
      const lower = message.toLowerCase();
      pos.forEach(w => { if (lower.includes(w)) v += 5; });
      neg.forEach(w => { if (lower.includes(w)) v -= 5; });
      v = Math.max(0, Math.min(100, v));
      vibeMeters.set(roomId, v);
      io.to(roomId).emit('vibe_update', { vibe: v });
    }

    const msg = new Message({
      roomId,
      senderId,
      senderName,
      senderAvatar: isAnonymous ? '' : (user?.photoURL || user?.avatar || ''),
      message,
      fileName,
      type,
      isAnonymous: !!isAnonymous
    });
    await msg.save();

    const msgData = {
      id: msg._id,
      roomId,
      senderId: senderId?.toString() || null,
      senderName,
      senderAvatar: msg.senderAvatar,
      message,
      fileName,
      type,
      isAnonymous: !!isAnonymous,
      timestamp: msg.timestamp
    };

    io.to(roomId).emit('receive_room_message', msgData);
  });

  // --- Typing indicator ---
  socket.on('typing', ({ roomId, isTyping }) => {
    socket.to(roomId).emit('user_typing', {
      userId: user?._id?.toString(),
      name: user?.displayName || 'Anonymous',
      isTyping
    });
  });

  // --- Games ---
  socket.on('game_move', ({ roomId, index, symbol }) => {
    io.to(roomId).emit('game_update', { index, symbol, senderId: user?._id });
  });

  socket.on('game_reset', ({ roomId }) => {
    io.to(roomId).emit('game_clear');
  });

  // --- WebRTC Signaling: Call ---
  socket.on('call_user', ({ toUserId, offer, callType }) => {
    const toSocketId = userSocketMap.get(toUserId);
    if (toSocketId) {
      io.to(toSocketId).emit('incoming_call', {
        fromUserId: user?._id?.toString(),
        fromName: user?.displayName,
        fromAvatar: user?.avatar,
        offer,
        callType
      });
    }
  });

  socket.on('call_answer', ({ toUserId, answer }) => {
    const toSocketId = userSocketMap.get(toUserId);
    if (toSocketId) io.to(toSocketId).emit('call_answered', { answer });
  });

  socket.on('call_reject', ({ toUserId }) => {
    const toSocketId = userSocketMap.get(toUserId);
    if (toSocketId) io.to(toSocketId).emit('call_rejected');
  });

  socket.on('call_end', ({ toUserId }) => {
    const toSocketId = userSocketMap.get(toUserId);
    if (toSocketId) io.to(toSocketId).emit('call_ended');
  });

  socket.on('ice_candidate', ({ toUserId, candidate }) => {
    const toSocketId = userSocketMap.get(toUserId);
    if (toSocketId) io.to(toSocketId).emit('ice_candidate', { candidate });
  });

  // --- AI in room ---
  socket.on('ask_ai', async ({ roomId, prompt }) => {
    try {
      if (!ai) {
        io.to(roomId).emit('ai_response', { error: 'Gemini API not configured.' });
        return;
      }
      const model = ai.getGenerativeModel({ model: 'gemini-pro' });
      const result = await model.generateContent(`You are a helpful assistant in MyGoaL chat platform. Reply concisely. User says: ${prompt}`);
      const aiReply = result.response.text();

      const msg = new Message({
        roomId,
        senderName: 'AI Assistant',
        message: aiReply,
        type: 'ai',
        isAnonymous: false
      });
      await msg.save();

      io.to(roomId).emit('receive_room_message', {
        id: msg._id,
        roomId,
        senderName: 'AI Assistant',
        message: aiReply,
        type: 'ai',
        timestamp: msg.timestamp
      });
    } catch (err) {
      console.error('AI Error:', err);
      io.to(roomId).emit('ai_response', { error: 'AI failed.' });
    }
  });

  // --- Disconnect ---
  socket.on('disconnect', async () => {
    console.log(`❌ Disconnected: ${user?.displayName || 'Anonymous'}`);
    if (user) {
      onlineUsers.delete(socket.id);
      userSocketMap.delete(user._id.toString());
      await User.findByIdAndUpdate(user._id, { status: 'offline', lastSeen: new Date() });
      io.emit('user_status', { userId: user._id.toString(), status: 'offline' });
    }
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
