import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Send, Sparkles, Music, Gamepad2, Smile, Image as ImageIcon, 
  Sticker, ChevronLeft, Info, Activity, Wand2
} from 'lucide-react';

const SOCKET_URL = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000' : window.location.origin);

const ChatRoom = ({ nickname }) => {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const [socket, setSocket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [vibe, setVibe] = useState(50);
  const [isTyping, setIsTyping] = useState(false);
  const [typingUsers, setTypingUsers] = useState({});
  const [showTools, setShowTools] = useState(false);
  const [isAiMode, setIsAiMode] = useState(false);
  const messagesEndRef = useRef(null);
  
  const actualName = nickname || 'Anonymous';

  useEffect(() => {
    const newSocket = io(SOCKET_URL);
    setSocket(newSocket);

    if (roomId === 'random') {
      newSocket.emit('join_random');
    } else {
      newSocket.emit('join_room', roomId);
    }

    newSocket.on('room_created', (data) => {
      // Could update URL here or just keep state
      console.log(data.message);
    });

    newSocket.on('room_joined', (data) => {
      setMessages(prev => [...prev, { type: 'system', message: data.message, id: Date.now() }]);
    });

    newSocket.on('receive_message', (data) => {
      setMessages(prev => [...prev, { ...data, id: Date.now() + Math.random() }]);
    });

    newSocket.on('ai_response', (data) => {
      if (data.error) {
        setMessages(prev => [...prev, { type: 'system', message: data.error, id: Date.now() }]);
      } else {
        setMessages(prev => [...prev, { 
          type: 'ai', 
          message: data.message, 
          senderName: 'AI Assistant', 
          timestamp: data.timestamp,
          id: Date.now() + Math.random() 
        }]);
      }
    });

    newSocket.on('vibe_update', (data) => {
      setVibe(data.vibe);
    });

    newSocket.on('user_typing', ({ isTyping, senderName }) => {
      setTypingUsers(prev => ({ ...prev, [senderName]: isTyping }));
    });

    return () => newSocket.close();
  }, [roomId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUsers]);

  const handleSend = (e) => {
    e.preventDefault();
    if (!input.trim() || !socket) return;

    if (isAiMode) {
      // Send to AI
      setMessages(prev => [...prev, { 
        type: 'user', 
        message: input, 
        senderName: actualName, 
        timestamp: new Date().toISOString(),
        id: Date.now() 
      }]);
      socket.emit('ask_ai', { roomId: roomId === 'random' ? socket.id : roomId, prompt: input });
    } else {
      // Send to Chat
      const msgData = {
        roomId: roomId === 'random' ? socket.id : roomId, // Simplified for demo
        message: input,
        senderId: socket.id,
        senderName: actualName,
        timestamp: new Date().toISOString(),
        type: 'user'
      };
      socket.emit('send_message', msgData);
      setMessages(prev => [...prev, { ...msgData, isMine: true, id: Date.now() }]);
    }
    
    setInput('');
    socket.emit('typing', { roomId: roomId === 'random' ? socket.id : roomId, isTyping: false, senderName: actualName });
  };

  const handleTyping = (e) => {
    setInput(e.target.value);
    if (socket) {
      socket.emit('typing', { 
        roomId: roomId === 'random' ? socket.id : roomId, 
        isTyping: e.target.value.length > 0, 
        senderName: actualName 
      });
    }
  };

  const requestIcebreaker = () => {
    if (socket) {
      socket.emit('generate_icebreaker', { roomId: roomId === 'random' ? socket.id : roomId });
    }
  };

  // Calculate dynamic vibe color
  const getVibeColor = () => {
    if (vibe < 40) return 'from-rose-900/40 to-slate-900'; // Tense/Negative
    if (vibe > 60) return 'from-emerald-900/40 to-slate-900'; // Positive/Happy
    return 'from-slate-900 to-slate-950'; // Neutral
  };

  return (
    <div className={`h-screen flex flex-col bg-gradient-to-b ${getVibeColor()} transition-colors duration-1000 overflow-hidden`}>
      {/* Header */}
      <header className="glass px-6 py-4 flex items-center justify-between z-20">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate('/')}
            className="p-2 hover:bg-white/10 rounded-full transition-colors"
          >
            <ChevronLeft className="w-6 h-6 text-slate-300" />
          </button>
          <div>
            <h2 className="text-xl font-semibold flex items-center gap-2">
              {roomId === 'random' ? 'Random Chat' : `Room: ${roomId}`}
              <span className="flex h-3 w-3 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
              </span>
            </h2>
            <p className="text-xs text-slate-400">Playing as {actualName}</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Vibe Meter */}
          <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-800/50 rounded-full border border-slate-700">
            <Activity className="w-4 h-4 text-purple-400" />
            <div className="w-24 h-2 bg-slate-700 rounded-full overflow-hidden">
              <motion.div 
                className="h-full bg-gradient-to-r from-rose-500 via-blue-500 to-emerald-500"
                initial={{ width: '50%' }}
                animate={{ width: `${vibe}%` }}
                transition={{ type: 'spring', stiffness: 50 }}
              />
            </div>
            <span className="text-xs font-medium text-slate-300">{Math.round(vibe)}%</span>
          </div>

          <button 
            onClick={() => setShowTools(!showTools)}
            className={`p-2 rounded-xl transition-all ${showTools ? 'bg-purple-500/20 text-purple-400' : 'hover:bg-white/10 text-slate-300'}`}
          >
            <Info className="w-6 h-6" />
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden relative">
        {/* Main Chat Area */}
        <main className="flex-1 flex flex-col relative z-10">
          <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
            {messages.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-slate-500 space-y-4">
                <p>No messages yet.</p>
                <button 
                  onClick={requestIcebreaker}
                  className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-full text-sm text-slate-300 transition-colors border border-slate-700"
                >
                  <Wand2 className="w-4 h-4" />
                  Generate Icebreaker
                </button>
              </div>
            )}
            
            <AnimatePresence initial={false}>
              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  className={`flex ${msg.type === 'system' ? 'justify-center' : msg.isMine ? 'justify-end' : 'justify-start'}`}
                >
                  {msg.type === 'system' ? (
                    <div className="px-4 py-1.5 rounded-full bg-slate-800/50 text-xs text-slate-400 border border-slate-700/50">
                      {msg.message}
                    </div>
                  ) : (
                    <div className={`max-w-[75%] md:max-w-[60%] flex flex-col ${msg.isMine ? 'items-end' : 'items-start'}`}>
                      <span className="text-[10px] text-slate-500 mb-1 ml-1">{msg.senderName}</span>
                      <div className={`
                        px-4 py-2.5 rounded-2xl shadow-sm
                        ${msg.type === 'ai' 
                          ? 'bg-gradient-to-br from-purple-600/90 to-blue-600/90 text-white rounded-tl-sm border border-purple-500/30 shadow-[0_0_15px_rgba(168,85,247,0.2)]' 
                          : msg.isMine 
                            ? 'bg-blue-600 text-white rounded-tr-sm' 
                            : 'bg-slate-800 text-slate-200 rounded-tl-sm border border-slate-700'}
                      `}>
                        {msg.type === 'ai' && <Sparkles className="w-4 h-4 inline-block mr-2 mb-0.5 text-yellow-300" />}
                        <span className="leading-relaxed whitespace-pre-wrap">{msg.message}</span>
                      </div>
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>

            {/* Typing Indicator */}
            {Object.entries(typingUsers).map(([user, isTyping]) => {
              if (isTyping && user !== actualName) {
                return (
                  <motion.div key={user} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start">
                    <div className="px-4 py-3 bg-slate-800 rounded-2xl rounded-tl-sm border border-slate-700 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce"></span>
                      <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></span>
                      <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></span>
                    </div>
                  </motion.div>
                );
              }
              return null;
            })}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <div className="p-4 glass border-t border-slate-800 z-20">
            <div className="max-w-4xl mx-auto flex items-end gap-2">
              <button
                onClick={() => setIsAiMode(!isAiMode)}
                className={`p-3 rounded-xl transition-all flex items-center justify-center shrink-0 ${
                  isAiMode 
                    ? 'bg-purple-500/20 text-purple-400 border border-purple-500/50 shadow-[0_0_10px_rgba(168,85,247,0.3)]' 
                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200 border border-slate-700'
                }`}
                title="Toggle AI Mode"
              >
                <Sparkles className="w-5 h-5" />
              </button>

              <form onSubmit={handleSend} className="flex-1 relative flex items-center">
                <input
                  type="text"
                  value={input}
                  onChange={handleTyping}
                  placeholder={isAiMode ? "Ask Gemini AI..." : "Type a message..."}
                  className="w-full bg-slate-900/80 border border-slate-700 rounded-xl pl-4 pr-12 py-3.5 text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all shadow-inner"
                />
                <button
                  type="submit"
                  disabled={!input.trim()}
                  className="absolute right-2 p-2 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-600 text-white rounded-lg transition-colors"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </main>

        {/* Tools Panel */}
        <AnimatePresence>
          {showTools && (
            <motion.aside
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 280, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              className="glass-card m-4 ml-0 flex flex-col overflow-hidden shrink-0 hidden md:flex z-20"
            >
              <div className="p-4 border-b border-slate-700/50">
                <h3 className="font-semibold text-slate-200">Chat Tools</h3>
              </div>
              <div className="p-2 overflow-y-auto space-y-2">
                <ToolButton icon={<Music />} label="Music Player" desc="Listen together" />
                <ToolButton icon={<Gamepad2 />} label="Mini Games" desc="Tic-Tac-Toe, Trivia" />
                <ToolButton icon={<Smile />} label="Stickers & Emojis" desc="Express yourself" />
                <ToolButton icon={<ImageIcon />} label="GIFs" desc="Powered by GIPHY" />
              </div>
              <div className="mt-auto p-4 border-t border-slate-700/50">
                <div className="bg-slate-800/50 rounded-lg p-3 border border-slate-700">
                  <h4 className="text-xs font-semibold text-slate-400 mb-1">Room Info</h4>
                  <p className="text-[10px] text-slate-500 break-all">ID: {roomId}</p>
                </div>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

const ToolButton = ({ icon, label, desc }) => (
  <button className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-white/5 transition-colors text-left group">
    <div className="p-2 bg-slate-800 rounded-lg text-slate-400 group-hover:text-blue-400 group-hover:bg-blue-500/10 transition-colors">
      {React.cloneElement(icon, { className: "w-5 h-5" })}
    </div>
    <div>
      <div className="text-sm font-medium text-slate-200">{label}</div>
      <div className="text-[10px] text-slate-500">{desc}</div>
    </div>
  </button>
);

export default ChatRoom;
