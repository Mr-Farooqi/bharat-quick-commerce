import React, { useState, useEffect } from 'react';
import api from '../api';
import ProductCard from '../components/ProductCard';
import CategoryBar from '../components/CategoryBar';
import { useLocation } from '../context/LocationContext';
import { useShop } from '../context/ShopContext';
import {
  Clock,
  Sparkles,
  MapPin,
  Search,
  AlertTriangle,
  Navigation,
  Compass,
  ArrowRight,
  Store,
  Star
} from 'lucide-react';

const Home = ({ search, setSearch }) => {
  const { location, setShowLocationModal, presetLocations, updateLocation } = useLocation();
  const { shops, activeShop, isServiceAvailable, loadingShops, setShowShopModal } = useShop();
  const [categories, setCategories] = useState([]);
  const [activeCategory, setActiveCategory] = useState('all');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  // 1. Fetch categories
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const catsRes = await api.get('/customer/categories');
        setCategories(catsRes.data.categories || []);
      } catch (err) {
        console.error('Failed to load categories:', err);
      }
    };
    fetchCategories();
  }, []);

  // 2. Fetch products exclusively for active shop
  useEffect(() => {
    if (!activeShop?._id) {
      setProducts([]);
      setLoading(false);
      return;
    }

    const fetchShopProducts = async () => {
      setLoading(true);
      try {
        const catQuery = activeCategory !== 'all' ? `?category=${activeCategory}` : '';
        const res = await api.get(`/customer/shops/${activeShop._id}/products${catQuery}`);
        setProducts(res.data.products || []);
      } catch (err) {
        console.error('Failed to load shop products:', err);
        setProducts([]);
      } finally {
        setLoading(false);
      }
    };

    fetchShopProducts();
  }, [activeShop?._id, activeCategory]);

  const filteredProducts = products.filter((item) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    const nameMatch = item.product?.name.toLowerCase().includes(q);
    const brandMatch = item.product?.brand?.toLowerCase().includes(q);
    return nameMatch || brandMatch;
  });

  return (
    <div className="space-y-6 pb-20">
      {/* Category Bar */}
      <CategoryBar
        categories={categories}
        activeCategory={activeCategory}
        setActiveCategory={setActiveCategory}
      />

      <div className="max-w-7xl mx-auto px-3 sm:px-6 space-y-4 sm:space-y-6">
        
        {/* Promotional Banner */}
        <div className="rounded-2xl sm:rounded-3xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-300 p-4 sm:p-6 md:p-8 text-slate-950 flex flex-col md:flex-row items-center justify-between gap-4 sm:gap-6 shadow-md relative overflow-hidden">
          <div className="space-y-2 max-w-lg z-10">
            <span className="px-3 py-1 rounded-full bg-slate-950 text-yellow-300 font-extrabold text-[10px] tracking-wider uppercase inline-flex items-center gap-1.5 shadow-sm">
              <Sparkles className="w-3 h-3 text-yellow-400" />
              <span>Superfast 5km Hyperlocal Delivery</span>
            </span>
            <h2 className="text-2xl md:text-3xl font-black tracking-tight leading-tight">
              Fresh Daily Groceries & Milk in 10-15 Minutes!
            </h2>
            <p className="text-xs font-semibold text-slate-800">
              Dispatched from verified partner stores within 5 km of your location.
            </p>
          </div>

          <div className="flex items-center gap-4 z-10">
            <div className="p-4 rounded-2xl bg-white/80 backdrop-blur-sm border border-white/60 shadow-md text-center">
              <span className="text-3xl font-black text-slate-900 block">10</span>
              <span className="text-[10px] font-extrabold text-slate-600 uppercase">Minutes avg</span>
            </div>
            <div className="p-4 rounded-2xl bg-white/80 backdrop-blur-sm border border-white/60 shadow-md text-center">
              <span className="text-3xl font-black text-emerald-700 block">0₹</span>
              <span className="text-[10px] font-extrabold text-slate-600 uppercase">Free delivery &gt; ₹199</span>
            </div>
          </div>
        </div>

        {/* CONDITION 1: SERVICE NOT ALLOWED ON THIS LOCATION (< 5KM NO SELLER) */}
        {!loading && (!isServiceAvailable || shops.length === 0) ? (
          <div className="bg-white rounded-3xl p-6 sm:p-12 text-center border-2 border-rose-200/90 shadow-xl max-w-2xl mx-auto my-6 space-y-4 animate-fade-in">
            <div className="w-16 h-16 rounded-3xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto shadow-inner">
              <AlertTriangle className="w-8 h-8" />
            </div>

            <div>
              <span className="px-3 py-1 rounded-full bg-rose-100 text-rose-800 text-[10px] font-black uppercase tracking-wider">
                OUT OF 5KM DELIVERY RADIUS
              </span>
              <h3 className="text-xl sm:text-2xl font-black text-slate-900 mt-2.5">
                Service Not Allowed On This Location
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-2 max-w-lg mx-auto leading-relaxed">
                BharatBasket superfast 10-minute grocery delivery is currently active strictly within a <strong>5 km radius</strong> of our verified partner dark stores. We don't have an active merchant within 5 km of:
              </p>
            </div>

            {/* Current rejected address pill */}
            <div className="p-3.5 rounded-2xl bg-rose-50/60 border border-rose-200 text-xs text-slate-800 flex items-center justify-between max-w-md mx-auto">
              <div className="flex items-center gap-2.5 truncate pr-2 text-left">
                <MapPin className="w-4 h-4 text-rose-600 shrink-0" />
                <div className="truncate">
                  <span className="font-extrabold truncate block">
                    {location.gali ? `${location.gali}, ${location.area}` : location.title}
                  </span>
                  <span className="text-[10px] text-slate-500 truncate block">
                    {location.city} {location.pincode ? `• ${location.pincode}` : ''}
                  </span>
                </div>
              </div>
              <span className="text-[10px] font-black bg-rose-200 text-rose-800 px-2.5 py-1 rounded-md shrink-0">
                &gt; 5 km Away
              </span>
            </div>

            {/* CTAs to Change Location */}
            <div className="pt-3 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setShowLocationModal(true)}
                className="w-full sm:w-auto px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <MapPin className="w-4 h-4" />
                <span>Change Delivery Location</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const cp = presetLocations.find((l) => l.title.includes('Connaught Place')) || presetLocations[0];
                  if (cp) updateLocation(cp);
                }}
                className="w-full sm:w-auto px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Compass className="w-4 h-4 text-amber-600" />
                <span>Try Connaught Place (&lt; 1 km)</span>
              </button>
            </div>
          </div>
        ) : (
          /* CONDITION 2: SERVICE ALLOWED (SHOPS AVAILABLE WITHIN 5KM) */
          <>
            {/* Active Selected Shop Card Header */}
            {activeShop && (
              <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-emerald-200/90 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-in fade-in">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-black shrink-0 shadow-md">
                    <Store className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 tracking-wider">
                        Ordering From Store
                      </span>
                      <h3 className="text-base sm:text-lg font-black text-slate-900 truncate">
                        {activeShop.name}
                      </h3>
                      {activeShop.rating && (
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 flex items-center gap-1">
                          <Star className="w-2.5 h-2.5 fill-amber-500 text-amber-500" />
                          {activeShop.rating}
                        </span>
                      )}
                      {activeShop.distanceKm && (
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                          📍 {activeShop.distanceKm} km away (&le; 5km)
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 font-medium truncate mt-0.5">
                      {activeShop.address?.street}, {activeShop.address?.city} &bull; Delivering in {activeShop.deliveryTime || '10-15 mins'}
                    </p>
                  </div>
                </div>

                {shops.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setShowShopModal(true)}
                    className="shrink-0 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 text-slate-700 text-xs font-bold transition-all flex items-center justify-center gap-2 border border-slate-200 cursor-pointer"
                  >
                    <Store className="w-4 h-4 text-emerald-600" />
                    <span>Change Store ({shops.length} within 5km)</span>
                  </button>
                )}
              </div>
            )}

            {/* Products Grid */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-extrabold text-base text-slate-900">
                    {activeCategory === 'all'
                      ? 'Daily Essentials & Groceries'
                      : activeCategory.replace(/-/g, ' ').toUpperCase()}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    {filteredProducts.length} items available from <span className="font-bold text-emerald-700">{activeShop?.name || 'Selected Store'}</span> (10-15 min dispatch)
                  </p>
                </div>
              </div>

              {loading ? (
                <div className="py-20 flex justify-center">
                  <div className="w-8 h-8 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80">
                  <Search className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                  <h4 className="font-bold text-slate-700 text-sm">No items found matching search</h4>
                  <p className="text-xs text-slate-400 mt-1">Try another keyword or select All Categories.</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
                  {filteredProducts.map((item) => (
                    <ProductCard key={item._id} item={item} shop={activeShop} />
                  ))}
                </div>
              )}
            </div>
          </>
        )}

      </div>
    </div>
  );
};

export default Home;
