import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Shops from './pages/Shops';
import Categories from './pages/Categories';
import Products from './pages/Products';
import Orders from './pages/Orders';
import CustomerControl from './pages/CustomerControl';
import AppUpdates from './pages/AppUpdates';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import { LayoutDashboard, Store, ShoppingBag, Smartphone, Sliders } from 'lucide-react';

const AdminApp = () => {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
    { id: 'shops', label: 'Stores', icon: Store },
    { id: 'customer_control', label: 'Studio', icon: Sliders },
    { id: 'app_updates', label: 'Updates', icon: Smartphone },
  ];

  return (
    <div className="flex min-h-screen bg-[#F1F5F9]">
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
        <main className="flex-1 overflow-y-auto pb-20 md:pb-8">
          {activeTab === 'dashboard' && <Dashboard setActiveTab={setActiveTab} />}
          {activeTab === 'shops' && <Shops />}
          {activeTab === 'categories' && <Categories />}
          {activeTab === 'products' && <Products />}
          {activeTab === 'orders' && <Orders />}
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
                <span className="text-[10px]">{item.label}</span>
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
