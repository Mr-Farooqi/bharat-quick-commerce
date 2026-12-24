import React from 'react';
import {
  Gift,
  Wallet,
  Percent,
  Truck,
  Sparkles,
  Users,
  Share2,
  ShieldCheck,
} from 'lucide-react';

const REWARD_TYPE_OPTIONS = [
  {
    id: 'wallet_cash',
    title: 'Wallet Cash (₹)',
    desc: 'Direct ₹ balance credited to Wallet',
    icon: Wallet,
    unit: '₹',
  },
  {
    id: 'order_discount',
    title: 'Order Discount Credit (₹)',
    desc: 'Instant ₹ discount usable at Checkout',
    icon: Percent,
    unit: '₹',
  },
  {
    id: 'free_delivery',
    title: 'Free Delivery Passes',
    desc: 'Number of ₹0 Delivery fee orders',
    icon: Truck,
    unit: 'Passes',
  },
];

const ReferralControlSection = ({ config, updateField }) => {
  const enabled = config.referralEnabled !== false;
  const rewardType = config.referralRewardType || 'wallet_cash';
  const referrerAmt = Number(config.referrerRewardAmount ?? 50);
  const refereeAmt = Number(config.refereeRewardAmount ?? 25);
  const trigger = config.referralTrigger || 'signup';
  const minOrder = Number(config.referralMinOrderAmount ?? 199);
  const maxRedeem = Number(config.maxWalletRedeemPerOrder ?? 100);
  const isFreeDel = rewardType === 'free_delivery';

  const formatRewardText = (amt) =>
    isFreeDel ? `${amt} Free Delivery${amt === 1 ? '' : 's'}` : `₹${amt}`;

  return (
    <div className="space-y-5">
      {/* Header + Master Toggle */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
              <Gift className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black text-slate-900">
                Customer Refer &amp; Earn Program
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Decide what reward customers receive per referral, how much to grant, and when it unlocks.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => updateField('referralEnabled', !enabled)}
            className={`px-4 py-2.5 rounded-xl font-black text-xs flex items-center gap-2 transition-all cursor-pointer shrink-0 ${
              enabled
                ? 'bg-emerald-600 text-white shadow-sm hover:bg-emerald-700'
                : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
            }`}
          >
            <div
              className={`w-2.5 h-2.5 rounded-full ${
                enabled ? 'bg-[#D9F99D]' : 'bg-slate-500'
              }`}
            />
            <span>{enabled ? 'Refer & Earn ACTIVE' : 'Refer & Earn PAUSED'}</span>
          </button>
        </div>

        {/* Live Profile Preview Card */}
        <div className="rounded-2xl bg-gradient-to-br from-[#052E16] via-[#06371B] to-[#0E532B] text-white p-4 sm:p-5 border border-emerald-900/40 relative overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#D9F99D] text-[#06371B]">
              <Sparkles className="w-3 h-3" />
              Live Customer Profile Preview
            </span>
            {!enabled && (
              <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-full bg-rose-500/90 text-white">
                Hidden in Customer App
              </span>
            )}
          </div>
          <h4 className="text-base sm:text-lg font-black tracking-tight">
            {config.referralHeadline || 'Invite Friends & Earn Rewards'}
          </h4>
          <p className="text-xs text-emerald-100/85 mt-1 max-w-2xl">
            {config.referralDescription ||
              'Share your referral code with friends. When they join BharatBasket, both of you earn instant rewards!'}
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mt-4">
            <div className="rounded-xl bg-white/10 border border-white/15 px-3 py-2">
              <span className="text-[10px] text-emerald-200 font-bold block">You Earn Per Invite</span>
              <span className="text-sm sm:text-base font-black text-[#D9F99D]">
                {formatRewardText(referrerAmt)}
              </span>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/15 px-3 py-2">
              <span className="text-[10px] text-emerald-200 font-bold block">Friend Gets</span>
              <span className="text-sm sm:text-base font-black text-white">
                {formatRewardText(refereeAmt)}
              </span>
            </div>
            <div className="col-span-2 sm:col-span-1 rounded-xl bg-white/10 border border-white/15 px-3 py-2">
              <span className="text-[10px] text-emerald-200 font-bold block">Unlock Rule</span>
              <span className="text-xs sm:text-sm font-black text-white">
                {trigger === 'first_order' ? `1st Order ≥ ₹${minOrder}` : 'Instant on Signup'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Step 1: Per Referral Kya Dena Hai (Reward Type) */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-4">
        <div>
          <h4 className="text-sm font-black text-slate-900">
            1. What Reward To Give Per Referral (Reward Type)
          </h4>
          <p className="text-xs text-slate-500 mt-0.5">
            Choose what kind of benefit customers earn when referring friends.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {REWARD_TYPE_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = rewardType === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => updateField('referralRewardType', opt.id)}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-start gap-3 ${
                  active
                    ? 'border-emerald-600 bg-emerald-50/70 ring-2 ring-emerald-500/20 shadow-xs'
                    : 'border-slate-200 bg-slate-50/70 hover:bg-slate-100'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    active ? 'bg-emerald-600 text-white' : 'bg-white text-slate-600 border border-slate-200'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs sm:text-sm font-black text-slate-900">{opt.title}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">{opt.desc}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 2: Kitna Dena Hai & Trigger Timing */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-5">
        <div>
          <h4 className="text-sm font-black text-slate-900">
            2. Reward Amounts &amp; Unlock Rules (Kitna Dena Hai)
          </h4>
          <p className="text-xs text-slate-500 mt-0.5">
            Set rewards for both the referring customer and the invited friend, plus checkout redemption limit.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200">
            <label className="text-xs font-extrabold text-emerald-950 block mb-1.5">
              Referrer Earns ({isFreeDel ? 'Free Passes' : '₹'})
            </label>
            <input
              type="number"
              min="0"
              value={referrerAmt}
              onChange={(e) => updateField('referrerRewardAmount', Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3 py-2 rounded-xl bg-white border border-emerald-200 text-base font-black text-slate-900 tabular-nums"
            />
            <span className="text-[10px] text-emerald-700 font-semibold block mt-1.5">
              Given to user who shared code
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <label className="text-xs font-extrabold text-slate-800 block mb-1.5">
              New Friend Bonus ({isFreeDel ? 'Free Passes' : '₹'})
            </label>
            <input
              type="number"
              min="0"
              value={refereeAmt}
              onChange={(e) => updateField('refereeRewardAmount', Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-base font-black text-slate-900 tabular-nums"
            />
            <span className="text-[10px] text-slate-500 block mt-1.5">
              Given to friend who joined via code
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <label className="text-xs font-extrabold text-slate-800 block mb-1.5">
              Max Wallet Use / Order (₹)
            </label>
            <input
              type="number"
              min="0"
              value={maxRedeem}
              onChange={(e) => updateField('maxWalletRedeemPerOrder', Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-base font-black text-slate-900 tabular-nums"
            />
            <span className="text-[10px] text-slate-500 block mt-1.5">
              0 = Use full available wallet balance
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <label className="text-xs font-extrabold text-slate-800 block mb-1.5">
              Min 1st Order Value (₹)
            </label>
            <input
              type="number"
              min="0"
              disabled={trigger !== 'first_order'}
              value={minOrder}
              onChange={(e) => updateField('referralMinOrderAmount', Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-base font-black text-slate-900 tabular-nums disabled:opacity-50"
            />
            <span className="text-[10px] text-slate-500 block mt-1.5">
              Used when unlock rule is 1st Order
            </span>
          </div>
        </div>

        {/* Reward Trigger Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          {[
            {
              id: 'signup',
              title: 'Instant Reward on Signup / Applying Code',
              desc: 'Credits both accounts immediately when the friend verifies signup or applies code.',
              icon: Users,
            },
            {
              id: 'first_order',
              title: "Unlock After Friend's First Order",
              desc: `Rewards unlock once the invited friend places a qualifying order (≥ ₹${minOrder}).`,
              icon: ShieldCheck,
            },
          ].map((tr) => {
            const Icon = tr.icon;
            const active = trigger === tr.id;
            return (
              <button
                key={tr.id}
                type="button"
                onClick={() => updateField('referralTrigger', tr.id)}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-start gap-3 ${
                  active
                    ? 'border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-500/30'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <Icon className={`w-5 h-5 mt-0.5 shrink-0 ${active ? 'text-emerald-700' : 'text-slate-400'}`} />
                <div>
                  <div className="text-xs sm:text-sm font-black text-slate-900">{tr.title}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{tr.desc}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 3: Profile Card Text & Share Message */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <Share2 className="w-4 h-4 text-emerald-700" />
          <h4 className="text-sm font-black text-slate-900">
            3. Customer App Display Text &amp; WhatsApp Share Template
          </h4>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Card Headline</label>
            <input
              type="text"
              value={config.referralHeadline ?? ''}
              onChange={(e) => updateField('referralHeadline', e.target.value)}
              placeholder="Invite Friends & Earn Rewards"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Card Description</label>
            <input
              type="text"
              value={config.referralDescription ?? ''}
              onChange={(e) => updateField('referralDescription', e.target.value)}
              placeholder="Share your referral code with friends..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">
            Share Message Template (supports <code className="text-emerald-700">{'{CODE}'}</code> and{' '}
            <code className="text-emerald-700">{'{REWARD}'}</code>)
          </label>
          <textarea
            rows={2}
            value={config.referralShareText ?? ''}
            onChange={(e) => updateField('referralShareText', e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>
    </div>
  );
};

export default ReferralControlSection;
