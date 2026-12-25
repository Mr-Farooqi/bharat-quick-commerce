import React, { useState, useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SellerConfigProvider } from './context/SellerConfigContext';
import { SocketProvider } from './context/SocketContext';
import api from './api';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import SelfDelivery from './pages/SelfDelivery';
import Inventory from './pages/Inventory';
import StoreSettings from './pages/StoreSettings';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import SellerBottomNavigation from './components/SellerBottomNavigation';
import SellerSupportModal from './components/SellerSupportModal';
import AppUpdatePopup from './components/AppUpdatePopup';
import SellerAndroidAppPopup from './components/SellerAndroidAppPopup';
import { startAppTelemetry } from './utils/appTelemetry';

const checkIsNativeSellerApp = () => {
  try {
    return Capacitor.isNativePlatform() || Boolean(window.BharatAndroid);
  } catch {
    return false;
  }
};

const SellerApp = () => {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showSupportModal, setShowSupportModal] = useState(false);
  const [unreadSupportCount, setUnreadSupportCount] = useState(0);
  const [selfDeliverCount, setSelfDeliverCount] = useState(0);
  const isNativeApp = checkIsNativeSellerApp();

  useEffect(() => {
    return startAppTelemetry(api, user?._id || user?.id || null);
  }, [user?._id, user?.id]);

  useEffect(() => {
    if (!user?._id) return;
    api
      .get('/seller/orders')
      .then((res) => {
        const list = Array.isArray(res.data?.orders) ? res.data.orders : [];
        setSelfDeliverCount(
          list.filter((o) => o.deliveryMode === 'self' && o.status === 'out_for_delivery').length
        );
      })
      .catch(() => {});
  }, [user?._id]);

  useEffect(() => {
    const handleBack = () => {
      if (showSupportModal) {
        setShowSupportModal(false);
        return true;
      }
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
  }, [activeTab, mobileMenuOpen, showSupportModal]);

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
    self_deliver: {
      title: 'Self Delivery Queue',
      subtitle: 'Packed orders ready for store staff delivery to customer',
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

  return (
    <SocketProvider>
      <div className="flex h-[100dvh] overflow-hidden bg-[#F1F5F9]">
        {/* Browser (Web): Side Navigation only */}
        {!isNativeApp && (
          <Sidebar
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            mobileMenuOpen={mobileMenuOpen}
            setMobileMenuOpen={setMobileMenuOpen}
            onOpenSupport={() => setShowSupportModal(true)}
            unreadSupportCount={unreadSupportCount}
            selfDeliverCount={selfDeliverCount}
          />
        )}
        <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
          <Navbar
            title={currentMeta.title}
            subtitle={currentMeta.subtitle}
            onOpenMobileMenu={!isNativeApp ? () => setMobileMenuOpen(true) : null}
          />
          <main className={`flex-1 overflow-y-auto overscroll-y-contain ${isNativeApp ? 'pb-28' : 'pb-8'}`}>
            {activeTab === 'dashboard' && (
              <Dashboard
                onOpenSelfDeliver={() => setActiveTab('self_deliver')}
                onSelfDeliverCountChange={setSelfDeliverCount}
              />
            )}
            {activeTab === 'self_deliver' && (
              <SelfDelivery onSelfDeliverCountChange={setSelfDeliverCount} />
            )}
            {activeTab === 'inventory' && <Inventory />}
            {activeTab === 'settings' && <StoreSettings />}
          </main>

          {/* Native APK: Customer-App Style Floating Bottom Navigation only */}
          {isNativeApp && (
            <SellerBottomNavigation
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              onOpenSupport={() => setShowSupportModal(true)}
              unreadSupportCount={unreadSupportCount}
              selfDeliverCount={selfDeliverCount}
            />
          )}
        </div>
      </div>

      <SellerSupportModal
        isOpen={showSupportModal}
        onClose={() => setShowSupportModal(false)}
        onUnreadChange={setUnreadSupportCount}
      />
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
