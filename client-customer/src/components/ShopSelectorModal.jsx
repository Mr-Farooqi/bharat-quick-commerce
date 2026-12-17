import React, { useState } from 'react';
import { Store, MapPin, Clock, Star, Check, X, Search, ChevronRight } from 'lucide-react';
import { useShop } from '../context/ShopContext';

const ShopSelectorModal = () => {
  const { shops, activeShop, selectShop, showShopModal, setShowShopModal, loadingShops } = useShop();
  const [searchTerm, setSearchTerm] = useState('');

  if (!showShopModal) return null;

  const filteredShops = shops.filter((s) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    const nameMatch = s.name?.toLowerCase().includes(q);
    const cityMatch = s.address?.city?.toLowerCase().includes(q);
    const streetMatch = s.address?.street?.toLowerCase().includes(q);
    return nameMatch || cityMatch || streetMatch;
  });

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-slate-200 relative overflow-hidden max-h-[90vh] flex flex-col animate-in fade-in zoom-in-95 duration-150">
        
        {/* Close Button */}
        <button
          onClick={() => setShowShopModal(false)}
          className="absolute right-4 top-4 p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-black shrink-0 shadow-2xs">
            <Store className="w-6 h-6 text-emerald-700" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                SpecialStore • Select Shop
              </h3>
              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                &le; 5 km
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium">
              Use Default for all nearby shops, or pick a Special Store below
            </p>
          </div>
        </div>

        {/* Dedicated Default Section (Always visible at top of SpecialStore) */}
        {!loadingShops && shops.length > 0 && (
          <div className="mb-3">
            <div className="flex items-center justify-between px-1 mb-1.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700">
                Default Section
              </span>
              <span className="text-[10px] font-semibold text-slate-400">
                All Nearby Products
              </span>
            </div>
            <div
              onClick={() => selectShop(null)}
              className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 text-left ${
                !activeShop
                  ? 'bg-emerald-50/90 border-emerald-500 shadow-sm ring-1 ring-emerald-500'
                  : 'bg-slate-50/70 hover:bg-emerald-50/40 border-slate-200 hover:border-emerald-300'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 font-bold ${
                    !activeShop
                      ? 'bg-emerald-600 text-white'
                      : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  <Store className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-xs sm:text-sm font-black text-slate-900">
                      Default (All Shops • {shops.length})
                    </h4>
                    <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800">
                      Default
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                    Show products from every nearby partner store together
                  </p>
                </div>
              </div>
              <div className="shrink-0">
                {!activeShop ? (
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-black flex items-center gap-1 shadow-2xs">
                    <Check className="w-3.5 h-3.5" />
                    <span>Active</span>
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-800 text-[11px] font-extrabold hover:bg-emerald-600 hover:text-white hover:border-emerald-600 transition-colors">
                    Switch Default
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Search Input if multiple shops */}
        {shops.length > 3 && (
          <div className="relative mb-2.5">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search nearby shops by name or locality..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium placeholder-slate-400 focus:outline-none focus:border-emerald-500"
            />
          </div>
        )}

        {!loadingShops && shops.length > 0 && (
          <div className="flex items-center justify-between px-1 mb-1.5">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">
              Special Stores ({filteredShops.length})
            </span>
            <span className="text-[10px] font-medium text-slate-400">
              Tap 1 shop to filter
            </span>
          </div>
        )}

        {/* Shop List */}
        <div className="overflow-y-auto space-y-2.5 flex-1 pr-1">
          {loadingShops ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-400">
              <div className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs font-semibold">Finding nearby shops...</p>
            </div>
          ) : filteredShops.length === 0 ? (
            <div className="py-10 text-center text-slate-500">
              <Store className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-xs font-bold">No partner shops found</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Try searching with another keyword or use Default above.</p>
            </div>
          ) : (
            filteredShops.map((shop) => {
              const isSelected = activeShop?._id === shop._id;
              return (
                <div
                  key={shop._id}
                  onClick={() => selectShop(shop)}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 text-left ${
                    isSelected
                      ? 'bg-emerald-50/80 border-emerald-500 shadow-sm ring-1 ring-emerald-500'
                      : 'bg-white hover:bg-slate-50 border-slate-200/90 hover:border-emerald-300'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 font-bold ${
                        isSelected
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      <Store className="w-5 h-5" />
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-xs sm:text-sm font-black text-slate-900 truncate">
                          {shop.name}
                        </h4>
                        {shop.rating && (
                          <span className="text-[10px] font-extrabold px-1.5 py-0.2 rounded-md bg-amber-100 text-amber-900 flex items-center gap-0.5">
                            <Star className="w-2.5 h-2.5 fill-amber-500 text-amber-500" />
                            {shop.rating}
                          </span>
                        )}
                        {shop.distanceKm && (
                          <span className="text-[10px] font-extrabold px-1.5 py-0.2 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
                            {shop.distanceKm} km away
                          </span>
                        )}
                      </div>

                      <p className="text-[11px] text-slate-500 font-medium truncate mt-0.5">
                        {shop.address?.street}, {shop.address?.city}
                      </p>
                      <p className="text-[10px] text-emerald-700 font-bold flex items-center gap-1 mt-0.5">
                        <Clock className="w-3 h-3 text-emerald-600" />
                        <span>Delivery in {shop.deliveryTime || '10-15 mins'}</span>
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {isSelected ? (
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-black flex items-center gap-1 shadow-2xs">
                        <Check className="w-3.5 h-3.5" />
                        <span>Selected</span>
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 hover:bg-emerald-100 hover:text-emerald-800 text-[11px] font-bold transition-colors">
                        Select
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer info note */}
        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
          <span>{shops.length} verified sellers within 5 km</span>
          <span className="font-semibold text-emerald-700">All prices & inventory synced</span>
        </div>
      </div>
    </div>
  );
};

export default ShopSelectorModal;
