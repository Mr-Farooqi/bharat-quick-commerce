import React, { useState, useEffect } from 'react';
import api from '../api';
import {
  Store,
  CheckCircle,
  XCircle,
  Clock,
  MapPin,
  Phone,
  Percent,
  Search,
  Check,
  ShieldAlert,
  Sliders
} from 'lucide-react';

const Shops = () => {
  const [shops, setShops] = useState([]);
  const [filter, setFilter] = useState('all'); // all, pending, approved
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [sellerMode, setSellerMode] = useState('single');
  const [savingMode, setSavingMode] = useState(false);
  const [modeFeedback, setModeFeedback] = useState('');

  const fetchSellerMode = async () => {
    try {
      const res = await api.get('/admin/customer-config');
      const mode = res.data?.config?.sellerMode === 'multiple' ? 'multiple' : 'single';
      setSellerMode(mode);
    } catch (err) {
      console.error('Failed to load seller mode:', err);
    }
  };

  const handleSellerModeChange = async (nextMode) => {
    if (nextMode === sellerMode || savingMode) return;
    setSavingMode(true);
    setModeFeedback('');
    try {
      const res = await api.put('/admin/customer-config', { sellerMode: nextMode });
      const savedMode = res.data?.config?.sellerMode === 'multiple' ? 'multiple' : 'single';
      setSellerMode(savedMode);
      setModeFeedback(
        savedMode === 'single'
          ? 'Single Seller Mode active: New seller registration disabled!'
          : 'Multiple Seller Mode active: New sellers can register.'
      );
      setTimeout(() => setModeFeedback(''), 3500);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update seller mode');
    } finally {
      setSavingMode(false);
    }
  };

  const fetchShops = async () => {
    try {
      const url = filter === 'all' ? '/admin/shops' : `/admin/shops?status=${filter}`;
      const res = await api.get(url);
      setShops(res.data.shops || []);
    } catch (err) {
      console.error('Failed to load shops:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSellerMode();
  }, []);

  useEffect(() => {
    fetchShops();
  }, [filter]);

  const handleUpdateStatus = async (shopId, isApproved) => {
    setUpdatingId(shopId);
    try {
      await api.put(`/admin/shops/${shopId}`, { isApproved });
      fetchShops();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update shop status');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleCommissionChange = async (shopId, currentVal) => {
    const newVal = prompt('Enter platform commission percentage (e.g. 10 for 10%):', currentVal || 10);
    if (newVal === null) return;
    const num = parseFloat(newVal);
    if (isNaN(num) || num < 0 || num > 50) {
      alert('Please enter a valid percentage between 0 and 50');
      return;
    }

    try {
      await api.put(`/admin/shops/${shopId}`, { commissionPercent: num });
      fetchShops();
    } catch (err) {
      alert('Failed to update commission');
    }
  };

  const filteredShops = shops.filter((shop) =>
    shop.name.toLowerCase().includes(search.toLowerCase()) ||
    shop.address?.city?.toLowerCase().includes(search.toLowerCase()) ||
    shop.owner?.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-3.5 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-4 sm:space-y-5">
      {/* Single Seller vs Multiple Seller Mode Control */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <Sliders className="w-4 h-4 text-amber-600" />
            <h2 className="text-sm sm:text-base font-black text-slate-900">
              Marketplace Seller Mode
            </h2>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                sellerMode === 'single'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
              }`}
            >
              {sellerMode === 'single' ? 'Single Seller Active' : 'Multiple Sellers Active'}
            </span>
          </div>
          <p className="text-xs text-slate-500">
            {sellerMode === 'single'
              ? 'Single Seller mode ON hai: Koi dusra naya seller account register nahi kar sakta.'
              : 'Multiple Seller mode ON hai: Naye sellers Seller App se account register kar sakte hain.'}
          </p>
          {modeFeedback && (
            <p className="text-xs font-bold text-emerald-700 pt-0.5">{modeFeedback}</p>
          )}
        </div>

        <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200/80 self-start lg:self-auto shrink-0">
          <button
            type="button"
            disabled={savingMode}
            onClick={() => handleSellerModeChange('single')}
            className={`px-3.5 py-2 rounded-lg text-xs font-extrabold transition-all cursor-pointer disabled:opacity-60 ${
              sellerMode === 'single'
                ? 'bg-slate-900 text-amber-400 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Single Seller
          </button>
          <button
            type="button"
            disabled={savingMode}
            onClick={() => handleSellerModeChange('multiple')}
            className={`px-3.5 py-2 rounded-lg text-xs font-extrabold transition-all cursor-pointer disabled:opacity-60 ${
              sellerMode === 'multiple'
                ? 'bg-slate-900 text-amber-400 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Multiple Seller
          </button>
        </div>
      </div>

      {/* Top Filter and Search bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 md:pb-0">
          {['all', 'pending', 'approved'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3.5 sm:px-4 py-2 rounded-xl text-xs font-extrabold capitalize whitespace-nowrap transition-all cursor-pointer ${
                filter === tab
                  ? 'bg-slate-900 text-amber-400 shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab === 'pending' ? 'Pending Approval' : tab}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search store name, city, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:bg-white focus:border-amber-400 transition-colors"
          />
        </div>
      </div>

      {/* Shops Grid */}
      {loading ? (
        <div className="p-12 flex justify-center">
          <div className="w-8 h-8 border-4 border-amber-400 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filteredShops.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80">
          <Store className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h4 className="font-bold text-slate-700 text-sm">No shops found matching filter</h4>
          <p className="text-xs text-slate-400 mt-1">Try switching tabs or searching another keyword.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
          {filteredShops.map((shop) => (
            <div
              key={shop._id}
              className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                {/* Shop Banner Header */}
                <div className="h-32 bg-gradient-to-br from-slate-900 via-emerald-950 to-emerald-800 relative overflow-hidden">
                  {shop.bannerImage && (
                    <img
                      src={shop.bannerImage}
                      alt={shop.name}
                      className="w-full h-full object-cover"
                    />
                  )}
                  <div className="absolute top-3 right-3 flex items-center gap-2">
                    {shop.isApproved ? (
                      <span className="px-3 py-1 rounded-full text-[10px] font-extrabold bg-emerald-500 text-white shadow-sm flex items-center gap-1">
                        <CheckCircle className="w-3 h-3" /> Approved & Live
                      </span>
                    ) : (
                      <span className="px-3 py-1 rounded-full text-[10px] font-extrabold bg-amber-500 text-white shadow-sm flex items-center gap-1">
                        <Clock className="w-3 h-3" /> Pending Verification
                      </span>
                    )}
                  </div>
                </div>

                {/* Shop Info */}
                <div className="p-5">
                  <h3 className="font-extrabold text-base text-slate-900 tracking-tight truncate">{shop.name}</h3>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">{shop.description}</p>

                  <div className="mt-4 space-y-2 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span className="truncate">{shop.address?.street}, {shop.address?.city} ({shop.address?.pincode})</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span>{shop.phone}</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-500">
                      <Store className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span className="truncate">Owner: {shop.owner?.name} ({shop.owner?.email})</span>
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                    <div>
                      <span className="text-[11px] font-bold text-slate-400 uppercase">Commission:</span>
                      <span className="ml-1.5 font-extrabold text-slate-900">{shop.commissionPercent || 10}%</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCommissionChange(shop._id, shop.commissionPercent)}
                      className="text-[11px] text-amber-600 font-extrabold hover:underline cursor-pointer"
                    >
                      Edit %
                    </button>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="p-4 bg-slate-50/80 border-t border-slate-100 flex items-center gap-2">
                {!shop.isApproved ? (
                  <button
                    type="button"
                    disabled={updatingId === shop._id}
                    onClick={() => handleUpdateStatus(shop._id, true)}
                    className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-xs cursor-pointer disabled:opacity-50"
                  >
                    <Check className="w-4 h-4" />
                    <span>Approve Merchant</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={updatingId === shop._id}
                    onClick={() => handleUpdateStatus(shop._id, false)}
                    className="flex-1 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>Suspend / Revoke</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Shops;
