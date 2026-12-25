import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import api from './api';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Shops from './pages/Shops';
import Categories from './pages/Categories';
import Products from './pages/Products';
import Orders from './pages/Orders';
import Users from './pages/Users';
import SupportTickets from './pages/SupportTickets';
import Notifications from './pages/Notifications';
import CustomerControl from './pages/CustomerControl';
import EmailSettings from './pages/EmailSettings';
import AppUpdates from './pages/AppUpdates';
import AppTelemetry from './pages/AppTelemetry';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import { LayoutDashboard, Store, ShoppingBag, Smartphone, Sliders, Headphones, Users as UsersIcon } from 'lucide-react';

const AdminApp = () => {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [supportUnread, setSupportUnread] = useState(0);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    const refreshUnread = () => {
      api
        .get('/admin/support')
        .then((res) => {
          if (cancelled) return;
          const list = res.data?.tickets || [];
          const count = list.reduce((acc, t) => acc + Number(t.unreadForAdmin || 0), 0);
          setSupportUnread(count);
        })
        .catch(() => {});
    };

    refreshUnread();

    const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
    const socket = io(SOCKET_URL, { transports: ['websocket', 'polling'] });
    socket.on('connect', () => socket.emit('joinAdminSupport'));
    socket.on('supportMessageFromCustomer', refreshUnread);
    socket.on('supportTicketUpdated', refreshUnread);

    return () => {
      cancelled = true;
      socket.disconnect();
    };
  }, [user?._id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B0F19] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-amber-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  const titles = {
    dashboard: { title: 'Executive Overview', subtitle: 'Platform telemetry, GMV revenue & live operations' },
    shops: { title: 'Stores & Approvals', subtitle: 'Manage merchant onboarding, verification & delivery zones' },
    categories: { title: 'Master Categories', subtitle: 'Storefront catalog hierarchy and icon strips' },
    products: { title: 'Master Product Catalog', subtitle: 'Global SKUs available across dark stores' },
    orders: { title: 'Live Platform Orders', subtitle: 'Real-time fulfillment status across all partner shops' },
    users: { title: 'Users & Access Control', subtitle: 'View all customers, sellers & riders, inspect details, block, remove or log into any ID' },
    support: { title: 'Customer Support Desk', subtitle: 'Live customer problem chats, full user profiles & instant solutions' },
    notifications: { title: 'Broadcast Notifications', subtitle: 'Send real-time offers & alerts to all customers' },
    email_settings: {
      title: 'Email OTP Sender Setup',
      subtitle: 'Configure & update the sender email & password permanently in database',
    },
    customer_control: {
      title: 'Customer App & Webapp Studio',
      subtitle: 'Organized control center for branding, sky themes, banners, pricing & rules',
    },
    app_updates: { title: 'OTA App Update Center', subtitle: 'Publish instant syncs & APK releases for mobile apps' },
    app_telemetry: {
      title: 'App Downloads, IP & Device Tracking',
      subtitle: 'Live Customer, Seller & Rider downloads, active IPs, multi-device logins, wrong passwords & outdated apps',
    },
  };

  const currentMeta = titles[activeTab] || titles.dashboard;

  const mobileNavItems = [
    { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
    { id: 'orders', label: 'Orders', icon: ShoppingBag },
    { id: 'users', label: 'Users', icon: UsersIcon },
    { id: 'support', label: 'Support', icon: Headphones, badge: supportUnread },
    { id: 'customer_control', label: 'Studio', icon: Sliders },
  ];

  return (
    <div className="flex h-[100dvh] overflow-hidden bg-[#F4F6FA]">
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
        supportUnread={supportUnread}
      />
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <Navbar
          title={currentMeta.title}
          subtitle={currentMeta.subtitle}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />
        <main className="flex-1 overflow-y-auto overscroll-y-contain pb-24 md:pb-8">
          {activeTab === 'dashboard' && <Dashboard setActiveTab={setActiveTab} />}
          {activeTab === 'shops' && <Shops />}
          {activeTab === 'categories' && <Categories />}
          {activeTab === 'products' && <Products />}
          {activeTab === 'orders' && <Orders />}
          {activeTab === 'users' && <Users />}
          {activeTab === 'support' && <SupportTickets onUnreadCountChange={setSupportUnread} />}
          {activeTab === 'notifications' && <Notifications />}
          {activeTab === 'email_settings' && <EmailSettings />}
          {activeTab === 'customer_control' && <CustomerControl />}
          {activeTab === 'app_updates' && <AppUpdates />}
          {activeTab === 'app_telemetry' && <AppTelemetry />}
        </main>

        {/* Bottom Floating Dock for Mobile Phones */}
        <nav
          aria-label="Admin Mobile Navigation"
          className="md:hidden fixed bottom-2.5 inset-x-2.5 z-40 bg-[#0B0F19]/95 backdrop-blur-xl border border-white/10 rounded-2xl px-1.5 py-1.5 flex items-center justify-around shadow-[0_14px_34px_rgba(15,23,42,0.38)]"
        >
          {mobileNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative flex-1 flex flex-col items-center gap-0.5 py-1.5 px-1.5 rounded-xl transition-all cursor-pointer active:scale-95 ${
                  isActive
                    ? 'bg-gradient-to-b from-amber-400 to-yellow-400 text-slate-950 font-black shadow-md shadow-amber-400/20'
                    : 'text-slate-400 hover:text-white font-semibold'
                }`}
              >
                {item.badge > 0 && (
                  <span className="absolute top-0.5 right-2 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 border border-[#0B0F19] text-white text-[9px] font-black flex items-center justify-center">
                    {item.badge > 9 ? '9+' : item.badge}
                  </span>
                )}
                <Icon className="w-4 h-4 shrink-0" />
                <span className="text-[10px] leading-tight truncate max-w-full">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <AdminApp />
    </AuthProvider>
  );
}
