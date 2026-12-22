import React from 'react';

/* Custom Illustrated SVG Icons matching Customer App's floating pill style */
const OrdersNavIcon = () => (
  <svg viewBox="0 0 36 36" className="w-7 h-7 sm:w-8 sm:h-8" fill="none">
    <path
      d="M13 13.5V11C13 8.23858 15.2386 6 18 6C20.7614 6 23 8.23858 23 11V13.5"
      stroke="#1E293B"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <path
      d="M7.5 13.5H28.5L26.8 27.5C26.6 28.9 25.4 30 24 30H12C10.6 30 9.4 28.9 9.2 27.5L7.5 13.5Z"
      fill="#FACC15"
      stroke="#1E293B"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    <path d="M8.5 17H27.5" stroke="#1E293B" strokeWidth="2" />
    <path
      d="M14 22.5L16.8 25L22 19.8"
      stroke="#1E293B"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const SelfDeliverNavIcon = () => (
  <svg viewBox="0 0 36 36" className="w-7 h-7 sm:w-8 sm:h-8" fill="none">
    <rect
      x="6"
      y="10"
      width="16"
      height="13"
      rx="2.5"
      fill="#DDD6FE"
      stroke="#1E293B"
      strokeWidth="2.1"
    />
    <path
      d="M22 14H26.8C27.6 14 28.3 14.4 28.7 15.1L30.5 18.2V23H22V14Z"
      fill="#FFFFFF"
      stroke="#1E293B"
      strokeWidth="2.1"
      strokeLinejoin="round"
    />
    <circle cx="12" cy="25.5" r="3" fill="#FACC15" stroke="#1E293B" strokeWidth="2.1" />
    <circle cx="26" cy="25.5" r="3" fill="#FACC15" stroke="#1E293B" strokeWidth="2.1" />
    <path d="M10.5 16.5H17.5" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

const InventoryNavIcon = () => (
  <svg viewBox="0 0 36 36" className="w-7 h-7 sm:w-8 sm:h-8" fill="none">
    <circle cx="12.5" cy="12.5" r="4.5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.2" />
    <circle cx="23.5" cy="12.5" r="4.5" fill="#FED7AA" stroke="#1E293B" strokeWidth="2.2" />
    <circle cx="12.5" cy="23.5" r="4.5" fill="#FED7AA" stroke="#1E293B" strokeWidth="2.2" />
    <circle cx="23.5" cy="23.5" r="4.5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.2" />
  </svg>
);

const StoreNavIcon = () => (
  <svg viewBox="0 0 36 36" className="w-7 h-7 sm:w-8 sm:h-8" fill="none">
    <rect
      x="7"
      y="14"
      width="22"
      height="15.5"
      rx="2.5"
      fill="#FFFFFF"
      stroke="#1E293B"
      strokeWidth="2.1"
    />
    <path
      d="M5.5 13.5L8.2 7.5H27.8L30.5 13.5C30.5 15.4 29 16.8 27.2 16.8C25.5 16.8 24.2 15.6 24 14C23.8 15.6 22.5 16.8 20.8 16.8C19.2 16.8 18 15.6 17.8 14C17.6 15.6 16.3 16.8 14.8 16.8C13.2 16.8 12 15.6 11.8 14C11.6 15.6 10.3 16.8 8.8 16.8C7 16.8 5.5 15.4 5.5 13.5Z"
      fill="#FB7185"
      stroke="#1E293B"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path d="M12.5 7.5L11.8 14M18 7.5V14M23.5 7.5L24.2 14" stroke="#FFF1F2" strokeWidth="1.6" />
    <path
      d="M18 19.5L19.1 21.8L21.6 22.1L19.8 23.8L20.2 26.3L18 25.1L15.8 26.3L16.2 23.8L14.4 22.1L16.9 21.8L18 19.5Z"
      fill="#F43F5E"
      stroke="#1E293B"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
  </svg>
);

const SupportHeadsetIcon = () => (
  <svg viewBox="0 0 28 28" className="w-6 h-6 sm:w-7 sm:h-7" fill="none">
    <path
      d="M6.5 14.5V13.5C6.5 9.35786 9.85786 6 14 6C18.1421 6 21.5 9.35786 21.5 13.5V14.5"
      stroke="#FFFFFF"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <rect x="4.5" y="13.5" width="3.5" height="6.5" rx="1.75" fill="#FFFFFF" />
    <rect x="20" y="13.5" width="3.5" height="6.5" rx="1.75" fill="#FFFFFF" />
    <path
      d="M21 19.5C21 21.433 19.433 23 17.5 23H14.5"
      stroke="#FFFFFF"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <circle cx="13.5" cy="23" r="1.4" fill="#FFFFFF" />
  </svg>
);

const SellerBottomNavigation = ({
  activeTab,
  setActiveTab,
  onOpenSupport,
  unreadSupportCount = 0,
  selfDeliverCount = 0,
}) => {
  const navItems = [
    { id: 'dashboard', label: 'Orders', Icon: OrdersNavIcon },
    { id: 'self_deliver', label: 'Self Deliver', Icon: SelfDeliverNavIcon, badgeCount: selfDeliverCount },
    { id: 'inventory', label: 'Inventory', Icon: InventoryNavIcon },
    { id: 'settings', label: 'Store', Icon: StoreNavIcon, activeRose: true },
  ];

  return (
    <nav
      aria-label="Seller Bottom Navigation"
      className="fixed bottom-2.5 sm:bottom-4 inset-x-0 z-40 px-2 sm:px-4 flex items-center justify-center pointer-events-none select-none"
    >
      <div className="flex items-center gap-1.5 sm:gap-2 max-w-full">
        {/* Main Rounded White Pill matching Customer App (4 tabs + right purple support circle) */}
        <div className="pointer-events-auto bg-white/95 backdrop-blur-xl rounded-full p-1 sm:p-1.5 shadow-[0_10px_30px_rgba(15,23,42,0.16)] border border-slate-200/90 flex items-center gap-0.5 sm:gap-1">
          {navItems.map(({ id, label, Icon, activeRose, badgeCount }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`relative flex flex-col items-center justify-center rounded-full px-2 sm:px-3.5 py-1.5 transition-all cursor-pointer active:scale-95 min-w-[62px] sm:min-w-[78px] ${
                  isActive
                    ? activeRose
                      ? 'bg-rose-50 text-rose-800 font-black'
                      : 'bg-slate-100 text-slate-950 font-black'
                    : 'text-slate-700 hover:bg-slate-50 font-bold'
                }`}
              >
                {badgeCount > 0 && (
                  <span className="absolute top-0.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-purple-600 text-white text-[8.5px] font-black flex items-center justify-center border border-white shadow-xs">
                    {badgeCount > 9 ? '9+' : badgeCount}
                  </span>
                )}
                <Icon />
                <span className="text-[9.5px] sm:text-[11px] leading-tight mt-0.5 tracking-tight whitespace-nowrap">
                  {label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Floating Right Purple Customer Support Circle */}
        <button
          type="button"
          onClick={onOpenSupport}
          aria-label="Customer Support"
          className="relative pointer-events-auto w-[62px] h-[62px] sm:w-[70px] sm:h-[70px] rounded-full bg-gradient-to-br from-[#8B5CF6] via-[#7C3AED] to-[#9333EA] text-white border-[3px] border-white shadow-[0_8px_24px_rgba(124,58,237,0.45)] flex flex-col items-center justify-center shrink-0 cursor-pointer hover:scale-105 active:scale-95 transition-transform px-1"
        >
          {unreadSupportCount > 0 && (
            <span className="absolute -top-1 -right-0.5 min-w-[20px] h-5 px-1 rounded-full bg-rose-500 border-2 border-white text-white text-[10px] font-black flex items-center justify-center shadow-md animate-bounce">
              {unreadSupportCount > 9 ? '9+' : unreadSupportCount}
            </span>
          )}
          <SupportHeadsetIcon />
          <span className="text-[8.5px] sm:text-[9.5px] font-extrabold leading-[1.05] text-center mt-0.5">
            Customer
            <br />
            Support ↗
          </span>
        </button>
      </div>
    </nav>
  );
};

export default SellerBottomNavigation;
