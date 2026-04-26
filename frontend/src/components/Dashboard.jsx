import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { MessageSquare, Users, Sparkles, ArrowRight } from 'lucide-react';

const Dashboard = ({ nickname, setNickname }) => {
  const navigate = useNavigate();
  const [joinRoomId, setJoinRoomId] = useState('');

  const handleStartRandom = () => {
    navigate('/chat/random');
  };

  const handleJoinRoom = (e) => {
    e.preventDefault();
    if (joinRoomId.trim()) {
      navigate(`/chat/${joinRoomId}`);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background Gradients */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-purple-600/30 blur-[120px] rounded-full mix-blend-screen pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-blue-600/30 blur-[120px] rounded-full mix-blend-screen pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="w-full max-w-4xl z-10"
      >
        <div className="text-center mb-12">
          <motion.h1 
            className="text-6xl md:text-7xl font-bold mb-4 tracking-tight"
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.5 }}
          >
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-blue-500">
              MyGoaL
            </span>
          </motion.h1>
          <p className="text-slate-400 text-lg md:text-xl max-w-2xl mx-auto font-light">
            An anonymous space to connect, share, and vibe.
          </p>
        </div>

        <div className="glass-card p-8 md:p-10 mb-8 max-w-md mx-auto">
          <div className="mb-6">
            <label className="block text-sm font-medium text-slate-400 mb-2">
              Choose a Nickname (Optional)
            </label>
            <input
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="Anonymous"
              className="w-full bg-slate-800/50 border border-slate-700 rounded-xl px-4 py-3 text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all"
            />
          </div>

          <div className="space-y-4">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleStartRandom}
              className="w-full relative group overflow-hidden rounded-xl p-[1px]"
            >
              <span className="absolute inset-0 bg-gradient-to-r from-purple-500 to-blue-500 rounded-xl opacity-70 group-hover:opacity-100 transition-opacity duration-300"></span>
              <div className="relative bg-slate-900 rounded-xl px-4 py-4 flex items-center justify-between transition-all group-hover:bg-slate-900/80">
                <div className="flex items-center gap-3 text-purple-400 group-hover:text-purple-300">
                  <Users className="w-6 h-6" />
                  <span className="font-semibold text-white">Start Random Chat</span>
                </div>
                <ArrowRight className="w-5 h-5 text-slate-400 group-hover:text-white transition-colors" />
              </div>
            </motion.button>

            <form onSubmit={handleJoinRoom} className="relative">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={joinRoomId}
                  onChange={(e) => setJoinRoomId(e.target.value)}
                  placeholder="Enter Room ID"
                  className="flex-1 bg-slate-800/50 border border-slate-700 rounded-xl px-4 py-4 text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
                />
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  type="submit"
                  className="bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 border border-blue-500/50 rounded-xl p-4 transition-colors"
                >
                  <MessageSquare className="w-6 h-6" />
                </motion.button>
              </div>
            </form>
          </div>
        </div>

        <div className="text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-slate-800/50 border border-slate-700/50 text-sm text-slate-400">
            <Sparkles className="w-4 h-4 text-yellow-400" />
            Powered by Gemini AI for smart conversations
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default Dashboard;
