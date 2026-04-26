import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Menu, Ghost, Pin } from 'lucide-react';
import HamburgerMenu from './HamburgerMenu';

const AVATAR_COLORS = [
  'from-blue-500 to-cyan-400',
  'from-purple-500 to-pink-400',
  'from-green-500 to-teal-400',
  'from-orange-500 to-amber-400',
  'from-red-500 to-rose-400',
  'from-indigo-500 to-violet-400',
];

const getAvatarColor = (name = '') => {
  const idx = name.charCodeAt(0) % AVATAR_COLORS.length;
  return AVATAR_COLORS[idx];
};

export const Avatar = ({ user, size = 'md', isOnline }) => {
  const s = size === 'lg' ? 'w-14 h-14 text-2xl' : size === 'md' ? 'w-12 h-12 text-lg' : 'w-8 h-8 text-xs';
  const name = user?.displayName || user?.username || '?';
  const dp = user?.photoURL || user?.avatar;

  return (
    <div className="relative shrink-0">
      {dp ? (
        <img src={dp} alt={name} className={`${s} rounded-full object-cover`} />
      ) : (
        <div className={`${s} rounded-full bg-gradient-to-br ${getAvatarColor(name)} flex items-center justify-center font-bold text-white uppercase`}>
          {name.charAt(0)}
        </div>
      )}
      {isOnline !== undefined && (
        <span className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-[#17212b] ${isOnline ? 'bg-[#40a7e3]' : 'bg-slate-600'}`} />
      )}
    </div>
  );
};

const Sidebar = ({ user, users, rooms = [], activeFolder, onlineUsers, activeChat, onSelectChat, onLogout, onRoomCreated, pinnedChats = new Set(), mutedChats = new Set(), onChatAction }) => {
  const [search, setSearch] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [contextMenu, setContextMenu] = useState(null);

  useEffect(() => {
    const closeMenu = () => setContextMenu(null);
    window.addEventListener('click', closeMenu);
    return () => window.removeEventListener('click', closeMenu);
  }, []);

  const filteredUsers = users.filter(u => {
    if (activeFolder === 'gcs' || activeFolder === 'groups' || activeFolder === 'channels' || activeFolder === 'bots') return false;
    if (activeFolder === 'unread') return false;
    if (search) {
      const searchClean = search.toLowerCase().replace('@', '');
      const matchSearch = u.displayName?.toLowerCase().includes(searchClean) || u.username?.toLowerCase().includes(searchClean);
      return matchSearch;
    }
    return true;
  });

  const filteredRooms = rooms.filter(r => {
    if (activeFolder === 'personal' || activeFolder === 'bots') return false;
    if (activeFolder === 'gcs' && r.type !== 'group') return false;
    if (activeFolder === 'groups' && r.type !== 'group') return false;
    if (activeFolder === 'channels' && r.type !== 'channel') return false;
    return r.name?.toLowerCase().includes(search.toLowerCase());
  });

  const isActive = (type, target) => {
    if (!activeChat) return false;
    if (type === 'room') return activeChat.type === 'room' && (typeof activeChat.target === 'string' ? activeChat.target : activeChat.target?._id) === target;
    if (type === 'dm') return activeChat.type === 'dm' && activeChat.target?.id === target;
    return false;
  };

  return (
    <>
      <HamburgerMenu isOpen={menuOpen} onClose={() => setMenuOpen(false)} user={user} users={users} onLogout={onLogout} onRoomCreated={onRoomCreated} />
      
      <aside className="w-[340px] flex flex-col bg-[#17212b] shrink-0 border-r border-black/20">
        {/* Search Bar Area */}
        <div className="flex items-center gap-3 px-4 py-3">
          <button 
            onClick={() => setMenuOpen(true)}
            className="p-1.5 text-[#7f91a4] hover:bg-[#232e3c] rounded-full transition-colors"
          >
            <Menu size={20} />
          </button>
          
          <div className="relative flex-1">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7f91a4]" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search"
              className="w-full bg-[#242f3d] border-none rounded-full pl-10 pr-4 py-1.5 text-[15px] text-white placeholder:text-[#7f91a4] focus:outline-none focus:bg-[#2b3a4a] transition-all"
            />
          </div>
        </div>

        {/* Chat List */}
        <div className="flex-1 overflow-y-auto scrollbar-thin">
          <div className="space-y-0.5">
            {/* AI Assistant (Pinned) */}
            <motion.button
              onClick={() => onSelectChat('room', 'ai_' + user?.id)}
              className={`w-full flex items-center gap-3 px-3 py-2 transition-colors ${
                isActive('room', 'ai_' + user?.id) ? 'bg-[#2b5278]' : 'hover:bg-[#202b36]'
              }`}
            >
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center shrink-0 border border-white/10 shadow-sm">
                <span className="text-2xl">✨</span>
              </div>
              <div className="text-left flex-1 min-w-0 pr-2 border-b border-white/5 pb-2">
                <div className="flex justify-between items-baseline mb-0.5">
                  <p className="font-semibold text-[15px] text-transparent bg-clip-text bg-gradient-to-r from-blue-300 to-purple-400 truncate">MyGoaL AI Assistant</p>
                  <Pin size={12} className="text-[#7f91a4]" />
                </div>
                <p className={`text-[14px] truncate ${isActive('room', 'ai_' + user?.id) ? 'text-blue-200' : 'text-[#7f91a4]'}`}>
                  Always here to help you
                </p>
              </div>
            </motion.button>

            {/* Custom Groups and Channels */}
            {[...rooms].sort((a, b) => (pinnedChats.has(b._id) ? 1 : 0) - (pinnedChats.has(a._id) ? 1 : 0)).map(r => {
              const active = isActive('room', r._id);
              const isPinned = pinnedChats.has(r._id);
              const isMuted = mutedChats.has(r._id);
              return (
                <motion.button
                  key={r._id}
                  onClick={() => onSelectChat('room', r)}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    setContextMenu({ x: e.pageX, y: e.pageY, type: 'room', target: r });
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2 transition-colors ${
                    active ? 'bg-[#2b5278]' : 'hover:bg-[#202b36]'
                  }`}
                >
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-indigo-500 to-violet-400 flex items-center justify-center font-bold text-white uppercase text-lg shrink-0">
                    {r.name?.charAt(0) || '#'}
                  </div>
                  <div className="text-left flex-1 min-w-0 pr-2 border-b border-white/5 pb-2">
                    <div className="flex justify-between items-baseline mb-0.5">
                      <p className="font-semibold text-[15px] text-white truncate flex items-center gap-1">
                        {r.name || 'Unnamed'} {isMuted && <span className="opacity-50">🔇</span>}
                      </p>
                      <div className="flex items-center gap-1">
                        {isPinned && <Pin size={12} className="text-blue-400" />}
                        <span className={`text-[12px] ${active ? 'text-white' : 'text-[#7f91a4]'}`}>
                          {r.type === 'channel' ? 'Channel' : 'Group'}
                        </span>
                      </div>
                    </div>
                    <p className={`text-[14px] truncate ${active ? 'text-blue-200' : 'text-[#7f91a4]'}`}>
                      {r.description || `Tap to open ${r.type}`}
                    </p>
                  </div>
                </motion.button>
              );
            })}

            {/* Direct Messages */}
            {[...users].sort((a, b) => (pinnedChats.has(b._id || b.id) ? 1 : 0) - (pinnedChats.has(a._id || a.id) ? 1 : 0)).map(u => {
              const uid = u._id || u.id;
              const online = !!onlineUsers[uid];
              const active = isActive('dm', uid);
              const isPinned = pinnedChats.has(uid);
              const isMuted = mutedChats.has(uid);
              return (
                <motion.button
                  key={uid}
                  onClick={() => onSelectChat('dm', { id: uid, displayName: u.displayName, username: u.username, avatar: u.avatar, photoURL: u.photoURL })}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    setContextMenu({ x: e.pageX, y: e.pageY, type: 'dm', target: u });
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2 transition-colors ${
                    active ? 'bg-[#2b5278]' : 'hover:bg-[#202b36]'
                  }`}
                >
                  <Avatar user={u} isOnline={onlineUsers[uid]} />
                  <div className="text-left flex-1 min-w-0 pr-2 border-b border-white/5 pb-2">
                    <div className="flex justify-between items-baseline mb-0.5">
                      <p className="font-semibold text-[15px] text-white truncate flex items-center gap-1">
                        {u.displayName} {u.emojiStatus && <span>{u.emojiStatus}</span>} {isMuted && <span className="opacity-50 text-[12px]">🔇</span>}
                      </p>
                      <div className="flex items-center gap-1">
                        {isPinned && <Pin size={12} className="text-blue-400" />}
                        {active && online && <span className="text-[12px] text-blue-400 font-medium">online</span>}
                      </div>
                    </div>
                    <p className={`text-[14px] truncate ${active ? 'text-blue-200' : 'text-[#7f91a4]'}`}>
                      <span className="text-blue-400 mr-1">@{u.username}</span>: Start chatting!
                    </p>
                  </div>
                </motion.button>
              );
            })}

            {filteredUsers.length === 0 && filteredRooms.length === 0 && (
              <div className="text-center text-[#7f91a4] mt-10 text-[14px]">
                No chats found in this folder.
              </div>
            )}
          </div>
        </div>
      </aside>
      {/* Context Menu Popup */}
      <AnimatePresence>
        {contextMenu && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.1 }}
            style={{ top: contextMenu.y, left: contextMenu.x }}
            className="fixed bg-[#232e3c] border border-white/10 rounded-xl shadow-2xl py-1 w-52 z-50 text-[14px]"
            onClick={(e) => e.stopPropagation()}
          >
            <button onClick={() => { onChatAction('window', contextMenu.type, contextMenu.target); setContextMenu(null); }} className="w-full text-left px-4 py-2 hover:bg-[#17212b] text-white flex items-center gap-3"><span className="text-[#7f91a4]">📂</span> Open in new window</button>
            <button onClick={() => { onChatAction('archive', contextMenu.type, contextMenu.target); setContextMenu(null); }} className="w-full text-left px-4 py-2 hover:bg-[#17212b] text-white flex items-center gap-3"><span className="text-[#7f91a4]">📥</span> Archive</button>
            <button onClick={() => { onChatAction('pin', contextMenu.type, contextMenu.target); setContextMenu(null); }} className="w-full text-left px-4 py-2 hover:bg-[#17212b] text-white flex items-center gap-3"><span className="text-[#7f91a4]">📌</span> {pinnedChats.has(contextMenu.target?._id || contextMenu.target?.id) ? 'Unpin' : 'Pin'}</button>
            <button onClick={() => { onChatAction('mute', contextMenu.type, contextMenu.target); setContextMenu(null); }} className="w-full text-left px-4 py-2 hover:bg-[#17212b] text-white flex items-center gap-3"><span className="text-[#7f91a4]">🔇</span> {mutedChats.has(contextMenu.target?._id || contextMenu.target?.id) ? 'Unmute' : 'Mute notifications'}</button>
            <button onClick={() => { onChatAction('read', contextMenu.type, contextMenu.target); setContextMenu(null); }} className="w-full text-left px-4 py-2 hover:bg-[#17212b] text-white flex items-center gap-3"><span className="text-[#7f91a4]">✓</span> Mark as read</button>
            <button onClick={() => { onChatAction('folder', contextMenu.type, contextMenu.target); setContextMenu(null); }} className="w-full text-left px-4 py-2 hover:bg-[#17212b] text-white flex items-center gap-3"><span className="text-[#7f91a4]">📁</span> Add to folder</button>
            
            <div className="h-[1px] bg-white/10 my-1" />
            
            {contextMenu.type === 'dm' ? (
              <>
                <button onClick={() => { onChatAction('block', contextMenu.type, contextMenu.target); setContextMenu(null); }} className="w-full text-left px-4 py-2 hover:bg-red-500/10 text-red-400 flex items-center gap-3"><span className="opacity-70">🚫</span> Block user</button>
                <button onClick={() => { onChatAction('clear', contextMenu.type, contextMenu.target); setContextMenu(null); }} className="w-full text-left px-4 py-2 hover:bg-red-500/10 text-red-400 flex items-center gap-3"><span className="opacity-70">🗑️</span> Clear history</button>
                <button onClick={() => { onChatAction('delete', contextMenu.type, contextMenu.target); setContextMenu(null); }} className="w-full text-left px-4 py-2 hover:bg-red-500/10 text-red-400 flex items-center gap-3"><span className="opacity-70">🛑</span> Delete chat</button>
              </>
            ) : (
              <button onClick={() => { onChatAction('delete', contextMenu.type, contextMenu.target); setContextMenu(null); }} className="w-full text-left px-4 py-2 hover:bg-red-500/10 text-red-400 flex items-center gap-3"><span className="opacity-70">🚪</span> Leave {contextMenu.target?.type || 'group'}</button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default Sidebar;
