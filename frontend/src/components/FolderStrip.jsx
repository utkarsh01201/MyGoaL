import React from 'react';
import { 
  MessageCircle, User, Users, Hash, 
  Heart, FolderOpen, Tv, Settings2 
} from 'lucide-react';

const FOLDERS = [
  { id: 'all', icon: <MessageCircle size={24} />, label: 'All chats', badge: '171', active: true },
  { id: 'personal', icon: <User size={24} />, label: 'Personal', badge: '7' },
  { id: 'gcs', icon: <Users size={24} />, label: 'Gcs', badge: '10' },
  { id: 'groups', icon: <Users size={24} />, label: 'Groups', badge: '87' },
  { id: 'sweeties', icon: <Heart size={24} />, label: 'SWEETIES', badge: '2' },
  { id: 'unread', icon: <FolderOpen size={24} />, label: 'Unread', badge: '171' },
  { id: 'channels', icon: <Tv size={24} />, label: 'Channels', badge: '60' },
  { id: 'bots', icon: <MessageCircle size={24} />, label: 'Bots', badge: '16' },
];

const FolderStrip = ({ activeFolder, onSelectFolder }) => {
  return (
    <div className="w-[72px] bg-[#0e1621] border-r border-black/20 flex flex-col items-center py-3 shrink-0 h-full overflow-y-auto overflow-x-hidden scrollbar-none">
      
      {/* Top Left Logo */}
      <div className="mb-4 mt-1">
        <img src="/logo.png" alt="MyGoaL" className="w-[42px] h-[42px] rounded-[14px] shadow-sm object-cover" />
      </div>

      {FOLDERS.map((f) => (
        <button 
          key={f.id}
          onClick={() => onSelectFolder(f.id)}
          className={`w-[60px] h-[64px] flex flex-col items-center justify-center rounded-2xl relative mb-1 transition-colors
            ${activeFolder === f.id ? 'bg-[#2b5278] text-white' : 'text-[#7f91a4] hover:bg-[#17212b]'}
          `}
        >
          {f.icon}
          <span className="text-[10px] mt-1 font-medium">{f.label}</span>
          
          {f.badge && (
            <div className={`absolute top-1 right-1 px-1.5 min-w-[18px] h-[18px] flex items-center justify-center rounded-full text-[10px] font-bold border-2 border-[#0e1621]
              ${activeFolder === f.id ? 'bg-white text-blue-500' : 'bg-[#2b5278] text-white'}`}
            >
              {f.badge}
            </div>
          )}
        </button>
      ))}

      <div className="mt-auto pt-2">
        <button className="w-[60px] h-[64px] flex flex-col items-center justify-center rounded-2xl text-[#7f91a4] hover:bg-[#17212b] transition-colors">
          <Settings2 size={24} />
          <span className="text-[10px] mt-1 font-medium">Edit</span>
        </button>
      </div>
    </div>
  );
};

export default FolderStrip;
