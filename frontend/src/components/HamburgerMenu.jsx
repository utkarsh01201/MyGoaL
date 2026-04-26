import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Users, Hash, Contact, Phone, Bookmark, Settings, Moon, ChevronDown, X } from 'lucide-react';
import { Avatar } from './Sidebar';
import { api } from '../api/api';
import { useAuth } from '../context/AuthContext';

const HamburgerMenu = ({ isOpen, onClose, user, users = [], onLogout, onRoomCreated }) => {
  const { token, login } = useAuth();
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [modalType, setModalType] = useState(null); // 'profile', 'group', 'channel', 'settings', 'edit_profile', 'settings_detail'
  const [settingsDetail, setSettingsDetail] = useState('');
  const [formData, setFormData] = useState({ name: '', description: '', displayName: user?.displayName || '', bio: user?.bio || '', photoURL: user?.photoURL || '', emojiStatus: user?.emojiStatus || '', username: user?.username || '' });
  const emojisList = ['😀','❤️','🔥','😎','🚀','✨','🎉','💯','👑','⚽'];

  const handleCreateRoom = async (type) => {
    try {
      const room = await api.createRoom(token, { name: formData.name, description: formData.description, type });
      if (onRoomCreated) onRoomCreated(room);
      setModalType(null);
      onClose();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleUpdateProfile = async () => {
    try {
      const updatedUser = await api.updateProfile(token, { displayName: formData.displayName, bio: formData.bio, photoURL: formData.photoURL, emojiStatus: formData.emojiStatus, username: formData.username });
      login(updatedUser.user, token); // Update context
      setModalType(null);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, photoURL: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="fixed inset-0 bg-black/50 z-40" />
          <motion.div initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ type: 'tween', duration: 0.25 }} className="fixed top-0 left-0 bottom-0 w-[280px] bg-[#17212b] z-50 shadow-2xl flex flex-col">
            
            <div className="bg-[#232e3c] p-4 pt-6 pb-3 relative">
              <div className="flex items-start justify-between mb-3">
                <Avatar user={user} size="lg" />
                <button className="text-slate-400 hover:text-white transition-colors"><Moon size={20} /></button>
              </div>
              <div className="flex items-center justify-between cursor-pointer" onClick={() => setModalType('profile')}>
                <div>
                  <div className="font-semibold text-white text-[15px] flex items-center gap-2">
                    {user?.displayName || 'Unknown'}
                    {user?.emojiStatus && <span>{user.emojiStatus}</span>}
                  </div>
                  <div className="text-[#7f91a4] text-[13px]">{user?.bio || 'Set Bio'}</div>
                </div>
                <ChevronDown size={20} className="text-[#7f91a4]" />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto py-2 scrollbar-thin">
              <MenuItem icon={<User size={20} />} label="My Profile" onClick={() => setModalType('profile')} />
              <MenuItem icon={<Users size={20} />} label="New Group" onClick={() => { setFormData({...formData, name: ''}); setModalType('group'); }} />
              <MenuItem icon={<Hash size={20} />} label="New Channel" onClick={() => { setFormData({...formData, name: ''}); setModalType('channel'); }} />
              <MenuItem icon={<Contact size={20} />} label="Contacts" />
              <MenuItem icon={<Phone size={20} />} label="Calls" />
              <MenuItem icon={<Bookmark size={20} />} label="Saved Messages" />
              <MenuItem icon={<Settings size={20} />} label="Settings" onClick={() => setModalType('settings')} />
              <div className="h-[1px] bg-black/20 my-2" />
              <MenuItem icon={<Moon size={20} />} label="Night Mode" rightContent={<Toggle />} />
            </div>

            <button onClick={onLogout} className="w-full py-3 bg-red-500/10 text-red-400 hover:bg-red-500/20 font-medium transition-colors">
              Log Out
            </button>
          </motion.div>
        </>
      )}

      {/* Modals */}
      {modalType && (
        <div className="fixed inset-0 bg-black/70 z-[60] flex items-center justify-center p-4">
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="bg-[#17212b] rounded-xl w-full max-w-sm overflow-hidden shadow-2xl border border-white/10">
            <div className="flex justify-between items-center p-4 border-b border-white/5 bg-[#232e3c]">
              <h3 className="text-white font-semibold">
                {modalType === 'settings' ? 'Settings' : modalType === 'edit_profile' ? 'Edit Profile' : modalType === 'settings_detail' ? settingsDetail : modalType === 'group' ? 'New Group' : 'New Channel'}
              </h3>
              <button onClick={() => setModalType(null)} className="text-[#7f91a4] hover:text-white"><X size={20} /></button>
            </div>
            
            <div className="p-5 space-y-4">
              {modalType === 'settings' ? (
                <div className="flex flex-col">
                  <div className="flex flex-col items-center mb-6">
                    <div className="relative mb-2">
                      {formData.photoURL || user?.avatar ? (
                        <img src={formData.photoURL || user?.avatar} alt="DP" className="w-20 h-20 rounded-full object-cover shadow-lg" />
                      ) : (
                        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white text-2xl font-bold">
                          {user?.displayName?.charAt(0) || 'U'}
                        </div>
                      )}
                      <button onClick={() => setModalType('edit_profile')} className="absolute bottom-0 right-0 w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center border-2 border-[#17212b] text-white">
                        <Settings size={12} />
                      </button>
                    </div>
                    <div className="text-lg font-bold text-white flex items-center gap-1">
                      {user?.displayName} {user?.emojiStatus && <span>{user.emojiStatus}</span>}
                    </div>
                    <div className="text-[#7f91a4] text-sm">{user?.email || '+91 00000 00000'}</div>
                    <div className="text-blue-400 text-sm cursor-pointer hover:underline" onClick={() => setModalType('edit_profile')}>@{user?.username}</div>
                  </div>

                  <div className="space-y-1">
                    <SettingsItem icon={<User size={18} />} label="My Account" onClick={() => setModalType('edit_profile')} />
                    <SettingsItem icon={<Moon size={18} />} label="Notifications and Sounds" onClick={() => { setSettingsDetail('Notifications and Sounds'); setModalType('settings_detail'); }} />
                    <SettingsItem icon={<Contact size={18} />} label="Privacy and Security" onClick={() => { setSettingsDetail('Privacy and Security'); setModalType('settings_detail'); }} />
                    <SettingsItem icon={<Settings size={18} />} label="Chat Settings" onClick={() => { setSettingsDetail('Chat Settings'); setModalType('settings_detail'); }} />
                    <SettingsItem icon={<Bookmark size={18} />} label="Folders" onClick={() => { setSettingsDetail('Folders'); setModalType('settings_detail'); }} />
                    <SettingsItem icon={<Hash size={18} />} label="Advanced" onClick={() => { setSettingsDetail('Advanced'); setModalType('settings_detail'); }} />
                    <SettingsItem icon={<Users size={18} />} label="Language" rightText="English" onClick={() => { setSettingsDetail('Language'); setModalType('settings_detail'); }} />
                  </div>
                </div>
              ) : modalType === 'edit_profile' ? (
                <>
                  <div className="flex justify-between items-center mb-4">
                     <button onClick={() => setModalType('settings')} className="text-blue-400 text-sm hover:underline">← Back</button>
                  </div>
                  <div>
                    <label className="text-[12px] text-[#7f91a4] mb-1 block">Display Name</label>
                    <input value={formData.displayName} onChange={e => setFormData({...formData, displayName: e.target.value})} className="w-full bg-[#242f3d] border-none rounded-lg px-3 py-2 text-white outline-none" />
                  </div>
                  <div>
                    <label className="text-[12px] text-[#7f91a4] mb-1 block">Username (@)</label>
                    <input value={formData.username} onChange={e => setFormData({...formData, username: e.target.value})} className="w-full bg-[#242f3d] border-none rounded-lg px-3 py-2 text-white outline-none" placeholder="Must be unique" />
                  </div>
                  <div>
                    <label className="text-[12px] text-[#7f91a4] mb-1 block">Bio / Status</label>
                    <input value={formData.bio} onChange={e => setFormData({...formData, bio: e.target.value})} className="w-full bg-[#242f3d] border-none rounded-lg px-3 py-2 text-white outline-none" />
                  </div>
                  <div>
                    <label className="text-[12px] text-[#7f91a4] mb-1 block">Emoji Status</label>
                    <div className="flex items-center gap-2 flex-wrap bg-[#242f3d] p-2 rounded-lg">
                       {emojisList.map(em => (
                         <button 
                           key={em} 
                           onClick={() => setFormData({...formData, emojiStatus: em})}
                           className={`text-xl p-1.5 rounded-md transition-colors ${formData.emojiStatus === em ? 'bg-blue-500/30' : 'hover:bg-white/10'}`}
                         >
                           {em}
                         </button>
                       ))}
                       {formData.emojiStatus && (
                         <button onClick={() => setFormData({...formData, emojiStatus: ''})} className="ml-auto text-xs text-red-400 p-1 hover:bg-red-500/10 rounded">Clear</button>
                       )}
                    </div>
                  </div>
                  <div>
                    <label className="text-[12px] text-[#7f91a4] mb-1 block">Profile Picture (DP)</label>
                    <div className="flex items-center gap-3">
                      {formData.photoURL && <img src={formData.photoURL} alt="Preview" className="w-10 h-10 rounded-full object-cover shrink-0" />}
                      <label className="flex-1 cursor-pointer bg-[#242f3d] hover:bg-[#2b3a4a] transition-colors rounded-lg px-3 py-2 text-center text-sm font-medium text-blue-400">
                        Upload Image
                        <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                      </label>
                    </div>
                  </div>
                  <button onClick={handleUpdateProfile} className="w-full py-2.5 bg-[#2b5278] hover:bg-[#32608a] text-white rounded-lg font-medium mt-2">Save Profile</button>
                </>
              ) : modalType === 'settings_detail' ? (
                <>
                  <div className="flex justify-between items-center mb-4">
                     <button onClick={() => setModalType('settings')} className="text-blue-400 text-sm hover:underline">← Back to Settings</button>
                  </div>
                  <div className="space-y-4 py-2">
                    {settingsDetail === 'Notifications and Sounds' && (
                      <div className="space-y-4">
                        <SettingsToggle label="Private Chats" sub="Enabled" checked />
                        <SettingsToggle label="Groups" sub="Enabled" checked />
                        <SettingsToggle label="Channels" sub="Disabled" />
                        <div className="h-[1px] bg-white/5 my-2" />
                        <SettingsToggle label="Sound" checked />
                        <SettingsToggle label="Badge Counter" sub="Show unread count" checked />
                      </div>
                    )}
                    {settingsDetail === 'Privacy and Security' && (
                      <div className="space-y-4">
                        <SettingsItemSmall label="Two-Step Verification" right="On" />
                        <SettingsItemSmall label="Active Sessions" right="3" />
                        <div className="h-[1px] bg-white/5 my-2" />
                        <SettingsItemSmall label="Phone Number" right="Everybody" />
                        <SettingsItemSmall label="Last Seen" right="My Contacts" />
                        <SettingsItemSmall label="Profile Photo" right="Everybody" />
                        <SettingsItemSmall label="Forwarded Messages" right="Everybody" />
                      </div>
                    )}
                    {settingsDetail === 'Chat Settings' && (
                      <div className="space-y-6">
                        <div>
                          <label className="text-xs text-[#7f91a4] block mb-2">Message Text Size</label>
                          <input type="range" className="w-full accent-blue-500" min="12" max="30" defaultValue="16" />
                        </div>
                        <SettingsToggle label="Auto-Night Mode" checked />
                        <SettingsToggle label="Direct Share" />
                        <SettingsToggle label="Enable Animations" checked />
                        <button className="w-full py-2 bg-blue-500/10 text-blue-400 rounded-lg text-sm font-medium">Change Chat Background</button>
                      </div>
                    )}
                    {settingsDetail === 'Folders' && (
                      <div className="space-y-2">
                        <SettingsItemSmall label="All Chats" icon="📂" />
                        <SettingsItemSmall label="Personal" icon="👤" />
                        <SettingsItemSmall label="Groups" icon="👥" />
                        <SettingsItemSmall label="Channels" icon="📢" />
                        <button className="w-full py-3 border-2 border-dashed border-white/10 text-[#7f91a4] rounded-lg text-sm mt-4 hover:border-blue-500/50 hover:text-blue-400 transition-all">
                          + Create New Folder
                        </button>
                      </div>
                    )}
                    {settingsDetail === 'Advanced' && (
                      <div className="space-y-4">
                        <SettingsItemSmall label="Data and Storage" />
                        <SettingsItemSmall label="Connection Type" right="Auto" />
                        <SettingsToggle label="Update Automatically" checked />
                        <SettingsToggle label="System Integration" checked />
                        <SettingsToggle label="GPU Acceleration" checked />
                      </div>
                    )}
                    {settingsDetail === 'Language' && (
                      <div className="space-y-1">
                        {['English', 'Hindi', 'Spanish', 'French', 'German', 'Russian'].map(lang => (
                          <button key={lang} className="w-full flex items-center justify-between p-3 hover:bg-white/5 rounded-lg text-white group">
                            <span className="text-sm">{lang}</span>
                            <div className={`w-4 h-4 rounded-full border-2 ${lang === 'English' ? 'border-blue-500 bg-blue-500' : 'border-white/20'}`} />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="text-[12px] text-[#7f91a4] mb-1 block">{modalType === 'group' ? 'Group Name' : 'Channel Name'}</label>
                    <input autoFocus value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full bg-[#242f3d] border-none rounded-lg px-3 py-2 text-white outline-none" placeholder="e.g. Secret Base" />
                  </div>
                  <div>
                    <label className="text-[12px] text-[#7f91a4] mb-1 block">Description (Optional)</label>
                    <textarea value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} className="w-full bg-[#242f3d] border-none rounded-lg px-3 py-2 text-white outline-none resize-none" rows="2" />
                  </div>
                  <div>
                    <label className="text-[12px] text-[#7f91a4] mb-1 block">Add Members</label>
                    <div className="max-h-[120px] overflow-y-auto bg-[#242f3d] rounded-lg p-2 space-y-1 scrollbar-thin">
                      {users.length > 0 ? users.map(u => (
                        <div 
                          key={u._id} 
                          onClick={() => setSelectedMembers(prev => prev.includes(u._id) ? prev.filter(id => id !== u._id) : [...prev, u._id])}
                          className="flex items-center gap-3 p-1.5 hover:bg-[#2b3a4a] rounded cursor-pointer transition-colors"
                        >
                          <div className={`w-4 h-4 rounded border ${selectedMembers.includes(u._id) ? 'bg-blue-500 border-blue-500' : 'border-white/20'}`} />
                          <span className="text-[13px] text-white truncate">{u.displayName} (@{u.username})</span>
                        </div>
                      )) : (
                        <div className="text-[12px] text-[#7f91a4] text-center py-2">No contacts found</div>
                      )}
                    </div>
                  </div>
                  <button onClick={() => handleCreateRoom(modalType)} className="w-full py-2.5 bg-[#2b5278] hover:bg-[#32608a] text-white rounded-lg font-medium mt-2">
                    Create {modalType === 'group' ? 'Group' : 'Channel'}
                  </button>
                </>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

const MenuItem = ({ icon, label, rightContent, onClick }) => (
  <button onClick={onClick} className="w-full flex items-center justify-between px-5 py-3 hover:bg-[#232e3c] transition-colors group">
    <div className="flex items-center gap-5 text-[#7f91a4] group-hover:text-white">
      {icon}
      <span className="text-[14px] font-medium text-[#e4ecf2]">{label}</span>
    </div>
    {rightContent}
  </button>
);

const Toggle = () => (
  <div className="w-8 h-4 bg-blue-500 rounded-full relative">
    <div className="absolute right-0.5 top-0.5 w-3 h-3 bg-white rounded-full" />
  </div>
);

const SettingsItem = ({ icon, label, rightText, onClick }) => (
  <button onClick={onClick} className="w-full flex items-center justify-between px-3 py-2.5 hover:bg-[#232e3c] rounded-lg transition-colors group">
    <div className="flex items-center gap-4 text-[#7f91a4] group-hover:text-white">
      {icon}
      <span className="text-[14px] font-medium text-[#e4ecf2]">{label}</span>
    </div>
    {rightText && <span className="text-[13px] text-blue-400">{rightText}</span>}
  </button>
);

export default HamburgerMenu;
