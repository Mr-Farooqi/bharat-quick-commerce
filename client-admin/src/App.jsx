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
import AppUpdates from './pages/AppUpdates';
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
    customer_control: {
      title: 'Customer App & Webapp Studio',
      subtitle: 'Organized control center for branding, sky themes, banners, pricing & rules',
    },
    app_updates: { title: 'OTA App Update Center', subtitle: 'Publish instant syncs & APK releases for mobile apps' },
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
    <div className="flex min-h-screen bg-[#F1F5F9]">
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
        supportUnread={supportUnread}
      />
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar
          title={currentMeta.title}
          subtitle={currentMeta.subtitle}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />
        <main className="flex-1 overflow-y-auto pb-20 md:pb-8">
          {activeTab === 'dashboard' && <Dashboard setActiveTab={setActiveTab} />}
          {activeTab === 'shops' && <Shops />}
          {activeTab === 'categories' && <Categories />}
          {activeTab === 'products' && <Products />}
          {activeTab === 'orders' && <Orders />}
          {activeTab === 'users' && <Users />}
          {activeTab === 'support' && <SupportTickets onUnreadCountChange={setSupportUnread} />}
          {activeTab === 'notifications' && <Notifications />}
          {activeTab === 'customer_control' && <CustomerControl />}
          {activeTab === 'app_updates' && <AppUpdates />}
        </main>

        {/* Bottom Navigation for Mobile Phones */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0B0F19]/95 backdrop-blur-xl border-t border-white/10 px-2 py-1.5 flex items-center justify-around shadow-2xl">
          {mobileNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center gap-0.5 py-1.5 px-3 rounded-xl transition-all cursor-pointer ${
                  isActive ? 'text-amber-400 font-extrabold bg-white/10' : 'text-slate-400 font-semibold'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-[10px]">
                  {item.label}
                  {item.badge > 0 ? ` (${item.badge})` : ''}
                </span>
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
