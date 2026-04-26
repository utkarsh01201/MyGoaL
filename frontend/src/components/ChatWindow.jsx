import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Phone, Video, Search, MoreVertical, Smile, Paperclip, Mic, Sparkles, X, Users, Link, Bell, Image as ImageIcon, Gamepad2, FileText, Download, File } from 'lucide-react';
import { Avatar } from './Sidebar';

const formatTime = (ts) => {
  if (!ts) return '';
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const EMOJIS = ['😀','😂','❤️','🔥','👍','😎','🤩','😍','🥳','💀','👻','🤖','⚡','✨','🎉','🙌','💯','🤣','😭','🥺'];

const ChatWindow = ({ user, activeChat, messages, typingNames, currentRoomId, onSendMessage, onAskAI, onTyping, onStartCall, socket }) => {
  const [input, setInput] = useState('');
  const [isAiMode, setIsAiMode] = useState(false);
  const [showEmoji, setShowEmoji] = useState(false);
  const [showRightPanel, setShowRightPanel] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const messagesEndRef = useRef(null);
  const typingTimer = useRef(null);
  
  const [showGame, setShowGame] = useState(null); // 'tictactoe', 'snake'
  const [showGameMenu, setShowGameMenu] = useState(false);
  const [board, setBoard] = useState(Array(9).fill(null));
  const [xIsNext, setXIsNext] = useState(true);
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  const calculateWinner = (squares) => {
    const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    for (let i = 0; i < lines.length; i++) {
      const [a, b, c] = lines[i];
      if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) return squares[a];
    }
    return squares.every(s => s) ? 'Draw' : null;
  };

  const winner = calculateWinner(board);

  useEffect(() => {
    if (!socket) return;
    
    const handleUpdate = ({ index, symbol }) => {
      setBoard(prev => {
        const next = [...prev];
        next[index] = symbol;
        return next;
      });
      setXIsNext(symbol === 'X' ? false : true);
    };

    const handleClear = () => {
      setBoard(Array(9).fill(null));
      setXIsNext(true);
    };

    socket.on('game_update', handleUpdate);
    socket.on('game_clear', handleClear);
    
    return () => {
      socket.off('game_update', handleUpdate);
      socket.off('game_clear', handleClear);
    };
  }, [socket]);

  const handleSquareClick = (idx) => {
    if (board[idx] || winner || !socket) return;
    
    const symbol = xIsNext ? 'X' : 'O';
    // Local update for instant feedback
    setBoard(prev => {
      const next = [...prev];
      next[idx] = symbol;
      return next;
    });
    setXIsNext(!xIsNext);

    // Sync with other player
    socket.emit('game_move', { roomId: currentRoomId, index: idx, symbol });
  };
  
  const handleResetGame = () => {
    if (socket) socket.emit('game_reset', { roomId: currentRoomId });
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file || !socket) return;
    
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result;
      const type = file.type.startsWith('image/') ? 'image' : 'file';
      socket.emit('send_room_message', { 
        roomId: currentRoomId, 
        message: base64, 
        type, 
        fileName: file.name 
      });
    };
    reader.readAsDataURL(file);
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];
      mediaRecorderRef.current.ondataavailable = (e) => audioChunksRef.current.push(e.data);
      mediaRecorderRef.current.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          socket.emit('send_room_message', { roomId: currentRoomId, message: reader.result, type: 'audio' });
        };
        reader.readAsDataURL(audioBlob);
      };
      mediaRecorderRef.current.start();
      setIsRecording(true);
    } catch (err) { alert("Mic access denied"); }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current) mediaRecorderRef.current.stop();
    setIsRecording(false);
  };
  
  // Close menu when clicking outside
  useEffect(() => {
    const closeMenu = () => setShowMenu(false);
    window.addEventListener('click', closeMenu);
    return () => window.removeEventListener('click', closeMenu);
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingNames]);

  const handleInput = (e) => {
    setInput(e.target.value);
    onTyping(true);
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => onTyping(false), 1500);
  };

  const handleSend = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    if (isAiMode && activeChat.type === 'room') {
      onAskAI(input);
    } else {
      onSendMessage(input);
    }
    setInput('');
    onTyping(false);
  };

  const addEmoji = (em) => {
    setInput(prev => prev + em);
    setShowEmoji(false);
  };

  const isAnonymousRoom = activeChat.type === 'room' && activeChat.target === 'anonymous';
  const isRoom = activeChat.type === 'room';

  const isAiRoom = activeChat.type === 'room' && activeChat.target === ('ai_' + user?.id);
  const peerName = isAiRoom ? 'MyGoaL AI Assistant' : (isAnonymousRoom ? 'Anonymous Chat (Global)' : (isRoom ? activeChat.target?.name : activeChat.target?.displayName));
  const peerAvatar = isAnonymousRoom || isAiRoom ? null : (isRoom ? null : activeChat.target);
  const callPeerId = activeChat.type === 'dm' ? activeChat.target?.id : null;

  return (
    <div className="flex w-full h-full overflow-hidden">
      
      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col h-full bg-transparent min-w-0 relative">
      
      {/* Active Voice Chat Banner (Mimicking the screenshot's green bar) */}
      {isAnonymousRoom && (
        <div className="bg-[#2aab6d] px-4 py-1.5 flex items-center justify-between cursor-pointer hover:bg-[#28a166] transition-colors">
          <div className="flex items-center gap-2">
            <Mic size={16} className="text-white" />
            <div className="flex -space-x-1.5">
              <div className="w-5 h-5 rounded-full bg-purple-500 border border-[#2aab6d]" />
              <div className="w-5 h-5 rounded-full bg-blue-500 border border-[#2aab6d]" />
            </div>
          </div>
          <div className="font-semibold text-white text-[13px] tracking-wide flex items-center gap-1">
            [· ANONYMOUS VOICE CHAT 🤍]
          </div>
          <Phone size={18} className="text-white transform rotate-135" />
        </div>
      )}

      {/* Chat Header */}
      <header className="flex items-center justify-between px-5 py-2.5 bg-[#17212b] border-b border-black/20 shadow-sm shrink-0 cursor-pointer hover:bg-[#202b36] transition-colors" onClick={() => setShowRightPanel(v => !v)}>
        <div className="flex items-center gap-3">
          {peerAvatar ? (
            <Avatar user={peerAvatar} size="md" />
          ) : (
            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-white text-lg ${isAiRoom ? 'bg-gradient-to-br from-blue-500 to-purple-500' : 'bg-gradient-to-br from-[#7f91a4] to-[#4c5c68]'}`}>
              {isAiRoom ? '✨' : isAnonymousRoom ? 'A' : (peerName?.charAt(0) || '#')}
            </div>
          )}
          <div>
            <h2 className="font-semibold text-white text-[15px] leading-tight">{peerName}</h2>
            <p className="text-[13px] text-[#7f91a4]">
              {isAiRoom ? 'Always online' : isAnonymousRoom ? '12.4K members, 483 online' : (activeChat.type === 'dm' ? 'last seen recently' : (activeChat.target?.type === 'channel' ? 'Channel' : 'Group Chat'))}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 md:gap-4 relative">
          <button onClick={(e) => { e.stopPropagation(); alert("Search messages (Demo)"); }} className="w-10 h-10 rounded-full flex items-center justify-center text-[#7f91a4] hover:bg-white/5 transition-colors">
            <Search size={20} />
          </button>
          {callPeerId && (
            <button onClick={(e) => { e.stopPropagation(); onStartCall(callPeerId, 'audio'); }} className="w-10 h-10 rounded-full flex items-center justify-center text-[#7f91a4] hover:bg-white/5 transition-colors hidden sm:flex">
              <Phone size={20} />
            </button>
          )}
          {callPeerId && (
            <button onClick={(e) => { e.stopPropagation(); onStartCall(callPeerId, 'video'); }} className="w-10 h-10 rounded-full flex items-center justify-center text-[#7f91a4] hover:bg-white/5 transition-colors hidden sm:flex">
              <Video size={20} />
            </button>
          )}
          <button onClick={(e) => { e.stopPropagation(); setShowMenu(!showMenu); }} className="w-10 h-10 rounded-full flex items-center justify-center text-[#7f91a4] hover:bg-white/5 transition-colors relative">
            <MoreVertical size={20} />
            {showMenu && (
              <div className="absolute top-12 right-0 bg-[#232e3c] border border-white/10 rounded-xl shadow-2xl py-1 w-48 z-50 text-[14px]">
                <div className="px-4 py-2 hover:bg-[#17212b] text-white text-left">Mute notifications</div>
                <div className="px-4 py-2 hover:bg-[#17212b] text-white text-left">Select messages</div>
                <div className="px-4 py-2 hover:bg-[#17212b] text-white text-left">Report</div>
                <div className="px-4 py-2 hover:bg-red-500/10 text-red-400 text-left">Clear history</div>
              </div>
            )}
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 lg:px-[10%] py-4 space-y-2 scrollbar-thin scrollbar-thumb-white/10 relative">
        {showGame === 'tictactoe' && (
          <div className="absolute inset-0 z-40 bg-[#0e1621]/90 flex flex-col items-center justify-center p-6 backdrop-blur-sm">
            <div className="bg-[#17212b] p-8 rounded-2xl border border-white/10 shadow-2xl w-full max-w-sm">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  <Gamepad2 size={24} className="text-blue-400" /> Tic Tac Toe
                </h3>
                <button onClick={() => setShowGame(null)} className="text-[#7f91a4] hover:text-white"><X size={20} /></button>
              </div>
              
              <div className="grid grid-cols-3 gap-2 mb-6">
                {board.map((val, idx) => (
                  <button 
                    key={idx} 
                    onClick={() => handleSquareClick(idx)}
                    className="w-full aspect-square bg-[#232e3c] hover:bg-[#2b5278] rounded-xl flex items-center justify-center text-2xl font-bold text-white transition-colors"
                  >
                    {val === 'X' ? <span className="text-blue-400">X</span> : val === 'O' ? <span className="text-red-400">O</span> : ''}
                  </button>
                ))}
              </div>

              {winner ? (
                <div className="text-center mb-4">
                  <p className="text-white font-medium mb-4">
                    {winner === 'Draw' ? "It's a Draw!" : `Player ${winner} Wins!`}
                  </p>
                  <button onClick={handleResetGame} className="w-full py-2.5 bg-blue-500 text-white rounded-xl font-semibold">Play Again</button>
                </div>
              ) : (
                <p className="text-center text-[#7f91a4] text-sm">Player <span className={xIsNext ? 'text-blue-400' : 'text-red-400'}>{xIsNext ? 'X' : 'O'}</span>'s Turn</p>
              )}
            </div>
          </div>
        )}
        <AnimatePresence initial={false}>
          {messages.map((msg, i) => {
            const myId = String(user?._id || user?.id);
            const isMine = msg.isMine || (msg.senderId && String(msg.senderId) === myId);
            const isAI = msg.type === 'ai';
            const isAnon = msg.isAnonymous;

            if (msg.type === 'system') {
              return (
                <div key={msg.id || i} className="flex justify-center my-3">
                  <span className="px-3 py-1 bg-[#18222d]/80 text-[#7f91a4] text-[12px] font-medium rounded-full">
                    {msg.message}
                  </span>
                </div>
              );
            }

            return (
              <motion.div
                key={msg.id || i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex items-end gap-2 ${isMine ? 'justify-end' : 'justify-start'}`}
              >
                {!isMine && (
                  <Avatar user={{ displayName: msg.senderName, photoURL: msg.senderAvatar }} size="sm" />
                )}

                <div className={`max-w-[75%] flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                  {!isMine && (
                    <span className={`text-[13px] font-medium mb-0.5 ml-1 ${isAI ? 'text-purple-400' : 'text-[#e26960]'}`}>
                      {isAI ? 'AI Assistant' : isAnon ? 'Anonymous' : msg.senderName}
                    </span>
                  )}
                  <div className={`
                    relative px-3 py-1.5 text-[15px] leading-relaxed shadow-sm min-w-[60px]
                    ${isMine
                      ? 'bg-[#2b5278] text-white rounded-[14px] rounded-br-sm'
                      : isAI
                        ? 'bg-[#182533] text-[#e4ecf2] rounded-[14px] rounded-bl-sm border border-purple-500/30'
                        : 'bg-[#182533] text-[#e4ecf2] rounded-[14px] rounded-bl-sm'}
                  `}>
                    { (msg.type === 'image' || (msg.message && msg.message.startsWith('data:image/'))) ? (
                      <img src={msg.message} alt="attachment" className="max-w-[250px] max-h-[300px] rounded-lg cursor-pointer hover:opacity-90 transition-opacity" onClick={() => window.open(msg.message)} />
                    ) : msg.type === 'audio' || (msg.message && msg.message.startsWith('data:audio/')) ? (
                      <div className="flex flex-col gap-1 min-w-[200px]">
                        <audio src={msg.message} controls className="h-8 w-full accent-blue-500" />
                        <span className="text-[10px] opacity-70 px-1">Voice Message</span>
                      </div>
                    ) : (msg.type === 'file' || (msg.message && msg.message.startsWith('data:application/'))) ? (
                      <div className="flex items-center gap-3 bg-black/10 p-2 rounded-lg min-w-[180px]">
                        <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center text-white shrink-0"><FileText size={20} /></div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[13px] font-medium truncate text-white">{msg.fileName || 'File Attachment'}</p>
                          <p className="text-[10px] text-[#7f91a4]">Click to download</p>
                        </div>
                        <a href={msg.message} download={msg.fileName || 'file'} className="p-1.5 text-blue-400 hover:text-blue-300 shrink-0">
                          <Download size={18} />
                        </a>
                      </div>
                    ) : (
                      <p className="whitespace-pre-wrap break-words">{msg.message}</p>
                    )}
                    
                    <div className={`flex items-center justify-end gap-1 mt-1 ${isMine ? 'text-blue-200' : 'text-[#7f91a4]'}`}>
                      <span className="text-[10px]">{formatTime(msg.timestamp)}</span>
                      {isMine && <span className="text-[10px] opacity-70">✓✓</span>}
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {typingNames.length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-end gap-2">
            <div className="w-8 h-8 rounded-full bg-[#182533] shrink-0" />
            <div className="px-4 py-2 bg-[#182533] rounded-[14px] rounded-bl-sm flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 bg-[#7f91a4] rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="w-1.5 h-1.5 bg-[#7f91a4] rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-1.5 h-1.5 bg-[#7f91a4] rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </motion.div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Bar */}
      <div className="px-4 lg:px-[10%] pb-4 pt-1 shrink-0">
        {isAiMode && isRoom && (
          <div className="flex items-center gap-2 mb-2 px-3 py-1.5 bg-purple-500/10 border border-purple-500/20 rounded-lg w-max mx-auto backdrop-blur-md">
            <Sparkles size={14} className="text-purple-400" />
            <span className="text-[13px] text-purple-300 font-medium">Gemini AI Mode Enabled</span>
          </div>
        )}
        <form onSubmit={handleSend} className="relative flex items-end gap-2 bg-[#17212b] rounded-xl shadow-sm border border-black/10">
          
          <div className="relative">
            <button type="button" onClick={() => setShowEmoji(v => !v)} className="p-3.5 text-[#7f91a4] hover:text-[#e4ecf2] transition-colors">
              <Smile size={24} />
            </button>
            <AnimatePresence>
              {showEmoji && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  className="absolute bottom-14 left-0 bg-[#242f3d] border border-black/20 rounded-xl p-3 shadow-2xl grid grid-cols-8 gap-1 z-50 w-[300px]"
                >
                  {EMOJIS.map(em => (
                    <button key={em} type="button" onClick={() => addEmoji(em)} className="text-xl hover:bg-white/10 rounded-md p-1.5 transition-colors">
                      {em}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <textarea
            value={input}
            onChange={handleInput}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend(e);
              }
            }}
            placeholder={isAiMode ? 'Ask Gemini AI...' : 'Write a message...'}
            className="flex-1 max-h-[150px] min-h-[44px] bg-transparent border-none px-1 py-3 text-[15px] text-white placeholder:text-[#7f91a4] focus:outline-none resize-none scrollbar-thin"
            rows="1"
          />

          <input type="file" id="attach-file-input" className="hidden" onChange={handleFileChange} />

          <div className="relative">
            <button type="button" onClick={() => setShowGameMenu(!showGameMenu)} className={`p-2.5 hover:bg-white/5 rounded-full transition-colors shrink-0 ${showGame ? 'text-blue-400' : 'text-[#7f91a4] hover:text-white'}`}>
              <Gamepad2 size={22} className="opacity-80" />
            </button>
            
            {showGameMenu && (
              <div className="absolute bottom-12 left-0 bg-[#232e3c] border border-white/10 rounded-xl shadow-2xl py-2 w-48 z-50 overflow-hidden">
                <div className="px-4 py-1 text-[12px] text-[#7f91a4] font-medium uppercase tracking-wider mb-1">Select Game</div>
                <button onClick={() => { setShowGame('tictactoe'); setShowGameMenu(false); }} className="w-full px-4 py-2 hover:bg-[#17212b] text-white text-left flex items-center gap-3 transition-colors">
                  <span className="text-lg">❌</span> Tic Tac Toe
                </button>
                <button onClick={() => { setShowGame('snake'); setShowGameMenu(false); }} className="w-full px-4 py-2 hover:bg-[#17212b] text-white text-left flex items-center gap-3 transition-colors">
                  <span className="text-lg">🐍</span> Snake Game
                </button>
                <button onClick={() => { setShowGame('sudoku'); setShowGameMenu(false); }} className="w-full px-4 py-2 hover:bg-[#17212b] text-white text-left flex items-center gap-3 transition-colors opacity-50 cursor-not-allowed">
                  <span className="text-lg">🧩</span> Sudoku (Soon)
                </button>
              </div>
            )}
          </div>

          <button type="button" onClick={() => document.getElementById('attach-file-input').click()} className="p-2.5 text-[#7f91a4] hover:text-white hover:bg-white/5 rounded-full transition-colors shrink-0">
            <Paperclip size={22} className="opacity-80" />
          </button>
          
          <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              type="submit"
              disabled={!input.trim()}
              className="p-3 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 disabled:opacity-0 disabled:scale-50 rounded-full text-white transition-all duration-300 shadow-lg shrink-0"
            >
              <Send size={20} className="ml-0.5" />
            </motion.button>

          {!input.trim() && (
            <button 
              type="button" 
              onMouseDown={startRecording}
              onMouseUp={stopRecording}
              onMouseLeave={stopRecording}
              className={`p-3 rounded-full transition-all duration-300 absolute right-4 shrink-0 ${isRecording ? 'text-red-500 bg-red-500/10 scale-125' : 'text-[#7f91a4] hover:text-white hover:bg-white/5'}`}
            >
              <Mic size={24} />
            </button>
          )}
        </form>
      </div>
      </div>

      {/* Right Panel */}
      {showRightPanel && (
        <div className="w-[300px] xl:w-[320px] bg-[#17212b] border-l border-black/20 shrink-0 flex flex-col hidden md:flex overflow-y-auto scrollbar-thin relative z-20">
          <div className="p-4 border-b border-black/20 flex items-center gap-4 bg-[#232e3c]">
            <button onClick={() => setShowRightPanel(false)} className="text-[#7f91a4] hover:text-white transition-colors">
              <X size={20} />
            </button>
            <h3 className="font-semibold text-white">Profile</h3>
          </div>
          
          <div className="p-6 flex flex-col items-center border-b border-black/20">
            {peerAvatar ? (
              <img src={peerAvatar.photoURL || peerAvatar.avatar} alt="Avatar" className="w-24 h-24 rounded-full object-cover mb-4 shadow-xl border border-white/10" />
            ) : (
              <div className={`w-24 h-24 rounded-full flex items-center justify-center font-bold text-white text-3xl mb-4 shadow-lg ${isAiRoom ? 'bg-gradient-to-br from-blue-500 to-purple-500' : 'bg-gradient-to-br from-[#7f91a4] to-[#4c5c68]'}`}>
                {isAiRoom ? '✨' : isAnonymousRoom ? 'A' : (peerName?.charAt(0) || '#')}
              </div>
            )}
            <h2 className="text-lg font-bold text-white text-center">{peerName}</h2>
            <p className="text-[#7f91a4] text-sm text-center mt-1">
              {isAiRoom ? 'Powered by Gemini AI' : isAnonymousRoom ? 'Global Anonymous Network' : (isRoom ? 'Public Group/Channel' : '@'+(activeChat.target?.username||'user'))}
            </p>
          </div>

          <div className="flex-1 p-4 space-y-4">
            <div className="flex items-center gap-4 text-[#7f91a4] hover:text-white cursor-pointer hover:bg-[#232e3c] p-2 rounded-lg transition-colors">
              <Bell size={20} />
              <div className="flex-1 font-medium">Notifications</div>
              <div className="w-8 h-4 bg-blue-500 rounded-full relative">
                <div className="absolute right-0.5 top-0.5 w-3 h-3 bg-white rounded-full" />
              </div>
            </div>
            {isRoom && !isAnonymousRoom && !isAiRoom && (
              <>
                <div className="flex items-center gap-4 text-[#7f91a4] hover:text-white cursor-pointer hover:bg-[#232e3c] p-2 rounded-lg transition-colors">
                  <Users size={20} />
                  <div className="flex-1 font-medium">Members</div>
                  <span className="text-sm">24K</span>
                </div>
                <div className="flex items-center gap-4 text-[#7f91a4] hover:text-white cursor-pointer hover:bg-[#232e3c] p-2 rounded-lg transition-colors">
                  <Link size={20} />
                  <div className="flex-1 font-medium text-blue-400">t.me/mygoal_{activeChat.target?.name?.toLowerCase().replace(/\s+/g,'_')}</div>
                </div>
              </>
            )}
            <div className="flex items-center gap-4 text-[#7f91a4] hover:text-white cursor-pointer hover:bg-[#232e3c] p-2 rounded-lg transition-colors">
              <ImageIcon size={20} />
              <div className="flex-1 font-medium">Shared Media</div>
              <span className="text-sm">1.2K</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChatWindow;
