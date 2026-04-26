import React, { useState, useEffect, useRef, useCallback } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/api';
import { getSocket } from '../socket/socket';
import FolderStrip from '../components/FolderStrip';
import Sidebar from '../components/Sidebar';
import ChatWindow from '../components/ChatWindow';
import CallModal from '../components/CallModal';
import IncomingCallModal from '../components/IncomingCallModal';

class ErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { hasError: false, error: null }; }
  static getDerivedStateFromError(error) { return { hasError: true, error }; }
  render() {
    if (this.state.hasError) return <div className="p-10 text-red-500 bg-black h-screen font-mono text-sm"><h2>CRASH:</h2><pre>{this.state.error?.toString()}</pre><pre>{this.state.error?.stack}</pre></div>;
    return this.props.children;
  }
}

const MainApp = () => {
  const { user, token, logout } = useAuth();
  const [users, setUsers] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [activeFolder, setActiveFolder] = useState('all');
  const [activeChat, setActiveChat] = useState(null); 
  const [messages, setMessages] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState({});
  const [typingMap, setTypingMap] = useState({});
  const [callState, setCallState] = useState(null); 
  const [incomingCall, setIncomingCall] = useState(null);
  const [pinnedChats, setPinnedChats] = useState(new Set());
  const [mutedChats, setMutedChats] = useState(new Set());
  const [archivedChats, setArchivedChats] = useState(new Set());
  const [hiddenChats, setHiddenChats] = useState(new Set());
  const socketRef = useRef(null);

  useEffect(() => {
    const socket = getSocket(token);
    socketRef.current = socket;
    socket.connect();

    socket.on('online_users', (list) => {
      const map = {};
      list.forEach(u => { map[u.userId] = u; });
      setOnlineUsers(map);
    });

    socket.on('user_status', ({ userId, status }) => {
      setOnlineUsers(prev => ({
        ...prev,
        [userId]: { ...prev[userId], status }
      }));
    });

    socket.on('receive_dm', (msg) => {
      setMessages(prev => {
        if (prev.find(m => m.id?.toString() === msg.id?.toString())) return prev;
        return [...prev, { ...msg, id: msg.id || Date.now() + Math.random() }];
      });
    });

    socket.on('receive_room_message', (msg) => {
      setMessages(prev => {
        if (prev.find(m => m.id?.toString() === msg.id?.toString())) return prev;
        return [...prev, { ...msg, id: msg.id || Date.now() + Math.random() }];
      });
    });

    socket.on('room_history', (history) => {
      setMessages(history.map(m => ({ ...m, id: m._id || m.id })));
    });

    socket.on('user_typing', ({ userId, name, isTyping }) => {
      setTypingMap(prev => ({ ...prev, [userId || name]: isTyping ? name : null }));
    });

    socket.on('incoming_call', (data) => setIncomingCall(data));
    socket.on('call_answered', ({ answer }) => window._peerCallbacks?.onAnswer?.(answer));
    socket.on('call_rejected', () => { setCallState(null); window._peerCallbacks?.onReject?.(); });
    socket.on('call_ended', () => { setCallState(null); window._peerCallbacks?.onEnd?.(); });
    socket.on('ice_candidate', ({ candidate }) => window._peerCallbacks?.onIce?.(candidate));

    return () => socket.disconnect();
  }, [token]);

  useEffect(() => {
    if (!token) return;
    Promise.all([
      api.getUsers(token).catch(() => []),
      api.getRooms(token).catch(() => [])
    ]).then(([userData, roomData]) => {
      // Remove dummy seeded data and incomplete profiles
      const dummyUsernames = ['batman', 'elon', 'ironman', 'stark', 'tony', 'bruce', 'testuser1'];
      const realUsers = Array.isArray(userData) ? userData.filter(u => 
        u.username && 
        u.displayName && 
        !dummyUsernames.includes(u.username.toLowerCase())
      ) : [];
      
      const dummyRoomNames = ['Avengers HQ', 'Daily News'];
      const realRooms = Array.isArray(roomData) ? roomData.filter(r => !dummyRoomNames.includes(r.name)) : [];

      setUsers(realUsers);
      setRooms(realRooms);
    });
  }, [token]);

  const selectChat = useCallback((type, target) => {
    setMessages([]);
    setActiveChat({ type, target });
    if (socketRef.current) {
      if (type === 'room') {
        socketRef.current.emit('join_room', typeof target === 'string' ? target : target._id);
      } else if (type === 'dm' && (user?._id || user?.id) && (target.id || target._id)) {
        const myId = String(user?._id || user?.id);
        const targetId = String(target.id || target._id);
        const dmRoomId = [myId, targetId].sort().join('_');
        socketRef.current.emit('join_room', dmRoomId);
      }
    }
  }, [user]);

  const sendMessage = useCallback((text) => {
    if (!socketRef.current || !activeChat || !text.trim()) return;
    
    let targetRoomId;
    if (activeChat.type === 'dm') {
      const myId = String(user?._id || user?.id);
      const targetId = String(activeChat.target.id || activeChat.target._id);
      targetRoomId = [myId, targetId].sort().join('_');
    } else {
      targetRoomId = typeof activeChat.target === 'string' ? activeChat.target : activeChat.target._id;
    }
    
    socketRef.current.emit('send_room_message', { roomId: targetRoomId, message: text, isAnonymous: targetRoomId === 'anonymous' });
  }, [activeChat, user]);

  const askAI = useCallback((prompt) => {
    if (!socketRef.current || !activeChat) return;
    const targetId = typeof activeChat.target === 'string' ? activeChat.target : (activeChat.target._id || activeChat.target.id);
    const roomId = activeChat.type === 'room' ? targetId : 'ai_' + (user?._id || user?.id);
    if (activeChat.type === 'room') socketRef.current.emit('ask_ai', { roomId, prompt });
  }, [activeChat, user]);

  const sendTyping = useCallback((isTyping) => {
    if (activeChat?.type === 'room') {
      const targetId = typeof activeChat.target === 'string' ? activeChat.target : activeChat.target._id;
      socketRef.current?.emit('typing', { roomId: targetId, isTyping });
    }
  }, [activeChat]);

  const startCall = useCallback((peerId, peerName, peerAvatar, callType) => {
    setCallState({ peerId, peerName, peerAvatar, callType, mode: 'outgoing' });
  }, []);

  const handleChatAction = useCallback((action, type, target) => {
    const id = type === 'dm' ? (target._id || target.id) : target._id;
    if (!id) return;

    switch (action) {
      case 'pin':
        setPinnedChats(prev => {
          const next = new Set(prev);
          if (next.has(id)) next.delete(id); else next.add(id);
          return next;
        });
        break;
      case 'mute':
        setMutedChats(prev => {
          const next = new Set(prev);
          if (next.has(id)) next.delete(id); else next.add(id);
          return next;
        });
        break;
      case 'archive':
        setArchivedChats(prev => new Set(prev).add(id));
        break;
      case 'delete':
        setHiddenChats(prev => new Set(prev).add(id));
        if (activeChat?.target?._id === id || activeChat?.target?.id === id) setActiveChat(null);
        break;
      case 'clear':
        setMessages([]);
        break;
      default:
        alert(`${action} is now active for ${target.displayName || target.name}`);
    }
  }, [activeChat]);

  const acceptCall = useCallback(() => {
    if (!incomingCall) return;
    setCallState({
      peerId: incomingCall.fromUserId,
      peerName: incomingCall.fromName,
      peerAvatar: incomingCall.fromAvatar,
      callType: incomingCall.callType,
      mode: 'incoming',
      offer: incomingCall.offer
    });
    setIncomingCall(null);
  }, [incomingCall]);

  const rejectCall = useCallback(() => {
    if (incomingCall) socketRef.current?.emit('call_reject', { toUserId: incomingCall.fromUserId });
    setIncomingCall(null);
  }, [incomingCall]);

  const endCall = useCallback(() => {
    if (callState) socketRef.current?.emit('call_end', { toUserId: callState.peerId });
    setCallState(null);
  }, [callState]);

  const currentRoomId = activeChat?.type === 'dm' 
    ? [String(user?._id || user?.id), String(activeChat.target.id || activeChat.target._id)].sort().join('_') 
    : (typeof activeChat?.target === 'string' ? activeChat.target : (activeChat?.target?._id || activeChat?.target?.id));
  const typingNames = Object.values(typingMap).filter(Boolean);

  return (
    <ErrorBoundary>
    <div className="h-screen flex bg-[#0e1621] text-white overflow-hidden selection:bg-[#2b5278]/50">
      <FolderStrip activeFolder={activeFolder} onSelectFolder={setActiveFolder} />
      
      <Sidebar
        user={user}
        users={users.filter(u => !archivedChats.has(u._id) && !hiddenChats.has(u._id))}
        rooms={rooms.filter(r => !archivedChats.has(r._id) && !hiddenChats.has(r._id))}
        activeFolder={activeFolder}
        onlineUsers={onlineUsers}
        activeChat={activeChat}
        onSelectChat={selectChat}
        onLogout={logout}
        onRoomCreated={(newRoom) => setRooms(prev => [newRoom, ...prev])}
        pinnedChats={pinnedChats}
        mutedChats={mutedChats}
        onChatAction={handleChatAction}
      />

      <div className="flex-1 flex flex-col min-w-0 relative" style={{ backgroundImage: 'url("https://telegram.org/file/464001948/1/n2pSXXZ518Q.117189/a2f77c8e6df41c19b4")', backgroundSize: 'cover', backgroundPosition: 'center' }}>
        {/* Telegram dark mode wallpaper overlay */}
        <div className="absolute inset-0 bg-[#0e1621]/90" />
        
        {activeChat ? (
          <div className="relative z-10 w-full h-full">
            <ChatWindow
              user={user}
              activeChat={activeChat}
              messages={messages}
              typingNames={typingNames}
              currentRoomId={currentRoomId}
              onSendMessage={sendMessage}
              onAskAI={askAI}
              onTyping={sendTyping}
              onStartCall={startCall}
              socket={socketRef.current}
            />
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center relative z-10 select-none">
            <div className="bg-[#17212b]/80 backdrop-blur-md px-4 py-1.5 rounded-full">
              <p className="text-[14px] font-medium text-white/80">Select a chat to start messaging</p>
            </div>
          </div>
        )}
      </div>

      <AnimatePresence>
        {callState && <CallModal callState={callState} socket={socketRef.current} onEnd={endCall} />}
        {incomingCall && !callState && <IncomingCallModal call={incomingCall} onAccept={acceptCall} onReject={rejectCall} />}
      </AnimatePresence>
    </div>
    </ErrorBoundary>
  );
};

export default MainApp;
