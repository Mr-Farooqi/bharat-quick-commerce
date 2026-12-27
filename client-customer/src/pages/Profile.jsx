import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  User,
  Phone,
  Mail,
  MapPin,
  ShoppingBag,
  Headphones,
  Store,
  LogOut,
  LogIn,
  Edit3,
  Check,
  X,
  Plus,
  Trash2,
  ShieldCheck,
  ChevronRight,
  Clock,
  Sparkles,
  Home as HomeIcon,
  Bell,
  PlusSquare
} from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { useLocation } from '../context/LocationContext';
import { useShop } from '../context/ShopContext';
import { useCart } from '../context/CartContext';
import { useConfig } from '../context/ConfigContext';
import { APP_VERSION_NAME, FALLBACK_APK_URL } from '../config/appVersion';
import { resolveBottomNavMap, buildNavNoticePayload } from '../utils/navConfig';
import { isNativeOrStandaloneApp, openInstallShortcutModal } from '../utils/pwaInstall';
import ReferEarnCard from '../components/ReferEarnCard';
import AddressFormCard from '../components/AddressFormCard';

const Profile = ({
  onBack,
  onOpenLogin,
  onOpenOrders,
  onOpenSupport,
  onShowNavNotice,
  unreadSupportCount = 0,
  notifications = [],
}) => {
  const { user, updateProfile, addAddress, deleteAddress, logout, refreshUser } = useAuth();
  const { location, setShowLocationModal, updateLocation } = useLocation();
  const { shops, activeShop, setShowShopModal } = useShop();
  const { itemCount } = useCart();
  const { config } = useConfig();
  const navMap = resolveBottomNavMap(config);
  const ordersNav = navMap.orders || { label: 'Orders', status: 'active' };
  const supportNav = navMap.support || { label: 'Customer Support', status: 'active' };
  const specialStoreNav = navMap.specialStore || { label: 'SpecialStore', status: 'active' };

  const [orderCount, setOrderCount] = useState(0);
  const [editingProfile, setEditingProfile] = useState(false);
  const [nameInput, setNameInput] = useState(user?.name || '');
  const [phoneInput, setPhoneInput] = useState(user?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileNotice, setProfileNotice] = useState(null); // { type: 'success'|'error', text }

  const [showAddAddress, setShowAddAddress] = useState(false);
  const [savingAddr, setSavingAddr] = useState(false);

  useEffect(() => {
    setNameInput(user?.name || '');
    setPhoneInput(user?.phone || '');
  }, [user?.name, user?.phone]);

  useEffect(() => {
    if (!user) {
      setOrderCount(0);
      return;
    }
    api
      .get('/customer/orders')
      .then((res) => {
        setOrderCount(Array.isArray(res.data?.orders) ? res.data.orders.length : 0);
      })
      .catch(() => {});
  }, [user?._id]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!nameInput.trim()) {
      setProfileNotice({ type: 'error', text: 'Name cannot be empty.' });
      return;
    }
    setSavingProfile(true);
    setProfileNotice(null);
    try {
      await updateProfile({ name: nameInput.trim(), phone: phoneInput.trim() });
      setEditingProfile(false);
      setProfileNotice({ type: 'success', text: 'Profile updated successfully!' });
    } catch (err) {
      setProfileNotice({
        type: 'error',
        text: err.response?.data?.message || 'Could not update profile.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveAddress = async (addrPayload) => {
    setSavingAddr(true);
    setProfileNotice(null);
    try {
      await addAddress({
        label: addrPayload.label || 'Home',
        fullAddress: addrPayload.fullAddress,
        city: addrPayload.city || location?.city || 'New Delhi',
        pincode: addrPayload.pincode || location?.pincode || '',
        contactPhone: addrPayload.contactPhone || user?.phone || '',
        deliveryInstructions: addrPayload.deliveryInstructions || '',
        isGps: Boolean(addrPayload.isGps),
        coordinates: addrPayload.coordinates || location?.coordinates || [77.209, 28.6139],
        isDefault: true,
      });
      setShowAddAddress(false);
      setProfileNotice({ type: 'success', text: 'Delivery address saved to your profile!' });
    } catch (err) {
      setProfileNotice({
        type: 'error',
        text: err.response?.data?.message || 'Could not save address.',
      });
    } finally {
      setSavingAddr(false);
    }
  };

  const handleUseSavedAddress = (addr) => {
    updateLocation({
      title: addr.fullAddress,
      gali: addr.fullAddress.split(',')[0] || addr.label,
      area: addr.city || location?.area || '',
      city: addr.city || location?.city || 'New Delhi',
      pincode: addr.pincode || '',
      fullAddress: addr.fullAddress,
      coordinates:
        Array.isArray(addr.coordinates) && addr.coordinates.length === 2
          ? addr.coordinates
          : location?.coordinates || [77.209, 28.6139],
      isManual: true,
    });
    setProfileNotice({ type: 'success', text: `Delivery location set to "${addr.label}"!` });
  };

  const savedAddresses = Array.isArray(user?.addresses) ? user.addresses : [];

  return (
    <div className="min-h-[82dvh] bg-[#F8FAF7]">
      {/* Dark Emerald Profile Top Bar + Hero */}
      <div className="bg-gradient-to-br from-[#052E16] via-[#06371B] to-[#0E532B] text-white px-4 sm:px-6 pt-4 pb-10">
        <div className="max-w-3xl mx-auto space-y-5">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-extrabold text-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>

            <span className="text-xs font-black tracking-wide uppercase text-emerald-300 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              <span>{config?.brandPrefix || 'Bharat'}{config?.brandSuffix || 'Basket'} Account</span>
            </span>
          </div>

          {user ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl bg-gradient-to-br from-[#D9F99D] to-[#A3E635] text-[#06371B] font-black text-2xl sm:text-3xl flex items-center justify-center shadow-xl border-2 border-white/40 shrink-0">
                  {user.name?.[0]?.toUpperCase() || <User className="w-8 h-8" />}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-xl sm:text-2xl font-black tracking-tight truncate">
                      {user.name}
                    </h1>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[10px] font-extrabold uppercase">
                      Customer
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 flex items-center gap-1.5 mt-1 truncate">
                    <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{user.email}</span>
                  </p>
                  <p className="text-xs text-slate-300 flex items-center gap-1.5 mt-0.5">
                    <Phone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>{user.phone || 'Add phone number below'}</span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setEditingProfile((prev) => !prev);
                  setProfileNotice(null);
                }}
                className="self-start sm:self-center px-4 py-2 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-extrabold text-white inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{editingProfile ? 'Cancel Edit' : 'Edit Profile'}</span>
              </button>
            </div>
          ) : (
            <div className="bg-white/10 border border-white/15 rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
                  <User className="w-7 h-7 text-amber-300" />
                </div>
                <div>
                  <h1 className="text-lg font-black tracking-tight">Welcome to {config?.brandPrefix || 'Bharat'}{config?.brandSuffix || 'Basket'}</h1>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Login or create an account to save addresses, track orders &amp; repeat orders in 1 tap.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenLogin}
                className="px-5 py-3 rounded-2xl bg-[#D9F99D] hover:bg-[#BEF264] text-[#06371B] font-black text-xs flex items-center justify-center gap-2 shadow-lg cursor-pointer shrink-0"
              >
                <LogIn className="w-4 h-4" />
                <span>Login / Sign Up</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Content Body */}
      <div className="max-w-3xl mx-auto px-3.5 sm:px-6 -mt-5 pb-10 space-y-4">
        {/* Stats Row (Logged in) */}
        {user && (
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={onOpenOrders}
              className="bg-white rounded-2xl p-3.5 border border-slate-200/90 shadow-xs text-center hover:border-emerald-300 transition-all cursor-pointer"
            >
              <span className="text-lg sm:text-xl font-black text-slate-900 block tabular-nums">
                {orderCount}
              </span>
              <span className="text-[10px] sm:text-[11px] font-bold text-slate-500">Orders</span>
            </button>

            <div className="bg-white rounded-2xl p-3.5 border border-slate-200/90 shadow-xs text-center">
              <span className="text-lg sm:text-xl font-black text-emerald-700 block tabular-nums">
                {savedAddresses.length}
              </span>
              <span className="text-[10px] sm:text-[11px] font-bold text-slate-500">Addresses</span>
            </div>

            <div className="bg-white rounded-2xl p-3.5 border border-slate-200/90 shadow-xs text-center">
              <span className="text-lg sm:text-xl font-black text-amber-600 block tabular-nums">
                {itemCount}
              </span>
              <span className="text-[10px] sm:text-[11px] font-bold text-slate-500">In Cart</span>
            </div>
          </div>
        )}

        {/* Refer & Earn Card */}
        <ReferEarnCard
          user={user}
          config={config}
          onOpenLogin={onOpenLogin}
          onRefreshUser={refreshUser}
        />

        {/* Notice Alert */}
        {profileNotice && (
          <div
            className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center justify-between gap-2 ${
              profileNotice.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            <span>{profileNotice.text}</span>
            <button
              type="button"
              onClick={() => setProfileNotice(null)}
              className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Inline Profile Editor */}
        {user && editingProfile && (
          <form
            onSubmit={handleSaveProfile}
            className="bg-white rounded-3xl p-4 sm:p-5 border border-emerald-200 shadow-sm space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">Edit Personal Details</h3>
              <span className="text-[10px] font-bold text-slate-400">Email cannot be changed</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm font-bold text-slate-900 focus:outline-none focus:bg-white focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">Phone Number</label>
                <input
                  type="tel"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder="Enter 10-digit mobile number"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm font-bold text-slate-900 focus:outline-none focus:bg-white focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingProfile(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingProfile}
                className="px-5 py-2 rounded-xl bg-[#0c831f] hover:bg-[#0a6f1a] text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{savingProfile ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </div>
          </form>
        )}

        {/* Current Delivery Location & Saved Addresses */}
        <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/90 shadow-xs space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <MapPin className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">Delivery Location &amp; Addresses</h3>
                <p className="text-[11px] text-slate-500">Current active delivery address</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowLocationModal(true)}
              className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-extrabold cursor-pointer"
            >
              Change GPS / Area
            </button>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70">
            <p className="text-xs font-extrabold text-slate-900">
              {location?.gali ? `${location.gali}, ${location.area || ''}` : location?.title}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {location?.fullAddress || `${location?.city || ''} ${location?.pincode || ''}`}
            </p>
          </div>

          {user && (
            <div className="space-y-2.5 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                  Saved Addresses ({savedAddresses.length})
                </span>
                <button
                  type="button"
                  onClick={() => setShowAddAddress((prev) => !prev)}
                  className="text-[11px] font-extrabold text-emerald-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{showAddAddress ? 'Close' : 'Add New'}</span>
                </button>
              </div>

              {showAddAddress && (
                <AddressFormCard
                  defaultPhone={user?.phone || ''}
                  defaultCity={location?.city || ''}
                  defaultPincode={location?.pincode || ''}
                  saving={savingAddr}
                  submitLabel="Save Delivery Address"
                  onSave={handleSaveAddress}
                  onCancel={() => setShowAddAddress(false)}
                />
              )}

              {savedAddresses.length > 0 && (
                <div className="space-y-2">
                  {savedAddresses.map((addr) => (
                    <div
                      key={addr._id}
                      className="p-3 rounded-2xl border border-slate-200/80 flex items-start justify-between gap-2.5 bg-white"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <HomeIcon className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-black text-slate-900">{addr.label}</span>
                            {addr.isDefault && (
                              <span className="text-[9px] font-extrabold px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800">
                                Default
                              </span>
                            )}
                            {addr.isGps && (
                              <span className="text-[9px] font-extrabold px-1.5 py-0.2 rounded bg-blue-50 text-blue-700">
                                GPS
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-600 leading-snug">{addr.fullAddress}</p>
                          {(addr.city || addr.pincode) && (
                            <p className="text-[10px] text-slate-400 font-semibold">
                              {[addr.city, addr.pincode].filter(Boolean).join(' • ')}
                            </p>
                          )}
                          {addr.contactPhone && (
                            <p className="text-[10px] text-emerald-800 font-bold">
                              Contact: +91 {addr.contactPhone}
                            </p>
                          )}
                          {addr.deliveryInstructions && (
                            <p className="text-[10px] text-slate-500 italic">
                              Note: &ldquo;{addr.deliveryInstructions}&rdquo;
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleUseSavedAddress(addr)}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-600 hover:text-white text-[10px] font-extrabold text-slate-700 transition-colors cursor-pointer"
                        >
                          Use
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteAddress(addr._id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title="Delete address"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Account Shortcuts Menu */}
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden divide-y divide-slate-100">
          <button
            type="button"
            onClick={() => {
              if (ordersNav.status !== 'active') {
                onShowNavNotice?.(buildNavNoticePayload(ordersNav));
                return;
              }
              if (user) onOpenOrders();
              else onOpenLogin();
            }}
            className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-xs sm:text-sm font-extrabold text-slate-900">
                    {ordersNav.label} &amp; My Orders
                  </p>
                  {ordersNav.status !== 'active' && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                        ordersNav.status === 'maintenance'
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-violet-100 text-violet-700'
                      }`}
                    >
                      {ordersNav.status === 'maintenance' ? 'Maintenance' : 'Coming Soon'}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500">Track live orders or repeat past orders in 1 tap</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => {
              if (supportNav.status !== 'active') {
                onShowNavNotice?.(buildNavNoticePayload(supportNav));
                return;
              }
              onOpenSupport();
            }}
            className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-violet-100 text-violet-700 flex items-center justify-center">
                <Headphones className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-xs sm:text-sm font-extrabold text-slate-900">
                    {supportNav.label} Chat
                  </p>
                  {supportNav.status !== 'active' ? (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                        supportNav.status === 'maintenance'
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-violet-100 text-violet-700'
                      }`}
                    >
                      {supportNav.status === 'maintenance' ? 'Maintenance' : 'Coming Soon'}
                    </span>
                  ) : (
                    unreadSupportCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[9px] font-black">
                        {unreadSupportCount} New Reply
                      </span>
                    )
                  )}
                </div>
                <p className="text-[11px] text-slate-500">Chat live with Admin Support &amp; get quick solutions</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => {
              if (specialStoreNav.status !== 'active') {
                onShowNavNotice?.(buildNavNoticePayload(specialStoreNav));
                return;
              }
              setShowShopModal(true);
            }}
            className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <Store className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-xs sm:text-sm font-extrabold text-slate-900">
                    {specialStoreNav.label} Selection
                  </p>
                  {specialStoreNav.status !== 'active' && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                        specialStoreNav.status === 'maintenance'
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-violet-100 text-violet-700'
                      }`}
                    >
                      {specialStoreNav.status === 'maintenance' ? 'Maintenance' : 'Coming Soon'}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500">
                  {activeShop ? `Filtered: ${activeShop.name}` : `Default: All ${shops.length} nearby stores`}
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <div className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs sm:text-sm font-extrabold text-slate-900">Phone Notifications</p>
                <p className="text-[11px] text-slate-500">
                  {typeof window !== 'undefined' &&
                  (Capacitor.isNativePlatform() || window.BharatAndroid) &&
                  !window.BharatAndroid?.openNotificationSettings
                    ? `Install v${APP_VERSION_NAME} APK once to activate phone notification bar alerts`
                    : 'Receive Admin offers & alerts directly in phone notification bar'}
                </p>
              </div>
            </div>

            {typeof window !== 'undefined' && window.BharatAndroid?.openNotificationSettings ? (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const ok = window.BharatAndroid.sendTestNotification?.();
                    if (ok) {
                      setProfileNotice({
                        type: 'success',
                        text: 'Test notification sent! Swipe down from top of your screen to view it.',
                      });
                    } else {
                      window.BharatAndroid.openNotificationSettings();
                    }
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-extrabold cursor-pointer"
                >
                  Test Alert
                </button>
                <button
                  type="button"
                  onClick={() => window.BharatAndroid.openNotificationSettings()}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold cursor-pointer ${
                    window.BharatAndroid.areNotificationsEnabled?.()
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-amber-400 text-slate-950'
                  }`}
                >
                  {window.BharatAndroid.areNotificationsEnabled?.() ? 'Allowed' : 'Allow Alerts'}
                </button>
              </div>
            ) : typeof window !== 'undefined' &&
              (Capacitor.isNativePlatform() || window.BharatAndroid) ? (
              <a
                href={`${FALLBACK_APK_URL}?v=${APP_VERSION_NAME}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-extrabold cursor-pointer shrink-0"
              >
                Update APK
              </a>
            ) : typeof window !== 'undefined' && 'Notification' in window ? (
              <button
                type="button"
                onClick={() => Notification.requestPermission().catch(() => {})}
                className="px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 text-[11px] font-extrabold cursor-pointer shrink-0"
              >
                {Notification.permission === 'granted' ? 'Enabled' : 'Allow Alerts'}
              </button>
            ) : (
              <span className="px-2.5 py-1 rounded-xl bg-slate-100 text-slate-600 text-[10px] font-bold shrink-0">
                App Only
              </span>
            )}
          </div>

          {!isNativeOrStandaloneApp() && (
            <div className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <PlusSquare className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs sm:text-sm font-extrabold text-slate-900">Home Screen Shortcut</p>
                  <p className="text-[11px] text-slate-500">
                    Add BharatBasket icon directly to your phone home screen (No APK)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={openInstallShortcutModal}
                className="px-3 py-1.5 rounded-xl bg-[#06371B] hover:bg-[#0D522B] text-[#D9F99D] text-[11px] font-extrabold cursor-pointer shrink-0"
              >
                Add Shortcut
              </button>
            </div>
          )}

          <div className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 bg-slate-50/50">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-extrabold text-slate-800">App Version</p>
                <p className="text-[11px] text-slate-500">BharatBasket v{APP_VERSION_NAME}</p>
              </div>
            </div>
            {user?.createdAt && (
              <span className="text-[10px] font-semibold text-slate-400 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                <span>Joined {new Date(user.createdAt).toLocaleDateString()}</span>
              </span>
            )}
          </div>
        </div>

        {/* Logout CTA */}
        {user && (
          <button
            type="button"
            onClick={() => {
              logout();
              onBack();
            }}
            className="w-full py-3.5 rounded-2xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-black text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Log Out from Account</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default Profile;
