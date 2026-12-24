import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { Wrench } from 'lucide-react';
import api from './api';
import { AuthProvider } from './context/AuthContext';
import { ConfigProvider, useConfig } from './context/ConfigContext';
import { LocationProvider, useLocation } from './context/LocationContext';
import { ShopProvider, useShop } from './context/ShopContext';
import { CartProvider, useCart } from './context/CartContext';
import Header from './components/Header';
import BottomCartBar from './components/BottomCartBar';
import BottomNavigation from './components/BottomNavigation';
import BroadcastNotificationListener from './components/BroadcastNotificationListener';
import AndroidAppPopup from './components/AndroidAppPopup';
import AppUpdatePopup from './components/AppUpdatePopup';
import Home from './pages/Home';

const CartDrawer = lazy(() => import('./components/CartDrawer'));
const NavStatusModal = lazy(() => import('./components/NavStatusModal'));
const CheckoutModal = lazy(() => import('./components/CheckoutModal'));
const OrderTrackingModal = lazy(() => import('./components/OrderTrackingModal'));
const LocationModal = lazy(() => import('./components/LocationModal'));
const ShopSelectorModal = lazy(() => import('./components/ShopSelectorModal'));
const SupportChatModal = lazy(() => import('./components/SupportChatModal'));
const LoginModal = lazy(() => import('./pages/LoginModal'));
const MyOrders = lazy(() => import('./pages/MyOrders'));
const Profile = lazy(() => import('./pages/Profile'));

const LazyFallback = () => (
  <div className="min-h-[45dvh] flex items-center justify-center p-6">
    <div className="w-7 h-7 border-[3px] border-[#06371B] border-t-[#B4F72E] rounded-full animate-spin" />
  </div>
);

const CustomerAppContent = () => {
  const [currentView, setCurrentView] = useState('home'); // home | orders | profile
  const [search, setSearch] = useState('');
  const [dealsOnly, setDealsOnly] = useState(false);
  const [categories, setCategories] = useState(() => {
    try {
      const cached = localStorage.getItem('bharat_cached_categories_v1');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });
  const [activeCategory, setActiveCategory] = useState('all');
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [trackingOrder, setTrackingOrder] = useState(null);
  const [showCategoriesSheet, setShowCategoriesSheet] = useState(false);
  const [showSupportModal, setShowSupportModal] = useState(false);
  const [navStatusNotice, setNavStatusNotice] = useState(null);
  const [unreadSupportCount, setUnreadSupportCount] = useState(0);
  const [broadcastNotifications, setBroadcastNotifications] = useState([]);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const [ordersRefreshKey, setOrdersRefreshKey] = useState(0);

  // Track software keyboard visibility natively (Android APK) + via visualViewport fallback (mobile web)
  useEffect(() => {
    const handleNativeKeyboard = (open) => {
      setIsKeyboardOpen(Boolean(open));
    };
    window.__bharatKeyboardChange = handleNativeKeyboard;

    const isNativeAndroid = Boolean(window.BharatAndroid);
    const baselineHeight = window.visualViewport?.height || window.innerHeight;
    let blurTimer = null;

    const syncWebKeyboard = () => {
      if (isNativeAndroid) return;
      const activeTag = document.activeElement?.tagName;
      const isTextFocused = activeTag === 'INPUT' || activeTag === 'TEXTAREA';
      const currentHeight = window.visualViewport?.height || window.innerHeight;
      const shrunkSignificantly = baselineHeight - currentHeight > 140;
      setIsKeyboardOpen(Boolean(isTextFocused && shrunkSignificantly));
    };

    const onFocusIn = (e) => {
      if (isNativeAndroid) return;
      clearTimeout(blurTimer);
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') {
        // Delay slightly so mobile browser viewport resize settles
        setTimeout(syncWebKeyboard, 120);
      }
    };

    const onFocusOut = () => {
      if (isNativeAndroid) return;
      clearTimeout(blurTimer);
      blurTimer = setTimeout(syncWebKeyboard, 120);
    };

    window.visualViewport?.addEventListener('resize', syncWebKeyboard);
    window.addEventListener('focusin', onFocusIn);
    window.addEventListener('focusout', onFocusOut);

    return () => {
      clearTimeout(blurTimer);
      if (window.__bharatKeyboardChange === handleNativeKeyboard) {
        delete window.__bharatKeyboardChange;
      }
      window.visualViewport?.removeEventListener('resize', syncWebKeyboard);
      window.removeEventListener('focusin', onFocusIn);
      window.removeEventListener('focusout', onFocusOut);
    };
  }, []);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const catsRes = await api.get('/customer/categories');
        const list = catsRes.data.categories || [];
        setCategories(list);
        try {
          localStorage.setItem('bharat_cached_categories_v1', JSON.stringify(list));
        } catch {}
      } catch (err) {
        console.error('Failed to load categories:', err);
      }
    };
    fetchCategories();
  }, []);

  const { showLocationModal, setShowLocationModal } = useLocation();
  const { showShopModal, setShowShopModal } = useShop();
  const { itemCount, isOpenCart, setIsOpenCart } = useCart();
  const { config } = useConfig();

  const backStateRef = useRef({});
  backStateRef.current = {
    trackingOrder,
    setTrackingOrder,
    showCheckoutModal,
    setShowCheckoutModal,
    isOpenCart,
    setIsOpenCart,
    showLoginModal,
    setShowLoginModal,
    showLocationModal,
    setShowLocationModal,
    showShopModal,
    setShowShopModal,
    showCategoriesSheet,
    setShowCategoriesSheet,
    showSupportModal,
    setShowSupportModal,
    navStatusNotice,
    setNavStatusNotice,
    currentView,
    setCurrentView,
    activeCategory,
    setActiveCategory,
    search,
    setSearch,
  };

  // Push browser history state on mobile/desktop web browsers (native APK handles Back directly via MainActivity)
  useEffect(() => {
    const isNative =
      typeof window !== 'undefined' &&
      Boolean(window.BharatAndroid || window.Capacitor?.isNativePlatform?.());
    if (isNative) return;
    const isSubView = activeCategory !== 'all' || currentView !== 'home';
    if (isSubView && !window.history.state?.bharatSubView) {
      try {
        window.history.pushState({ bharatSubView: true }, '');
      } catch {}
    }
  }, [activeCategory, currentView]);

  // Handle Android APK hardware Back button & Web browser Back navigation
  useEffect(() => {
    const handleInAppBack = () => {
      const s = backStateRef.current;
      if (s.navStatusNotice) {
        s.setNavStatusNotice(null);
        return true;
      }
      if (s.showSupportModal) {
        s.setShowSupportModal(false);
        return true;
      }
      if (s.showCategoriesSheet) {
        s.setShowCategoriesSheet(false);
        return true;
      }
      if (s.trackingOrder) {
        s.setTrackingOrder(null);
        return true;
      }
      if (s.showCheckoutModal) {
        s.setShowCheckoutModal(false);
        return true;
      }
      if (s.isOpenCart) {
        s.setIsOpenCart(false);
        return true;
      }
      if (s.showLoginModal) {
        s.setShowLoginModal(false);
        return true;
      }
      if (s.showLocationModal) {
        s.setShowLocationModal(false);
        return true;
      }
      if (s.showShopModal) {
        s.setShowShopModal(false);
        return true;
      }
      if (s.currentView !== 'home') {
        s.setCurrentView('home');
        return true;
      }
      if (s.activeCategory !== 'all') {
        s.setActiveCategory('all');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return true;
      }
      if (s.search && s.search.trim() !== '') {
        s.setSearch('');
        return true;
      }
      return false;
    };

    window.__bharatHandleBack = handleInAppBack;

    const onPopState = () => {
      handleInAppBack();
    };
    window.addEventListener('popstate', onPopState);

    return () => {
      window.removeEventListener('popstate', onPopState);
      if (window.__bharatHandleBack === handleInAppBack) {
        delete window.__bharatHandleBack;
      }
    };
  }, []);

  // Emergency Maintenance Screen controlled live by Admin
  if (config?.maintenanceMode) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6 text-center">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-3xl p-8 space-y-4 shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-amber-400/20 text-amber-400 flex items-center justify-center mx-auto">
            <Wrench className="w-8 h-8" />
          </div>
          <img
            src={config.logoUrl || '/logo.webp'}
            alt={config.brandPrefix}
            className="w-12 h-12 rounded-2xl object-contain mx-auto"
          />
          <h1 className="text-2xl font-black tracking-tight">
            {config.maintenanceTitle || 'Quick Maintenance Break'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            {config.maintenanceMessage || 'We are upgrading BharatBasket to serve you faster. Please check back shortly!'}
          </p>
        </div>
        <AppUpdatePopup />
      </div>
    );
  }

  return (
    <div
      className="min-h-[100dvh] flex flex-col justify-between"
      style={{ backgroundColor: config?.pageBackground || '#F8FAF7' }}
    >
      <div>
        {config?.announcementEnabled && config?.announcementText && (
          <div
            className="px-4 py-2 text-center text-xs font-extrabold text-[#D9F99D] tracking-wide"
            style={{ backgroundColor: config.announcementBg || '#06371B' }}
          >
            {config.announcementText}
          </div>
        )}

        {currentView !== 'profile' && (
          <Header
            search={search}
            setSearch={setSearch}
            onOpenProfile={() => setCurrentView('profile')}
            onOpenSupport={() => setShowSupportModal(true)}
            unreadSupportCount={unreadSupportCount}
            notificationCount={broadcastNotifications.length}
          />
        )}

        <main
          className={
            isKeyboardOpen
              ? 'pb-6'
              : itemCount > 0 && config?.showBottomCartBar !== false
              ? 'pb-40 sm:pb-44'
              : 'pb-20 sm:pb-24'
          }
        >
          {currentView === 'home' ? (
            <Home
              search={search}
              setSearch={setSearch}
              categories={categories}
              activeCategory={activeCategory}
              setActiveCategory={setActiveCategory}
              dealsOnly={dealsOnly}
              setDealsOnly={setDealsOnly}
              onOpenCategoriesSheet={() => setShowCategoriesSheet(true)}
            />
          ) : currentView === 'profile' ? (
            <Suspense fallback={<LazyFallback />}>
              <Profile
                onBack={() => setCurrentView('home')}
                onOpenLogin={() => setShowLoginModal(true)}
                onOpenOrders={() => setCurrentView('orders')}
                onOpenSupport={() => setShowSupportModal(true)}
                onShowNavNotice={setNavStatusNotice}
                unreadSupportCount={unreadSupportCount}
                notifications={broadcastNotifications}
              />
            </Suspense>
          ) : (
            <Suspense fallback={<LazyFallback />}>
              <MyOrders
                refreshKey={ordersRefreshKey}
                onBack={() => setCurrentView('home')}
                onTrackOrder={(ord) => setTrackingOrder(ord)}
              />
            </Suspense>
          )}
        </main>
      </div>

      {/* Footer */}
      <footer className="bg-white/85 border-t border-[#06371B]/[0.08] py-7 text-center text-xs text-[#4A6151] space-y-1.5">
        <div className="font-extrabold text-sm text-[#06371B] flex items-center justify-center gap-2">
          <img
            src={config?.logoUrl || '/logo.webp'}
            alt="BharatBasket"
            className="w-6 h-6 rounded-lg object-contain shadow-xs"
          />
          <span>{config?.footerTagline || 'BharatBasket - 10-Minute Quick Commerce'}</span>
        </div>
        <p className="text-[11px] text-[#4A6151]/75 font-medium">
          {config?.footerCopyright || '© 2027 BharatBasket • Adil. All rights reserved.'}
        </p>
      </footer>

      {/* Bottom Floating Cart Bar (Hidden while soft keyboard is open so it never overlaps Search Bar) */}
      {!isKeyboardOpen && config?.showBottomCartBar !== false && <BottomCartBar />}

      {/* Bottom Floating Navigation Pill (Clean 5-Tab Bar) */}
      {!isKeyboardOpen && (
        <BottomNavigation
          currentView={currentView}
          activeCategory={activeCategory}
          dealsOnly={dealsOnly}
          categories={categories}
          onGoHome={() => {
            setCurrentView('home');
            setActiveCategory('all');
            setDealsOnly(false);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onSelectCategory={(slug) => {
            setCurrentView('home');
            setActiveCategory(slug);
          }}
          onToggleDeals={() => {
            setCurrentView('home');
            setActiveCategory('all');
            setDealsOnly((prev) => !prev);
            setTimeout(() => {
              const el = document.getElementById('todays-best-deals') || document.getElementById('customer-products-grid');
              if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 60);
          }}
          onOpenOrders={() => {
            setCurrentView('orders');
            window.scrollTo({ top: 0 });
          }}
          onOpenProfile={() => {
            setCurrentView('profile');
            window.scrollTo({ top: 0 });
          }}
          onOpenLogin={() => setShowLoginModal(true)}
          showCategoriesSheet={showCategoriesSheet}
          setShowCategoriesSheet={setShowCategoriesSheet}
          onShowNavNotice={setNavStatusNotice}
        />
      )}

      {/* Lazy Modals (mounted only when needed so first paint is super fast) */}
      <Suspense fallback={null}>
        {navStatusNotice && (
          <NavStatusModal
            notice={navStatusNotice}
            onClose={() => setNavStatusNotice(null)}
          />
        )}

        {showSupportModal && (
          <SupportChatModal
            isOpen={showSupportModal}
            onClose={() => setShowSupportModal(false)}
            onUnreadChange={setUnreadSupportCount}
          />
        )}

        {isOpenCart && (
          <CartDrawer
            onProceedToCheckout={() => setShowCheckoutModal(true)}
            onOpenLogin={() => setShowLoginModal(true)}
          />
        )}

        {showCheckoutModal && (
          <CheckoutModal
            isOpen={showCheckoutModal}
            onClose={() => setShowCheckoutModal(false)}
            onOrderPlaced={(newOrder) => {
              setTrackingOrder(newOrder);
              setOrdersRefreshKey((k) => k + 1);
            }}
          />
        )}

        {trackingOrder && (
          <OrderTrackingModal
            order={trackingOrder}
            onClose={() => setTrackingOrder(null)}
          />
        )}

        {showLoginModal && (
          <LoginModal
            isOpen={showLoginModal}
            onClose={() => setShowLoginModal(false)}
            onLoginSuccess={() => setShowLocationModal(true)}
          />
        )}

        {showLocationModal && (
          <LocationModal
            isOpen={showLocationModal}
            onClose={() => setShowLocationModal(false)}
          />
        )}

        {showShopModal && <ShopSelectorModal />}
      </Suspense>

      {/* Live Broadcast Notification Receiver (Foreground Socket + Android/Web Notification Bar) */}
      <BroadcastNotificationListener onNotificationsLoaded={setBroadcastNotifications} />

      {/* Android Mobile/Tablet App Download Popup (never shown on Desktop or inside Native APK) */}
      <AndroidAppPopup />

      {/* In-App APK Update Popup (only shown inside Native APK when a newer version is published) */}
      <AppUpdatePopup />
    </div>
  );
};

class StoreErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(err) {
    console.error('Storefront recovered from UI error:', err);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] bg-[#F8FAF7] flex items-center justify-center p-6 text-center">
          <div className="max-w-sm w-full bg-white rounded-3xl p-6 border border-[#06371B]/10 shadow-lg space-y-3">
            <h2 className="text-base font-black text-[#06371B]">Something went wrong</h2>
            <p className="text-xs text-[#4A6151]">Tap below to refresh the storefront.</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#06371B] to-[#0D522B] text-[#D9F99D] text-xs font-black cursor-pointer shadow-sm"
            >
              Reload Storefront
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <StoreErrorBoundary>
      <AuthProvider>
        <ConfigProvider>
          <LocationProvider>
            <ShopProvider>
              <CartProvider>
                <CustomerAppContent />
              </CartProvider>
            </ShopProvider>
          </LocationProvider>
        </ConfigProvider>
      </AuthProvider>
    </StoreErrorBoundary>
  );
}
