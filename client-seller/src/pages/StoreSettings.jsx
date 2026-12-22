import React, { useState, useEffect } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { Store, MapPin, Phone, CheckCircle2, AlertCircle, Compass, LogOut } from 'lucide-react';

const StoreSettings = () => {
  const { shop, user, logout, refreshShop } = useAuth();

  const [name, setName] = useState(shop?.name || '');
  const [phone, setPhone] = useState(shop?.phone || '');
  const [description, setDescription] = useState(shop?.description || '');
  const [street, setStreet] = useState(shop?.address?.street || '');
  const [city, setCity] = useState(shop?.address?.city || '');
  const [stateName, setStateName] = useState(shop?.address?.state || 'Delhi');
  const [pincode, setPincode] = useState(shop?.address?.pincode || '');
  const [deliveryRadiusKm, setDeliveryRadiusKm] = useState(shop?.deliveryRadiusKm || 8);
  const [bannerImage, setBannerImage] = useState(shop?.bannerImage || '');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (!shop) return;
    setName(shop.name || '');
    setPhone(shop.phone || '');
    setDescription(shop.description || '');
    setStreet(shop.address?.street || '');
    setCity(shop.address?.city || '');
    setStateName(shop.address?.state || 'Delhi');
    setPincode(shop.address?.pincode || '');
    setDeliveryRadiusKm(shop.deliveryRadiusKm || 8);
    setBannerImage(shop.bannerImage || '');
  }, [shop?._id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      await api.put('/seller/shop', {
        name,
        phone,
        description,
        deliveryRadiusKm: Number(deliveryRadiusKm),
        bannerImage,
        address: {
          street,
          city,
          state: stateName || 'Delhi',
          pincode,
        },
      });
      setFeedback({ type: 'success', text: 'Store profile & delivery radius saved!' });
      refreshShop();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update store settings.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-3.5 sm:p-6 lg:p-8 max-w-4xl mx-auto space-y-5">
      {/* Live Storefront Listing Preview */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="relative h-28 sm:h-36 bg-gradient-to-r from-[#0B0F19] via-emerald-950 to-emerald-800 flex items-end p-4 sm:p-5">
          {bannerImage && (
            <img
              src={bannerImage}
              alt={name || 'Store Banner'}
              className="absolute inset-0 w-full h-full object-cover opacity-45"
            />
          )}
          <div className="relative z-10 flex items-center justify-between gap-3 w-full">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-white text-emerald-700 flex items-center justify-center shadow-lg shrink-0">
                <Store className="w-6 h-6" />
              </div>
              <div className="min-w-0 text-white">
                <h2 className="text-base sm:text-lg font-black truncate">{name || 'Your Store Name'}</h2>
                <p className="text-[11px] text-slate-200 truncate">
                  {[street, city, pincode].filter(Boolean).join(', ') || 'Add store address below'}
                </p>
              </div>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-[10px] font-black uppercase shrink-0 ${
                shop?.isOpen ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'
              }`}
            >
              {shop?.isOpen ? 'Open Now' : 'Closed'}
            </span>
          </div>
        </div>
        <div className="px-4 sm:px-5 py-3 bg-slate-50 flex flex-wrap items-center gap-4 text-[11px] font-bold text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-emerald-600" />
            <span>Radius: {deliveryRadiusKm} km</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Phone className="w-3.5 h-3.5 text-emerald-600" />
            <span>{phone || '—'}</span>
          </span>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white p-4 sm:p-6 lg:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-5"
      >
        <div>
          <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">
            Store Name
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-bold text-slate-900 focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">
              Store Contact Phone
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-bold text-slate-900 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">
              Delivery Radius (km)
            </label>
            <input
              type="number"
              min="1"
              max="25"
              required
              value={deliveryRadiusKm}
              onChange={(e) => setDeliveryRadiusKm(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-bold text-slate-900 focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">
            About Store / Tagline
          </label>
          <textarea
            rows="2"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div>
          <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">
            Storefront Banner Image URL
          </label>
          <input
            type="url"
            value={bannerImage}
            onChange={(e) => setBannerImage(e.target.value)}
            placeholder="https://..."
            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div className="pt-4 border-t border-slate-100 space-y-3">
          <h4 className="text-xs font-black text-slate-900 uppercase flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-emerald-600" />
            <span>Store Physical Location</span>
          </h4>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
              Street Address
            </label>
            <input
              type="text"
              required
              value={street}
              onChange={(e) => setStreet(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">City</label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">State</label>
              <input
                type="text"
                required
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Pincode</label>
              <input
                type="text"
                required
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="w-full sm:w-auto px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl shadow-sm transition-all disabled:opacity-50 cursor-pointer"
          >
            {submitting ? 'Saving...' : 'Save Store Changes'}
          </button>
        </div>
      </form>

      {/* Merchant Account & Logout Card */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-4 sm:p-5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
            Merchant Account
          </p>
          <p className="text-xs sm:text-sm font-black text-slate-900 truncate mt-0.5">
            {user?.name || 'Partner Merchant'}
          </p>
          <p className="text-[11px] font-semibold text-slate-500 truncate">
            {user?.email || user?.phone || ''}
          </p>
        </div>
        <button
          type="button"
          onClick={logout}
          className="px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
};

export default StoreSettings;
