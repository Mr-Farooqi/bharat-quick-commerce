import React, { useEffect } from 'react';
import { useAuth } from './context/AuthContext';
import api from './api';
import { startAppTelemetry } from './utils/appTelemetry';
import Navbar from './components/Navbar';
import AppUpdatePopup from './components/AppUpdatePopup';
import DeliveryDashboard from './pages/DeliveryDashboard';
import Login from './pages/Login';

function App() {
  const { user, loading } = useAuth();

  useEffect(() => {
    return startAppTelemetry(api, user?._id || user?.id || null);
  }, [user?._id, user?.id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-bold text-slate-400">Loading Delivery Partner Hub...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-between">
      <div>
        <Navbar />
        <main>
          <DeliveryDashboard />
        </main>
      </div>

      <footer className="px-4 py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] border-t border-slate-900 text-center text-[11px] text-slate-600 space-y-1">
        <p className="font-extrabold text-slate-400">
          Bharat<span className="text-emerald-400">Basket</span> Delivery Partner Fleet • Real-Time POS Sync
        </p>
        <p>Connected to BharatBasket Central Hyperlocal Cloud</p>
      </footer>

      <AppUpdatePopup />
    </div>
  );
}

export default App;
