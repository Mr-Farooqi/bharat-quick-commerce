import React from 'react';
import { Store, Home, Check } from 'lucide-react';

const MILESTONES = [
  { key: 'placed', label: 'Placed' },
  { key: 'packing', label: 'Packing' },
  { key: 'ready', label: 'Ready' },
  { key: 'onway', label: 'On Way' },
  { key: 'delivered', label: 'Delivered' },
];

const DeliveryBikeSvg = ({ moving }) => (
  <svg
    viewBox="0 0 46 32"
    className={`w-10 h-7 sm:w-11 sm:h-8 drop-shadow-[0_2px_3px_rgba(15,23,42,0.3)] ${
      moving ? 'bb-bike-ride' : ''
    }`}
    fill="none"
    aria-hidden="true"
  >
    {/* Speed breeze lines while on the road */}
    {moving && (
      <>
        <path d="M1 12H6" stroke="#10B981" strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
        <path d="M2.5 16H7.5" stroke="#F59E0B" strokeWidth="1.5" strokeLinecap="round" opacity="0.85" />
      </>
    )}

    {/* Green Delivery Box on Rear Carrier */}
    <rect x="7" y="10" width="9.5" height="8" rx="1.8" fill="#0C831F" stroke="#0F172A" strokeWidth="1.5" />
    <path d="M10 14H13.5" stroke="#FACC15" strokeWidth="1.5" strokeLinecap="round" />

    {/* Scooter / Bike Body */}
    <path
      d="M11 22H18.5L22.5 16.5H27.5L31.5 22H34.5"
      stroke="#0F172A"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M15.5 18.5H23.5L27 12.5H30.5"
      stroke="#0F172A"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Front fairing & headlamp */}
    <path
      d="M28.5 11.5L33 17.5C33.6 18.4 33.4 19.6 32.5 20.2L30.5 21.5"
      stroke="#FACC15"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    <circle cx="33.5" cy="14" r="1.4" fill="#FDE047" stroke="#0F172A" strokeWidth="0.9" />

    {/* Rider Body & Yellow Helmet */}
    <path d="M21 15.5L23.5 10.5L28 12.5" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="24" cy="7" r="3.4" fill="#FACC15" stroke="#0F172A" strokeWidth="1.5" />
    <path d="M25.2 6.8H27.4" stroke="#0F172A" strokeWidth="1.3" strokeLinecap="round" />

    {/* Front & Rear Wheels */}
    <circle cx="11.5" cy="24.5" r="4.2" fill="#1E293B" stroke="#FFFFFF" strokeWidth="1.3" />
    <circle cx="11.5" cy="24.5" r="1.4" fill="#CBD5E1" />
    <circle cx="33" cy="24.5" r="4.2" fill="#1E293B" stroke="#FFFFFF" strokeWidth="1.3" />
    <circle cx="33" cy="24.5" r="1.4" fill="#CBD5E1" />
  </svg>
);

const DeliveryRoadTracker = ({
  percent = 18,
  stepIdx = 0,
  isDelivered = false,
  showMilestones = true,
}) => {
  const safePercent = Math.max(8, Math.min(100, Number(percent) || 18));
  const bikeLeft = isDelivered ? 93 : Math.max(8, Math.min(89, safePercent));

  return (
    <div className="space-y-2">
      {/* Slim Road Track with Moving Delivery Bike */}
      <div className="relative pt-6 pb-1 px-2">
        {/* Moving Bike Riding Right on Top of the Road */}
        <div
          style={{ left: `${bikeLeft}%` }}
          className="absolute top-0 -translate-x-1/2 z-20 transition-all duration-700 ease-out pointer-events-none"
        >
          <DeliveryBikeSvg moving={!isDelivered} />
        </div>

        {/* Store Pin (Start) + Slim Asphalt Road + Home Pin (End) */}
        <div className="relative flex items-center">
          {/* Left Store Marker */}
          <div
            className="w-6 h-6 rounded-full bg-amber-100 border-2 border-white shadow-sm flex items-center justify-center z-10 shrink-0"
            title="Store"
          >
            <Store className="w-3 h-3 text-amber-800" />
          </div>

          {/* Slim Asphalt Road */}
          <div className="relative flex-1 h-3 sm:h-3.5 -mx-1 bg-slate-800 rounded-full border border-slate-700 shadow-inner overflow-hidden">
            {/* Distance Covered Highlight */}
            <div
              style={{ width: `${safePercent}%` }}
              className="h-full rounded-full bg-gradient-to-r from-emerald-500/85 to-[#0c831f] transition-all duration-700 ease-out"
            />
            {/* Dashed Road Center Stripes */}
            <div className="absolute inset-x-1.5 top-1/2 -translate-y-1/2 border-t-[1.5px] border-dashed border-white/60 pointer-events-none" />
          </div>

          {/* Right Home Destination Marker */}
          <div
            className={`w-6 h-6 rounded-full border-2 border-white shadow-sm flex items-center justify-center z-10 shrink-0 transition-colors ${
              isDelivered ? 'bg-[#0c831f] text-white' : 'bg-slate-200 text-slate-600'
            }`}
            title="Your Address"
          >
            <Home className="w-3 h-3" />
          </div>
        </div>
      </div>

      {/* 5 Stage Checkpoints */}
      {showMilestones && (
        <div className="grid grid-cols-5 gap-1">
          {MILESTONES.map((ms, mIdx) => {
            const done = isDelivered || mIdx < stepIdx;
            const current = !isDelivered && mIdx === stepIdx;
            return (
              <div key={ms.key} className="flex flex-col items-center text-center">
                <span
                  className={`w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-black transition-all ${
                    done
                      ? 'bg-[#0c831f] text-white'
                      : current
                        ? 'bg-amber-400 text-slate-950 ring-2 ring-amber-300/60'
                        : 'bg-slate-200 text-slate-400'
                  }`}
                >
                  {done ? <Check className="w-2.5 h-2.5 stroke-[3]" /> : mIdx + 1}
                </span>
                <span
                  className={`text-[9px] mt-0.5 leading-tight truncate max-w-full ${
                    done || current ? 'font-extrabold text-slate-800' : 'font-semibold text-slate-400'
                  }`}
                >
                  {ms.label}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default DeliveryRoadTracker;
