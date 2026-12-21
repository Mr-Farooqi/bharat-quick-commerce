import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SellerConfigProvider } from './context/SellerConfigContext';
import { SocketProvider } from './context/SocketContext';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Inventory from './pages/Inventory';
import StoreSettings from './pages/StoreSettings';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import AppUpdatePopup from './components/AppUpdatePopup';
import SellerAndroidAppPopup from './components/SellerAndroidAppPopup';
import { LayoutDashboard, Boxes, Store } from 'lucide-react';

const SellerApp = () => {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleBack = () => {
      if (mobileMenuOpen) {
        setMobileMenuOpen(false);
        return true;
      }
      if (activeTab !== 'dashboard') {
        setActiveTab('dashboard');
        return true;
      }
      return false;
    };
    window.__bharatHandleBack = handleBack;
    return () => {
      if (window.__bharatHandleBack === handleBack) {
        delete window.__bharatHandleBack;
      }
    };
  }, [activeTab, mobileMenuOpen]);

  if (loading) {
    return (
      <div className="min-h-[100dvh] bg-[#0B0F19] flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 border-4 border-emerald-400 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-bold text-slate-400 tracking-wide">Loading Merchant Hub...</p>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  const titles = {
    dashboard: {
      title: 'Store Terminal & Live Orders',
      subtitle: 'Real-time order packing, rider status & instant payouts',
    },
    inventory: {
      title: 'Inventory & Pricing',
      subtitle: 'Manage shelf availability, prices & stock units',
    },
    settings: {
      title: 'Store Profile & Settings',
      subtitle: 'Store listing, delivery radius & operating address',
    },
  };

  const currentMeta = titles[activeTab] || titles.dashboard;

  const mobileNavItems = [
    { id: 'dashboard', label: 'Orders', icon: LayoutDashboard },
    { id: 'inventory', label: 'Inventory', icon: Boxes },
    { id: 'settings', label: 'Store', icon: Store },
  ];

  return (
    <SocketProvider>
      <div className="flex min-h-[100dvh] bg-[#F1F5F9]">
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          mobileMenuOpen={mobileMenuOpen}
          setMobileMenuOpen={setMobileMenuOpen}
        />
        <div className="flex-1 flex flex-col min-w-0">
          <Navbar
            title={currentMeta.title}
            subtitle={currentMeta.subtitle}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
          />
          <main className="flex-1 overflow-y-auto pb-24 md:pb-8">
            {activeTab === 'dashboard' && <Dashboard />}
            {activeTab === 'inventory' && <Inventory />}
            {activeTab === 'settings' && <StoreSettings />}
          </main>

          {/* Sleek Floating Pill Bottom Navigation for Mobile */}
          <nav
            aria-label="Seller Navigation"
            className="md:hidden fixed bottom-2.5 inset-x-3 z-40 bg-[#0B0F19]/95 backdrop-blur-xl border border-white/10 rounded-2xl px-2 py-1.5 flex items-center justify-around shadow-[0_12px_30px_rgba(15,23,42,0.35)]"
          >
            {mobileNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex-1 flex flex-col items-center gap-0.5 py-1.5 px-2 rounded-xl transition-all cursor-pointer active:scale-95 ${
                    isActive
                      ? 'bg-emerald-500 text-white font-black shadow-md shadow-emerald-500/25'
                      : 'text-slate-400 hover:text-white font-semibold'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-[10px] leading-tight">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </SocketProvider>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <SellerConfigProvider>
        <SellerApp />
        <AppUpdatePopup />
        <SellerAndroidAppPopup />
      </SellerConfigProvider>
    </AuthProvider>
  );
}
