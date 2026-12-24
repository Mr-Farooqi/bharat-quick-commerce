import React, { useState, useEffect, useCallback } from 'react';
import {
  Gift,
  Copy,
  Check,
  Share2,
  Wallet,
  Users,
  Sparkles,
  Truck,
  ArrowRight,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import api from '../api';

const ReferEarnCard = ({ user, config, onOpenLogin, onRefreshUser }) => {
  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [applyInput, setApplyInput] = useState('');
  const [applying, setApplying] = useState(false);
  const [applyFeedback, setApplyFeedback] = useState(null);

  const enabled = config?.referralEnabled !== false;
  const rewardType = config?.referralRewardType || 'wallet_cash';
  const referrerAmt = Number(config?.referrerRewardAmount ?? 50);
  const refereeAmt = Number(config?.refereeRewardAmount ?? 25);
  const trigger = config?.referralTrigger || 'signup';
  const minOrder = Number(config?.referralMinOrderAmount ?? 199);
  const isFreeDelivery = rewardType === 'free_delivery';

  const formatReward = (amt) =>
    isFreeDelivery ? `${amt} Free Delivery${amt === 1 ? '' : 's'}` : `₹${amt}`;

  const fetchReferralInfo = useCallback(async () => {
    if (!user) {
      setInfo(null);
      return;
    }
    setLoading(true);
    try {
      const res = await api.get('/customer/referral-info');
      if (res.data?.success) {
        setInfo(res.data.referral);
      }
    } catch {
      // ignore quietly; fallback to user fields
    } finally {
      setLoading(false);
    }
  }, [user?._id]);

  useEffect(() => {
    fetchReferralInfo();
  }, [fetchReferralInfo]);

  if (!enabled) return null;

  const referralCode = info?.referralCode || user?.referralCode || '';
  const walletBalance = Number(info?.walletBalance ?? user?.walletBalance ?? 0);
  const referralCount = Number(info?.referralCount ?? user?.referralCount ?? 0);
  const referralEarnings = Number(info?.referralEarnings ?? user?.referralEarnings ?? 0);
  const freeDeliveryCredits = Number(info?.freeDeliveryCredits ?? user?.freeDeliveryCredits ?? 0);
  const referredUsers = Array.isArray(info?.referredUsers) ? info.referredUsers : [];
  const hasReferrer = Boolean(info?.referredBy || user?.referredBy);

  const headline = config?.referralHeadline || 'Invite Friends & Earn Rewards';
  const description =
    config?.referralDescription ||
    'Share your referral code with friends. When they join BharatBasket, both of you earn instant rewards!';

  const shareText = (() => {
    const template =
      config?.referralShareText ||
      'Order fresh groceries in 10 mins on BharatBasket! Use my referral code {CODE} & get {REWARD}.';
    const baseMsg = template
      .replace(/\{CODE\}/g, referralCode || 'BHARAT')
      .replace(/\{REWARD\}/g, formatReward(refereeAmt));
    const appOrigin = typeof window !== 'undefined' && window.location?.origin?.startsWith('http')
      ? `${window.location.origin}/?ref=${encodeURIComponent(referralCode)}`
      : '';
    return appOrigin ? `${baseMsg}\n${appOrigin}` : baseMsg;
  })();

  const handleCopyCode = async () => {
    if (!referralCode) return;
    try {
      await navigator.clipboard.writeText(referralCode);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = referralCode;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    if (!referralCode) return;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'Join BharatBasket & Earn Rewards',
          text: shareText,
        });
        return;
      } catch {
        // Fallback to WhatsApp if cancelled or unsupported
      }
    }
    const waUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const handleApplyCode = async (e) => {
    e.preventDefault();
    const cleaned = applyInput.trim().toUpperCase();
    if (!cleaned) return;
    setApplying(true);
    setApplyFeedback(null);
    try {
      const res = await api.post('/customer/apply-referral', { referralCode: cleaned });
      setApplyFeedback({
        type: 'success',
        text: res.data?.message || 'Referral code applied!',
      });
      setApplyInput('');
      await fetchReferralInfo();
      if (onRefreshUser) await onRefreshUser();
    } catch (err) {
      setApplyFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Invalid referral code.',
      });
    } finally {
      setApplying(false);
    }
  };

  if (!user) {
    return (
      <div className="bg-gradient-to-br from-[#06371B] via-[#0B4D26] to-[#0E5E2F] rounded-3xl p-4 sm:p-5 text-white shadow-md border border-emerald-900/20">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#D9F99D] text-[#06371B] flex items-center justify-center shrink-0">
              <Gift className="w-5 h-5" />
            </div>
            <div>
              <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-[#D9F99D]">
                <Sparkles className="w-3 h-3" />
                Refer &amp; Earn {formatReward(referrerAmt)}
              </span>
              <h3 className="text-sm sm:text-base font-black leading-snug mt-0.5">{headline}</h3>
              <p className="text-[11px] text-emerald-100/85 mt-0.5">{description}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenLogin}
            className="px-4 py-2.5 rounded-2xl bg-[#D9F99D] hover:bg-[#BEF264] text-[#06371B] font-black text-xs flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
          >
            <span>Get Your Code</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl border border-emerald-200/80 shadow-xs overflow-hidden">
      {/* Emerald Reward Hero */}
      <div className="bg-gradient-to-br from-[#052E16] via-[#06371B] to-[#0E532B] text-white p-4 sm:p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#D9F99D] text-[#06371B] flex items-center justify-center shrink-0 shadow-xs">
              <Gift className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-black uppercase tracking-wider text-[#D9F99D]">
                  Refer &amp; Earn
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/15 text-emerald-100">
                  {trigger === 'first_order'
                    ? `Unlocks on ₹${minOrder}+ 1st Order`
                    : 'Instant Reward'}
                </span>
              </div>
              <h3 className="text-sm sm:text-base font-black tracking-tight mt-0.5">
                {headline}
              </h3>
              <p className="text-[11px] text-emerald-100/85 mt-0.5 leading-snug">
                {description}
              </p>
            </div>
          </div>
        </div>

        {/* Reward Highlights & Wallet Stats */}
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-2xl bg-white/10 border border-white/15 px-2.5 py-2.5 text-center">
            <div className="flex items-center justify-center gap-1 text-[10px] text-emerald-200 font-bold">
              {isFreeDelivery ? <Truck className="w-3 h-3" /> : <Wallet className="w-3 h-3" />}
              <span>{isFreeDelivery ? 'Free Passes' : 'Wallet'}</span>
            </div>
            <span className="text-sm sm:text-base font-black text-[#D9F99D] block mt-0.5 tabular-nums">
              {isFreeDelivery ? freeDeliveryCredits : `₹${walletBalance}`}
            </span>
          </div>

          <div className="rounded-2xl bg-white/10 border border-white/15 px-2.5 py-2.5 text-center">
            <div className="flex items-center justify-center gap-1 text-[10px] text-emerald-200 font-bold">
              <Users className="w-3 h-3" />
              <span>Invited</span>
            </div>
            <span className="text-sm sm:text-base font-black text-white block mt-0.5 tabular-nums">
              {referralCount}
            </span>
          </div>

          <div className="rounded-2xl bg-white/10 border border-white/15 px-2.5 py-2.5 text-center">
            <span className="text-[10px] text-emerald-200 font-bold block">You / Friend</span>
            <span className="text-xs sm:text-sm font-black text-white block mt-0.5 tabular-nums">
              {formatReward(referrerAmt)} / {formatReward(refereeAmt)}
            </span>
          </div>
        </div>

        {/* Referral Code & Share Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="flex-1 flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-white/10 border border-dashed border-[#D9F99D]/60">
            <div>
              <span className="text-[9px] uppercase tracking-wider font-bold text-emerald-200 block">
                Your Referral Code
              </span>
              <span className="text-sm sm:text-base font-black tracking-widest text-[#D9F99D]">
                {loading && !referralCode ? '...' : referralCode || 'GENERATING'}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopyCode}
              disabled={!referralCode}
              className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-[11px] font-black flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#D9F99D]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleShare}
            disabled={!referralCode}
            className="px-4 py-3 rounded-2xl bg-[#B4F72E] hover:bg-[#a6ea20] text-[#052E16] font-black text-xs flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer disabled:opacity-50"
          >
            <Share2 className="w-4 h-4" />
            <span>Invite &amp; Earn {formatReward(referrerAmt)}</span>
          </button>
        </div>
      </div>

      {/* Bottom Body: Wallet Note / Apply Friend Code / Referred History */}
      <div className="p-4 sm:p-5 space-y-3.5">
        {(walletBalance > 0 || freeDeliveryCredits > 0) && (
          <div className="p-3 rounded-2xl bg-[#E9F9EC] border border-[#BBF7D0] flex items-center justify-between gap-2 text-xs">
            <div className="font-bold text-[#06371B]">
              {walletBalance > 0 && (
                <span>
                  ₹{walletBalance} wallet cash ready to use at Checkout!
                </span>
              )}
              {walletBalance > 0 && freeDeliveryCredits > 0 && <span> • </span>}
              {freeDeliveryCredits > 0 && (
                <span>{freeDeliveryCredits} Free Delivery Pass available.</span>
              )}
            </div>
            {referralEarnings > 0 && (
              <span className="text-[10px] font-black text-emerald-700 shrink-0">
                Total Earned ₹{referralEarnings}
              </span>
            )}
          </div>
        )}

        {/* Apply Referral Code if not already referred */}
        {!hasReferrer ? (
          <form onSubmit={handleApplyCode} className="space-y-2">
            <label className="text-[11px] font-extrabold text-slate-700 block">
              Have a friend&apos;s referral code?
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={applyInput}
                onChange={(e) => {
                  setApplyFeedback(null);
                  setApplyInput(e.target.value.toUpperCase());
                }}
                placeholder="Enter code (e.g. BB4K92A)"
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-black uppercase tracking-wider text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600"
              />
              <button
                type="submit"
                disabled={applying || !applyInput.trim()}
                className="px-4 py-2.5 rounded-xl bg-[#06371B] hover:bg-[#0B4D26] text-white text-xs font-black cursor-pointer disabled:opacity-50"
              >
                {applying ? 'Applying...' : 'Apply'}
              </button>
            </div>
            {applyFeedback && (
              <p
                className={`text-[11px] font-bold ${
                  applyFeedback.type === 'success' ? 'text-emerald-700' : 'text-rose-600'
                }`}
              >
                {applyFeedback.text}
              </p>
            )}
          </form>
        ) : (
          <div className="flex items-center gap-2 text-[11px] font-bold text-emerald-800 bg-emerald-50/70 border border-emerald-200/80 px-3 py-2 rounded-xl">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              Referred by <strong className="font-black">{info?.referrerName || 'a Friend'}</strong>
              {info?.referralRewardGranted
                ? ' • Bonus credited!'
                : ` • Place a ₹${minOrder}+ order to unlock bonus!`}
            </span>
          </div>
        )}

        {/* Recent Referred Friends */}
        {referredUsers.length > 0 && (
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
              Recent Referrals ({referredUsers.length})
            </span>
            <div className="space-y-1.5 max-h-36 overflow-y-auto">
              {referredUsers.map((rf) => (
                <div
                  key={rf.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 font-black text-[10px] flex items-center justify-center shrink-0">
                      {(rf.name || 'F').charAt(0).toUpperCase()}
                    </div>
                    <span className="font-bold text-slate-800 truncate">{rf.name}</span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-full shrink-0 ${
                      rf.rewarded
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {rf.rewarded ? (
                      <>
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Rewarded</span>
                      </>
                    ) : (
                      <>
                        <Clock className="w-3 h-3" />
                        <span>Pending Order</span>
                      </>
                    )}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReferEarnCard;
