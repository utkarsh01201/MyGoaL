import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  GoogleAuthProvider, 
  signInWithPopup,
  signInWithPhoneNumber,
  RecaptchaVerifier,
  signInAnonymously
} from 'firebase/auth';
import { auth } from '../config/firebase';

// ── Icons ─────────────────────────────────────────────────────────────────
const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.16v2.84C3.99 20.53 7.7 23 12 23z"/>
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.16C1.43 8.55 1 10.22 1 12s.43 3.45 1.16 4.93l3.68-2.84z"/>
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.16 7.07l3.68 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
  </svg>
);

const FacebookIcon = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5" fill="#1877F2">
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.469h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.469h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
  </svg>
);

const PhoneIcon = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5" fill="#34A853">
    <path d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1-9.4 0-17-7.6-17-17 0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1L6.6 10.8z"/>
  </svg>
);

const GhostIcon = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5" fill="#A8B3CF">
    <path d="M12 2C6.48 2 2 6.48 2 12v9l3-3 2 2 2-2 2 2 2-2 2 2 2-2 3 3v-9c0-5.52-4.48-10-10-10zm-2 9c-.83 0-1.5-.67-1.5-1.5S9.17 8 10 8s1.5.67 1.5 1.5S10.83 11 10 11zm5 0c-.83 0-1.5-.67-1.5-1.5S15.17 8 16 8s1.5.67 1.5 1.5S16.83 11 15 11z"/>
  </svg>
);

// ── Components ──────────────────────────────────────────────────────────────
const InputField = ({ type, placeholder, value, onChange }) => (
  <input
    type={type}
    placeholder={placeholder}
    value={value}
    onChange={(e) => onChange(e.target.value)}
    className="w-full bg-[#121212] border border-white/20 rounded-[3px] px-2 py-2 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-white/40 transition-colors"
  />
);

const SocialBtn = ({ icon, onClick, title }) => (
  <button 
    onClick={onClick}
    title={title}
    type="button"
    className="w-10 h-10 flex items-center justify-center bg-[#121212] border border-white/20 rounded-full hover:bg-white/10 transition-colors"
  >
    {icon}
  </button>
);

// ── Main Page ───────────────────────────────────────────────────────────────
const AuthPage = () => {
  const { login } = useAuth();
  
  // States
  const [view, setView] = useState('main'); // 'main' or 'phone'
  const [isLoginMode, setIsLoginMode] = useState(true);
  
  // Email/Password Forms
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // Phone Form
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [confirmResult, setConfirmResult] = useState(null);

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Clear error when switching modes
    setError('');
  }, [isLoginMode, view]);

  const handleFirebaseSuccess = async (userResult) => {
    try {
      const idToken = await userResult.getIdToken(true);
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/firebase`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Login failed');
      
      login(data.user, data.token);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) return setError('Email and password are required');
    setError(''); setLoading(true);

    try {
      let result;
      if (isLoginMode) {
        result = await signInWithEmailAndPassword(auth, email, password);
      } else {
        result = await createUserWithEmailAndPassword(auth, email, password);
      }
      await handleFirebaseSuccess(result.user);
    } catch (e) {
      setError(e.message.replace('Firebase:', '').trim());
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError(''); setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      await handleFirebaseSuccess(result.user);
    } catch (e) {
      setError(e.message.replace('Firebase:', '').trim());
      setLoading(false);
    }
  };

  const handleAnonymous = async () => {
    setError(''); setLoading(true);
    try {
      const result = await signInAnonymously(auth);
      await handleFirebaseSuccess(result.user);
    } catch (e) {
      setError(e.message.replace('Firebase:', '').trim());
      setLoading(false);
    }
  };

  // Phone Auth
  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      if (!window.recaptchaVerifier) {
        window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', { size: 'invisible' });
      }
      const result = await signInWithPhoneNumber(auth, phone, window.recaptchaVerifier);
      setConfirmResult(result);
      setOtpSent(true);
    } catch (e) { setError(e.message.replace('Firebase:', '').trim()); }
    setLoading(false);
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const result = await confirmResult.confirm(otp);
      await handleFirebaseSuccess(result.user);
    } catch (e) { 
      setError('Invalid OTP. Try again.'); 
      setLoading(false);
    }
  };

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#050505] flex flex-col items-center justify-center p-4 relative overflow-hidden">
      
      {/* Dynamic Professional Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute -top-[20%] -left-[10%] w-[50vw] h-[50vw] max-w-[600px] max-h-[600px] bg-[#0095f6]/15 rounded-full blur-[100px] mix-blend-screen animate-pulse" style={{ animationDuration: '4s' }} />
        <div className="absolute top-[30%] -right-[20%] w-[60vw] h-[60vw] max-w-[800px] max-h-[800px] bg-[#a855f7]/10 rounded-full blur-[120px] mix-blend-screen animate-pulse" style={{ animationDuration: '6s', animationDelay: '1s' }} />
        <div className="absolute -bottom-[20%] left-[20%] w-[40vw] h-[40vw] max-w-[500px] max-h-[500px] bg-[#2b5278]/20 rounded-full blur-[100px] mix-blend-screen animate-pulse" style={{ animationDuration: '5s', animationDelay: '2s' }} />
      </div>

      <div id="recaptcha-container" className="z-10"></div>

      <div className="w-full max-w-[1100px] flex items-center justify-center md:justify-between gap-10 z-10 px-6">
        
        {/* Left Side Hero (Visible on md and larger) */}
        <div className="hidden md:flex flex-col flex-1 max-w-[500px]">
          <h1 className="text-5xl lg:text-6xl font-bold font-['Instagram_Sans',sans-serif] leading-[1.1] mb-6 text-white tracking-tight">
            Connect with the world,<br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500">anonymously.</span>
          </h1>
          <p className="text-[#a8a8a8] text-lg mb-10 leading-relaxed">
            MyGoaL is the next generation of real-time messaging. Fast, secure, and packed with AI features. Drop in and start vibing.
          </p>
          
          <div className="flex items-center gap-5">
            <div className="flex -space-x-3">
              <div className="w-10 h-10 rounded-full border-2 border-black bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold text-xs">U</div>
              <div className="w-10 h-10 rounded-full border-2 border-black bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-white font-bold text-xs">T</div>
              <div className="w-10 h-10 rounded-full border-2 border-black bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center text-white font-bold text-xs">K</div>
            </div>
            <div className="flex flex-col">
              <span className="text-white font-semibold text-sm">Join 12,400+ users</span>
              <span className="text-[#a8a8a8] text-xs">Active right now</span>
            </div>
          </div>
        </div>

        {/* Right Side Auth Form */}
        <AnimatePresence mode="wait">
          {view === 'main' && (
            <motion.div 
              key="main"
              initial={{ opacity: 0, y: 20 }} 
              animate={{ opacity: 1, y: 0 }} 
              exit={{ opacity: 0, y: -20 }}
              className="w-full max-w-[380px] shrink-0"
            >
            {/* Top Box */}
            <div className="bg-[#000000]/80 backdrop-blur-xl sm:border border-white/10 px-10 py-8 flex flex-col items-center rounded-2xl shadow-2xl">
              <img src="/logo.png" alt="MyGoaL Logo" className="w-20 h-20 mb-4 rounded-2xl shadow-lg object-cover" />
              <h1 className="text-white text-3xl font-bold mb-8 font-['Instagram_Sans',sans-serif] tracking-tight">
                MyGoaL
              </h1>

              <form onSubmit={handleEmailSubmit} className="w-full flex flex-col gap-1.5">
                <InputField type="email" placeholder="Email or Username" value={email} onChange={setEmail} />
                <InputField type="password" placeholder="Password" value={password} onChange={setPassword} />
                
                <button 
                  type="submit" 
                  disabled={loading}
                  className="w-full bg-[#0095f6] hover:bg-[#1877f2] text-white font-semibold rounded-lg py-2 mt-3 transition-colors disabled:opacity-50"
                >
                  {loading ? 'Please wait...' : (isLoginMode ? 'Log In' : 'Sign Up')}
                </button>
              </form>

              {error && <div className="text-red-500 text-sm mt-4 text-center">{error}</div>}

              {/* OR Divider */}
              <div className="flex items-center w-full my-6">
                <div className="flex-1 h-[1px] bg-white/20"></div>
                <span className="px-4 text-[13px] font-semibold text-[#a8a8a8]">OR</span>
                <div className="flex-1 h-[1px] bg-white/20"></div>
              </div>

              {/* Providers */}
              <div className="flex items-center justify-center gap-4">
                <SocialBtn icon={<GoogleIcon />} title="Google" onClick={handleGoogle} />
                <SocialBtn icon={<FacebookIcon />} title="Facebook" onClick={() => alert('Facebook Login coming soon!')} />
                <SocialBtn icon={<PhoneIcon />} title="Phone Number" onClick={() => { setView('phone'); setError(''); }} />
                <SocialBtn icon={<GhostIcon />} title="Guest / Anonymous" onClick={handleAnonymous} />
              </div>
            </div>

            {/* Bottom Box */}
            <div className="bg-[#000000]/80 backdrop-blur-xl sm:border border-white/10 py-5 flex items-center justify-center mt-4 rounded-2xl shadow-xl">
              <p className="text-sm text-white/80">
                {isLoginMode ? "Don't have an account? " : "Have an account? "}
                <button onClick={() => setIsLoginMode(!isLoginMode)} className="text-[#0095f6] font-semibold hover:text-white transition-colors">
                  {isLoginMode ? 'Sign up' : 'Log in'}
                </button>
              </p>
            </div>
          </motion.div>
        )}

        {view === 'phone' && (
          <motion.div 
            key="phone"
            initial={{ opacity: 0, y: 20 }} 
            animate={{ opacity: 1, y: 0 }} 
            exit={{ opacity: 0, y: -20 }}
            className="w-full max-w-[380px] shrink-0"
          >
            <div className="bg-[#000000]/80 backdrop-blur-xl sm:border border-white/10 px-8 py-8 flex flex-col items-center rounded-2xl shadow-2xl relative">
              <button 
                onClick={() => { setView('main'); setOtpSent(false); setPhone(''); setOtp(''); }}
                className="absolute top-4 left-4 text-gray-400 hover:text-white"
              >
                ← Back
              </button>

              <div className="w-12 h-12 rounded-full border-2 border-white flex items-center justify-center mb-4 mt-4">
                <PhoneIcon />
              </div>
              <h2 className="text-white text-lg font-semibold mb-6">Phone Verification</h2>

              {!otpSent ? (
                <form onSubmit={handleSendOtp} className="w-full flex flex-col gap-2">
                  <InputField type="tel" placeholder="+1 234 567 8900" value={phone} onChange={setPhone} />
                  <button type="submit" disabled={loading} className="w-full bg-[#0095f6] hover:bg-[#1877f2] text-white font-semibold rounded-lg py-2 mt-2 transition-colors disabled:opacity-50">
                    {loading ? 'Sending...' : 'Send OTP'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="w-full flex flex-col gap-2">
                  <p className="text-sm text-gray-400 mb-2 text-center">Enter the code sent to {phone}</p>
                  <InputField type="text" placeholder="6-digit OTP" value={otp} onChange={setOtp} />
                  <button type="submit" disabled={loading} className="w-full bg-[#0095f6] hover:bg-[#1877f2] text-white font-semibold rounded-lg py-2 mt-2 transition-colors disabled:opacity-50">
                    {loading ? 'Verifying...' : 'Verify & Sign In'}
                  </button>
                  <button type="button" onClick={() => setOtpSent(false)} className="text-[#0095f6] text-sm font-semibold mt-4">
                    Change Phone Number
                  </button>
                </form>
              )}
              
              {error && <div className="text-red-500 text-sm mt-4 text-center">{error}</div>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      </div>
      
    </div>
  );
};

export default AuthPage;
