import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ShieldCheck,
  Mail,
  User,
  Phone,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  Gift
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useConfig } from '../context/ConfigContext';

const IndiaFlagSvg = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5 rounded-full shrink-0 shadow-2xs" aria-hidden="true">
    <clipPath id="inFlagClip">
      <circle cx="12" cy="12" r="11" />
    </clipPath>
    <g clipPath="url(#inFlagClip)">
      <rect x="0" y="0" width="24" height="8" fill="#FF9933" />
      <rect x="0" y="8" width="24" height="8" fill="#FFFFFF" />
      <rect x="0" y="16" width="24" height="8" fill="#138808" />
      <circle cx="12" cy="12" r="2.6" fill="none" stroke="#000080" strokeWidth="1" />
    </g>
  </svg>
);

const BrandWordmark = ({ config }) => {
  const prefix = config?.brandPrefix || 'Bharat';
  const suffix = config?.brandSuffix || 'Basket';
  return (
    <div className="flex flex-col items-center select-none">
      {/* Basket speed icon */}
      <div className="flex items-center gap-1 mb-0.5">
        <div className="flex flex-col gap-[2px]">
          <span className="w-3 h-[2px] rounded-full bg-[#F97316]" />
          <span className="w-4 h-[2px] rounded-full bg-[#F97316]" />
        </div>
        <img
          src={config?.logoUrl || '/logo.webp'}
          alt={`${prefix}${suffix}`}
          className="w-7 h-7 object-contain rounded-lg"
        />
      </div>
      <div className="relative inline-flex items-baseline font-black italic tracking-tight text-[24px] leading-none">
        <span className="text-[#0B4619]">{prefix}</span>
        <span className="text-[#F97316]">{suffix}</span>
        <svg viewBox="0 0 120 10" className="w-28 h-2.5 absolute -bottom-2 left-1/2 -translate-x-1/2" fill="none">
          <path d="M4 6C36 2 84 2 116 7" stroke="#65A30D" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      </div>
    </div>
  );
};

const LoginModal = ({ isOpen, onClose, onLoginSuccess }) => {
  const {
    requestCustomerEmailOtp,
    requestCustomerSignupEmailOtp,
    verifyCustomerEmailOtp,
  } = useAuth();
  const { config } = useConfig();

  const [step, setStep] = useState('phone'); // 'phone' | 'signup_details' | 'otp'
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [referralCode, setReferralCode] = useState(() => {
    try {
      return new URLSearchParams(window.location.search).get('ref')?.toUpperCase() || '';
    } catch {
      return '';
    }
  });
  const [showPassword, setShowPassword] = useState(false);
  const [maskedEmail, setMaskedEmail] = useState('');
  const [maskedPhone, setMaskedPhone] = useState('');
  const [isNewSignup, setIsNewSignup] = useState(false);

  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [resendTimer, setResendTimer] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const otpRefs = useRef([]);

  useEffect(() => {
    if (!isOpen) {
      setStep('phone');
      setError('');
      setPassword('');
      setShowPassword(false);
      setOtpDigits(['', '', '', '', '', '']);
      setLoading(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const t = setInterval(() => {
      setResendTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [resendTimer]);

  if (!isOpen) return null;

  const cleanDigits = phone.replace(/\D/g, '').slice(0, 10);

  const handlePhoneContinue = async (e) => {
    e.preventDefault();
    if (cleanDigits.length !== 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await requestCustomerEmailOtp(cleanDigits);
      if (res?.needsRegistration) {
        setIsNewSignup(true);
        setMaskedPhone(res.maskedPhone || `+91 ${cleanDigits.slice(0, 2)}******${cleanDigits.slice(-2)}`);
        setStep('signup_details');
      } else {
        setIsNewSignup(false);
        setMaskedEmail(res.maskedEmail || '');
        setMaskedPhone(res.maskedPhone || `+91 ${cleanDigits.slice(0, 2)}******${cleanDigits.slice(-2)}`);
        setOtpDigits(['', '', '', '', '', '']);
        setResendTimer(30);
        setStep('otp');
        setTimeout(() => otpRefs.current[0]?.focus(), 120);
      }
    } catch (err) {
      const msg =
        err.code === 'ECONNABORTED'
          ? 'Email server took too long to respond. Please try again in a moment.'
          : err.response?.data?.message || err.message || 'Could not send OTP to registered email.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSignupSendOtp = async (e) => {
    e.preventDefault();
    if (!name.trim() || name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (cleanDigits.length !== 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Please enter a valid email address to receive your OTP.');
      return;
    }
    if (!password || password.length < 6) {
      setError('Please create a password with at least 6 characters.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await requestCustomerSignupEmailOtp({
        phone: cleanDigits,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        referralCode: referralCode.trim().toUpperCase(),
      });
      setIsNewSignup(true);
      setMaskedEmail(res.maskedEmail || email.trim());
      setMaskedPhone(res.maskedPhone || `+91 ${cleanDigits.slice(0, 2)}******${cleanDigits.slice(-2)}`);
      setOtpDigits(['', '', '', '', '', '']);
      setResendTimer(30);
      setStep('otp');
      setTimeout(() => otpRefs.current[0]?.focus(), 120);
    } catch (err) {
      const msg =
        err.code === 'ECONNABORTED'
          ? 'Email server took too long to respond. Please try again in a moment.'
          : err.response?.data?.message || err.message || 'Could not send verification OTP.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (index, val) => {
    const onlyDigits = val.replace(/\D/g, '');
    if (!onlyDigits) {
      const next = [...otpDigits];
      next[index] = '';
      setOtpDigits(next);
      return;
    }

    if (onlyDigits.length > 1) {
      // Handle multi-digit paste
      const chars = onlyDigits.slice(0, 6).split('');
      const next = ['', '', '', '', '', ''];
      chars.forEach((c, idx) => {
        next[idx] = c;
      });
      setOtpDigits(next);
      const focusIdx = Math.min(5, chars.length);
      otpRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...otpDigits];
    next[index] = onlyDigits[0];
    setOtpDigits(next);
    if (index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    const code = otpDigits.join('');
    if (code.length !== 6) {
      setError('Please enter all 6 digits from your email.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await verifyCustomerEmailOtp({ phone: cleanDigits, otp: code });
      onClose();
      if (onLoginSuccess) onLoginSuccess();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Invalid or expired OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendTimer > 0 || loading) return;
    setError('');
    setLoading(true);
    try {
      if (isNewSignup) {
        await requestCustomerSignupEmailOtp({
          phone: cleanDigits,
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          referralCode: referralCode.trim().toUpperCase(),
        });
      } else {
        await requestCustomerEmailOtp(cleanDigits);
      }
      setOtpDigits(['', '', '', '', '', '']);
      setResendTimer(30);
      setTimeout(() => otpRefs.current[0]?.focus(), 120);
    } catch (err) {
      const msg =
        err.code === 'ECONNABORTED'
          ? 'Email server took too long to respond. Please try again in a moment.'
          : err.response?.data?.message || 'Failed to resend OTP.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const formattedTimer = `00:${String(resendTimer).padStart(2, '0')}`;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center sm:p-4">
      <div className="w-full h-[100dvh] sm:h-auto sm:max-h-[92dvh] sm:max-w-[390px] sm:rounded-[34px] bg-[#E8F7EA] flex flex-col justify-between overflow-y-auto overflow-x-hidden shadow-2xl relative">
        {/* ================= SCREEN 1: PHONE ENTRY ================= */}
        {step === 'phone' && (
          <>
            {/* Top Mint Section with Skip + Logo + Rider Mascot */}
            <div className="relative pt-4 sm:pt-5 px-5 flex flex-col items-center">
              <button
                type="button"
                onClick={onClose}
                className="self-end text-xs font-extrabold text-[#14532D] hover:text-[#052E16] px-2 py-1 rounded-lg hover:bg-white/50 transition-colors cursor-pointer"
              >
                Skip
              </button>

              <div className="mt-0.5 mb-2">
                <BrandWordmark config={config} />
              </div>

              <div className="w-full max-w-[270px] -mb-6 relative z-0 flex justify-center">
                <img
                  src="/login-rider-scooter.jpg"
                  alt="BharatBasket Express Rider"
                  className="w-full h-56 sm:h-60 object-cover object-top rounded-3xl mix-blend-multiply"
                />
              </div>
            </div>

            {/* Curved Dark Emerald Bottom Sheet */}
            <div className="relative z-10 mt-auto">
              {/* Sweeping Top Curve */}
              <svg
                viewBox="0 0 390 34"
                className="w-full h-7 sm:h-8 block -mb-[1px]"
                preserveAspectRatio="none"
              >
                <path
                  d="M0,18 C110,-6 250,34 390,10 L390,34 L0,34 Z"
                  fill="#06371B"
                />
              </svg>

              <div className="bg-[#06371B] px-6 pt-1 pb-6 text-white space-y-4">
                <div className="text-center space-y-1">
                  <h2 className="text-[24px] sm:text-[26px] font-black italic leading-[1.12] tracking-tight">
                    Fresh Groceries,
                    <br />
                    <span className="text-[#C8FA32] relative inline-block">
                      Delivered Fast.
                      <svg
                        viewBox="0 0 110 8"
                        className="w-24 h-2 absolute -bottom-1 right-0"
                        fill="none"
                      >
                        <path d="M2 5C35 2 75 2 108 6" stroke="#C8FA32" strokeWidth="2.4" strokeLinecap="round" />
                      </svg>
                    </span>
                  </h2>
                  <p className="text-xs text-emerald-100/90 font-semibold pt-2">
                    Login or Sign up to get started
                  </p>
                </div>

                {error && (
                  <div className="p-2.5 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-100 text-[11px] font-bold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-300" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handlePhoneContinue} className="space-y-3">
                  {/* White Phone Number Input Bar */}
                  <div className="bg-white rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5 shadow-lg">
                    <div className="flex items-center gap-1.5 pr-2.5 border-r border-slate-200 shrink-0">
                      <IndiaFlagSvg />
                      <span className="text-xs sm:text-sm font-black text-slate-900">+91</span>
                      <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                    </div>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      required
                      value={phone}
                      onChange={(e) => {
                        setError('');
                        setPhone(e.target.value.replace(/\D/g, '').slice(0, 10));
                      }}
                      placeholder="Enter mobile number"
                      className="w-full bg-transparent text-sm font-bold text-slate-900 placeholder-slate-400 focus:outline-none tracking-wide"
                    />
                  </div>

                  {/* Bright Lime Continue CTA */}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3.5 rounded-2xl bg-[#B4F72E] hover:bg-[#a6ea20] active:scale-[0.99] text-[#052E16] font-black text-sm shadow-[0_8px_22px_rgba(180,247,46,0.28)] flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-60"
                  >
                    <span>{loading ? 'Sending OTP to Email...' : 'Continue'}</span>
                    {!loading && <ArrowRight className="w-4 h-4 stroke-[2.5]" />}
                  </button>
                </form>

                <div className="pt-0.5 text-center space-y-2">
                  <p className="text-xs text-emerald-100/90 font-semibold">
                    New to BharatBasket?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setError('');
                        setIsNewSignup(true);
                        setStep('signup_details');
                      }}
                      className="text-[#C8FA32] underline font-black hover:text-white cursor-pointer"
                    >
                      Register Now
                    </button>
                  </p>
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-100">
                    <ShieldCheck className="w-4 h-4 text-[#B4F72E]" />
                    <span>Safe &amp; Secure Email OTP Login</span>
                  </div>
                  <p className="text-[10px] text-emerald-200/70 leading-relaxed max-w-[260px] mx-auto">
                    By continuing, you agree to our{' '}
                    <span className="text-[#C8FA32] font-bold">Terms of Service</span> &amp;{' '}
                    <span className="text-[#C8FA32] font-bold">Privacy Policy</span>
                  </p>
                </div>
              </div>
            </div>
          </>
        )}

        {/* ================= SCREEN 1B: REGISTER (Create Your Account) ================= */}
        {step === 'signup_details' && (
          <>
            <div className="relative pt-3.5 sm:pt-4 px-5 flex flex-col items-center">
              <div className="w-full flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setStep('phone');
                  }}
                  className="p-2 -ml-2 rounded-full hover:bg-white/60 text-[#06371B] cursor-pointer"
                  aria-label="Back to Login"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="text-xs font-extrabold text-[#14532D] px-2 py-1 rounded-lg hover:bg-white/50 cursor-pointer"
                >
                  Skip
                </button>
              </div>

              <div className="-mt-3 mb-1">
                <BrandWordmark config={config} />
              </div>

              <div className="w-full max-w-[235px] -mb-6 relative z-0 flex justify-center">
                <img
                  src="/register-mascot.jpg"
                  alt="Create Your BharatBasket Account"
                  className="w-full h-44 sm:h-48 object-cover object-top rounded-3xl mix-blend-multiply"
                />
              </div>
            </div>

            <div className="relative z-10 mt-auto">
              <svg viewBox="0 0 390 34" className="w-full h-6 sm:h-7 block -mb-[1px]" preserveAspectRatio="none">
                <path d="M0,18 C110,-6 250,34 390,10 L390,34 L0,34 Z" fill="#06371B" />
              </svg>

              <div className="bg-[#06371B] px-5 sm:px-6 pt-0.5 pb-6 text-white space-y-3">
                <div className="text-center space-y-1">
                  <h2 className="text-[22px] sm:text-[24px] font-black italic tracking-tight text-white">
                    Create Your Account
                  </h2>
                  <p className="text-[11px] text-emerald-100/85 leading-snug max-w-[260px] mx-auto">
                    Join BharatBasket and start shopping fresh groceries at your doorstep.
                  </p>
                </div>

                {error && (
                  <div className="p-2.5 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-100 text-[11px] font-bold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-300" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleSignupSendOtp} className="space-y-2.5">
                  {/* 1. Full Name */}
                  <div className="bg-white rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5 shadow-md">
                    <User className="w-4 h-4 text-[#14532D] shrink-0" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => {
                        setError('');
                        setName(e.target.value);
                      }}
                      placeholder="Full Name"
                      className="w-full bg-transparent text-xs sm:text-sm font-bold text-slate-900 placeholder-slate-400 focus:outline-none"
                    />
                  </div>

                  {/* 2. Mobile Number (+91) */}
                  <div className="bg-white rounded-2xl px-3.5 py-2.5 flex items-center gap-2 shadow-md">
                    <div className="flex items-center gap-1 pr-2 border-r border-slate-200 shrink-0">
                      <Phone className="w-3.5 h-3.5 text-[#14532D] shrink-0" />
                      <span className="text-xs sm:text-sm font-black text-slate-900">+91</span>
                      <ChevronDown className="w-3 h-3 text-slate-500" />
                    </div>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      required
                      value={phone}
                      onChange={(e) => {
                        setError('');
                        setPhone(e.target.value.replace(/\D/g, '').slice(0, 10));
                      }}
                      placeholder="Mobile Number"
                      className="w-full bg-transparent text-xs sm:text-sm font-bold text-slate-900 placeholder-slate-400 focus:outline-none tracking-wide"
                    />
                  </div>

                  {/* 3. Email Address (Required for OTP verification) */}
                  <div className="bg-white rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5 shadow-md">
                    <Mail className="w-4 h-4 text-[#14532D] shrink-0" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => {
                        setError('');
                        setEmail(e.target.value);
                      }}
                      placeholder="Email Address (for OTP verification)"
                      className="w-full bg-transparent text-xs sm:text-sm font-bold text-slate-900 placeholder-slate-400 focus:outline-none"
                    />
                  </div>

                  {/* 4. Create Password */}
                  <div className="bg-white rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5 shadow-md">
                    <Lock className="w-4 h-4 text-[#14532D] shrink-0" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => {
                        setError('');
                        setPassword(e.target.value);
                      }}
                      placeholder="Create Password"
                      className="w-full bg-transparent text-xs sm:text-sm font-bold text-slate-900 placeholder-slate-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="text-slate-400 hover:text-slate-700 shrink-0 cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  {/* 5. Optional Referral Code */}
                  {config?.referralEnabled !== false && (
                    <div className="bg-white/95 rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5 shadow-md">
                      <Gift className="w-4 h-4 text-[#14532D] shrink-0" />
                      <input
                        type="text"
                        value={referralCode}
                        onChange={(e) => {
                          setError('');
                          setReferralCode(e.target.value.toUpperCase());
                        }}
                        placeholder="Referral Code (Optional)"
                        className="w-full bg-transparent text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-900 placeholder-slate-400 focus:outline-none"
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 rounded-2xl bg-[#B4F72E] hover:bg-[#a6ea20] active:scale-[0.99] text-[#052E16] font-black text-sm shadow-[0_8px_22px_rgba(180,247,46,0.28)] flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-60 mt-1"
                  >
                    <span>{loading ? 'Sending OTP to Email...' : 'Register Now'}</span>
                    {!loading && <ArrowRight className="w-4 h-4 stroke-[2.5]" />}
                  </button>
                </form>

                <p className="text-center text-xs text-emerald-100/90 font-semibold pt-0.5">
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setIsNewSignup(false);
                      setStep('phone');
                    }}
                    className="text-[#C8FA32] underline font-black hover:text-white cursor-pointer"
                  >
                    Login
                  </button>
                </p>
              </div>
            </div>
          </>
        )}

        {/* ================= SCREEN 2: VERIFY EMAIL OTP ================= */}
        {step === 'otp' && (
          <>
            {/* Top Mint Section with Back Arrow + Logo + Shield Phone Rider */}
            <div className="relative pt-4 sm:pt-5 px-5 flex flex-col items-center">
              <div className="w-full flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setStep(isNewSignup ? 'signup_details' : 'phone');
                  }}
                  className="p-2 -ml-2 rounded-full hover:bg-white/60 text-slate-900 transition-colors cursor-pointer"
                  aria-label="Back"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="w-8" />
              </div>

              <div className="-mt-2 mb-2">
                <BrandWordmark config={config} />
              </div>

              <div className="w-full max-w-[240px] -mb-3 relative z-0 flex justify-center">
                <img
                  src="/login-rider-otp.jpg"
                  alt="Verify OTP"
                  className="w-full h-52 sm:h-56 object-cover object-top rounded-3xl mix-blend-multiply"
                />
              </div>
            </div>

            {/* Crisp White Rounded Bottom Sheet */}
            <div className="relative z-10 mt-auto bg-white rounded-t-[30px] px-5 sm:px-6 pt-6 pb-7 shadow-[0_-10px_30px_rgba(6,55,27,0.08)] space-y-4">
              <div className="text-center space-y-1">
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">Verify OTP</h2>
                <p className="text-xs text-slate-500 font-medium">
                  Enter the 6-digit code sent to your email
                </p>
                <p className="text-sm font-black text-slate-900 tracking-tight break-all">
                  {maskedEmail || email}
                </p>
                {maskedPhone && (
                  <span className="inline-block text-[10px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                    Mobile: {maskedPhone}
                  </span>
                )}
              </div>

              {error && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleVerifyOtp} className="space-y-4">
                {/* 6 Individual OTP Boxes */}
                <div className="flex items-center justify-center gap-2">
                  {otpDigits.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => (otpRefs.current[idx] = el)}
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={digit}
                      onChange={(e) => handleOtpChange(idx, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                      aria-label={`OTP digit ${idx + 1}`}
                      className={`w-11 h-12 sm:w-12 sm:h-12 rounded-xl border-2 text-center text-lg font-black text-slate-900 focus:outline-none transition-all ${
                        digit
                          ? 'border-[#16A34A] bg-emerald-50/40'
                          : 'border-slate-200 bg-slate-50 focus:border-[#16A34A] focus:bg-white'
                      }`}
                    />
                  ))}
                </div>

                {/* Resend OTP Countdown */}
                <div className="text-center text-xs font-bold text-slate-500">
                  {resendTimer > 0 ? (
                    <span>
                      Resend OTP in{' '}
                      <span className="text-[#16A34A] font-black tabular-nums">{formattedTimer}</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleResendOtp}
                      disabled={loading}
                      className="text-[#16A34A] hover:underline font-black cursor-pointer disabled:opacity-50"
                    >
                      Resend OTP to Email
                    </button>
                  )}
                </div>

                {/* Bright Lime Verify & Continue CTA */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 rounded-2xl bg-[#B4F72E] hover:bg-[#a6ea20] active:scale-[0.99] text-[#052E16] font-black text-sm shadow-[0_8px_22px_rgba(180,247,46,0.35)] transition-all cursor-pointer disabled:opacity-60"
                >
                  {loading ? 'Verifying OTP...' : isNewSignup ? 'Verify & Register' : 'Verify & Continue'}
                </button>
              </form>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default LoginModal;
