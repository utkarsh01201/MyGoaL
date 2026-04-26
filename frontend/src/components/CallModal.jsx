import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { PhoneOff, Mic, MicOff, Video, VideoOff, Monitor } from 'lucide-react';

const CallModal = ({ callState, socket, onEnd }) => {
  const { peerId, peerName, peerAvatar, callType, mode, offer } = callState;
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const peerConnectionRef = useRef(null);
  const localStreamRef = useRef(null);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(callType === 'video');
  const [status, setStatus] = useState(mode === 'outgoing' ? 'Calling...' : 'Connecting...');

  const ICE_SERVERS = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };

  useEffect(() => {
    let pc;
    const setup = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: callType === 'video'
        });
        localStreamRef.current = stream;
        if (localVideoRef.current) localVideoRef.current.srcObject = stream;

        pc = new RTCPeerConnection(ICE_SERVERS);
        peerConnectionRef.current = pc;

        stream.getTracks().forEach(t => pc.addTrack(t, stream));

        pc.ontrack = (e) => {
          if (remoteVideoRef.current) remoteVideoRef.current.srcObject = e.streams[0];
          setStatus('Connected');
        };

        pc.onicecandidate = (e) => {
          if (e.candidate) {
            socket.emit('ice_candidate', { toUserId: peerId, candidate: e.candidate });
          }
        };

        window._peerCallbacks = {
          onAnswer: async (answer) => {
            await pc.setRemoteDescription(new RTCSessionDescription(answer));
            setStatus('Connected');
          },
          onIce: async (candidate) => {
            try { await pc.addIceCandidate(new RTCIceCandidate(candidate)); } catch {}
          },
          onReject: () => { setStatus('Call Rejected'); setTimeout(onEnd, 1200); },
          onEnd: () => onEnd()
        };

        if (mode === 'outgoing') {
          const offerDesc = await pc.createOffer();
          await pc.setLocalDescription(offerDesc);
          socket.emit('call_user', { toUserId: peerId, offer: offerDesc, callType });
        } else if (mode === 'incoming' && offer) {
          await pc.setRemoteDescription(new RTCSessionDescription(offer));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          socket.emit('call_answer', { toUserId: peerId, answer });
        }
      } catch (err) {
        console.error('Call error:', err);
        setStatus('Failed to access media');
      }
    };
    setup();

    return () => {
      localStreamRef.current?.getTracks().forEach(t => t.stop());
      peerConnectionRef.current?.close();
      window._peerCallbacks = null;
    };
  }, []);

  const toggleMic = () => {
    const track = localStreamRef.current?.getAudioTracks()[0];
    if (track) { track.enabled = !micOn; setMicOn(!micOn); }
  };

  const toggleCam = () => {
    const track = localStreamRef.current?.getVideoTracks()[0];
    if (track) { track.enabled = !camOn; setCamOn(!camOn); }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center"
    >
      <motion.div
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.9, y: 20 }}
        className="w-full max-w-2xl bg-[#17212b] rounded-3xl overflow-hidden shadow-2xl border border-slate-700"
      >
        {/* Remote video / avatar */}
        <div className="relative bg-slate-900 aspect-video flex items-center justify-center">
          <video ref={remoteVideoRef} autoPlay playsInline className="w-full h-full object-cover" />
          {status !== 'Connected' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-3xl font-bold text-white mb-4 shadow-xl">
                {peerName?.charAt(0)?.toUpperCase() || '?'}
              </div>
              <p className="text-white text-xl font-semibold">{peerName}</p>
              <p className="text-slate-400 text-sm mt-1">{status}</p>
            </div>
          )}
          {/* Local video pip */}
          {callType === 'video' && (
            <div className="absolute bottom-3 right-3 w-32 h-24 rounded-xl overflow-hidden border-2 border-slate-600 shadow-lg">
              <video ref={localVideoRef} autoPlay muted playsInline className="w-full h-full object-cover" />
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-4 py-5 px-6 bg-[#17212b]">
          <button onClick={toggleMic}
            className={`p-4 rounded-full transition-all ${micOn ? 'bg-slate-700 text-white hover:bg-slate-600' : 'bg-red-600 text-white'}`}>
            {micOn ? <Mic size={22} /> : <MicOff size={22} />}
          </button>
          {callType === 'video' && (
            <button onClick={toggleCam}
              className={`p-4 rounded-full transition-all ${camOn ? 'bg-slate-700 text-white hover:bg-slate-600' : 'bg-red-600 text-white'}`}>
              {camOn ? <Video size={22} /> : <VideoOff size={22} />}
            </button>
          )}
          <button onClick={onEnd}
            className="p-4 rounded-full bg-red-600 hover:bg-red-500 text-white transition-all shadow-lg shadow-red-900/40">
            <PhoneOff size={22} />
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default CallModal;
