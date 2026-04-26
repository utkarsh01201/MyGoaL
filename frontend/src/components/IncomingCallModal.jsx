import React from 'react';
import { motion } from 'framer-motion';
import { Phone, PhoneOff, Video } from 'lucide-react';

const IncomingCallModal = ({ call, onAccept, onReject }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: -40 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -40 }}
      className="fixed top-6 right-6 z-50"
    >
      <div className="bg-[#17212b] border border-slate-700 rounded-2xl p-5 shadow-2xl w-72 backdrop-blur-xl">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-green-500 to-teal-500 flex items-center justify-center text-lg font-bold text-white shadow-md animate-pulse">
            {call.fromName?.charAt(0)?.toUpperCase() || '?'}
          </div>
          <div>
            <p className="font-semibold text-white">{call.fromName}</p>
            <p className="text-xs text-slate-400 flex items-center gap-1">
              {call.callType === 'video' ? <Video size={11} /> : <Phone size={11} />}
              Incoming {call.callType} call...
            </p>
          </div>
        </div>
        <div className="flex gap-3">
          <button
            onClick={onReject}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-medium transition-all"
          >
            <PhoneOff size={16} /> Decline
          </button>
          <button
            onClick={onAccept}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-green-600 hover:bg-green-500 text-white text-sm font-medium transition-all"
          >
            <Phone size={16} /> Accept
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export default IncomingCallModal;
