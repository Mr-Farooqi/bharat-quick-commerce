import React, { useState, useEffect } from 'react';
import api from '../api';
import {
  Boxes,
  Plus,
  Search,
  CheckCircle2,
  AlertCircle,
  Edit3,
  X
} from 'lucide-react';

const Inventory = () => {
  const [inventory, setInventory] = useState([]);
  const [availableMaster, setAvailableMaster] = useState([]);
  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState('all'); // all | in_stock | out_of_stock
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [editPriceVal, setEditPriceVal] = useState('');
  const [editDiscountVal, setEditDiscountVal] = useState('');
  const [feedback, setFeedback] = useState(null);

  // Add Item Modal Form State
  const [selectedProductId, setSelectedProductId] = useState('');
  const [price, setPrice] = useState('');
  const [discountPrice, setDiscountPrice] = useState('');
  const [stock, setStock] = useState('20');
  const [submitting, setSubmitting] = useState(false);

  const fetchInventory = async () => {
    try {
      const res = await api.get('/seller/inventory');
      setInventory(res.data.inventory || []);
      const masterList = res.data.availableMasterProducts || [];
      setAvailableMaster(masterList);
      if (masterList.length > 0 && !selectedProductId) {
        setSelectedProductId(masterList[0]._id);
        setPrice(masterList[0].defaultPrice);
      }
    } catch (err) {
      console.error('Failed to load inventory:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInventory();
  }, []);

  const handleToggleAvailability = async (item) => {
    try {
      await api.put(`/seller/inventory/${item._id}`, {
        isAvailable: !item.isAvailable,
      });
      fetchInventory();
    } catch {
      setFeedback({ type: 'error', text: 'Failed to update availability.' });
    }
  };

  const handleQuickStockUpdate = async (item, delta) => {
    const newStock = Math.max(0, Number(item.stock || 0) + delta);
    try {
      await api.put(`/seller/inventory/${item._id}`, {
        stock: newStock,
        isAvailable: newStock > 0,
      });
      fetchInventory();
    } catch {
      setFeedback({ type: 'error', text: 'Failed to update stock count.' });
    }
  };

  const openPriceEditor = (item) => {
    setEditingItem(item);
    setEditPriceVal(String(item.price || ''));
    setEditDiscountVal(item.discountPrice ? String(item.discountPrice) : '');
  };

  const handleSavePriceEdit = async (e) => {
    e.preventDefault();
    if (!editingItem) return;
    const numPrice = parseFloat(editPriceVal);
    if (isNaN(numPrice) || numPrice <= 0) {
      setFeedback({ type: 'error', text: 'Enter a valid selling price.' });
      return;
    }
    const numDiscount = editDiscountVal ? parseFloat(editDiscountVal) : null;
    setSubmitting(true);
    try {
      await api.put(`/seller/inventory/${editingItem._id}`, {
        price: numPrice,
        discountPrice: numDiscount,
      });
      setEditingItem(null);
      setFeedback({ type: 'success', text: 'Product pricing updated!' });
      fetchInventory();
    } catch {
      setFeedback({ type: 'error', text: 'Failed to update price.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddToInventory = async (e) => {
    e.preventDefault();
    if (!selectedProductId) return;
    setSubmitting(true);
    try {
      await api.post('/seller/inventory', {
        productId: selectedProductId,
        price: Number(price),
        discountPrice: discountPrice ? Number(discountPrice) : null,
        stock: Number(stock) || 10,
        isAvailable: true,
      });
      setShowAddModal(false);
      setDiscountPrice('');
      setFeedback({ type: 'success', text: 'Product added to your store shelf!' });
      fetchInventory();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to add item to inventory.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const inStockCount = inventory.filter((i) => i.isAvailable && i.stock > 0).length;
  const outStockCount = inventory.length - inStockCount;

  const filtered = inventory.filter((item) => {
    const matchesText =
      item.product?.name?.toLowerCase().includes(search.toLowerCase()) ||
      item.product?.brand?.toLowerCase().includes(search.toLowerCase());
    if (!matchesText) return false;
    const active = item.isAvailable && item.stock > 0;
    if (stockFilter === 'in_stock') return active;
    if (stockFilter === 'out_of_stock') return !active;
    return true;
  });

  return (
    <div className="p-3.5 sm:p-6 lg:p-8 space-y-5 max-w-7xl mx-auto">
      {feedback && (
        <div
          className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 text-xs font-bold ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button type="button" onClick={() => setFeedback(null)} className="p-1 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-4 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <h2 className="text-base sm:text-lg font-black text-slate-900">
            Inventory &amp; Shelf Pricing
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {inStockCount} in stock • {outStockCount} out of stock • {inventory.length} total items
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="w-full sm:w-auto px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl text-xs flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add From Catalog ({availableMaster.length})</span>
        </button>
      </div>

      {/* Search & Status Filter Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search items or brand..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:border-emerald-500 shadow-xs"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {[
            { id: 'all', label: `All (${inventory.length})` },
            { id: 'in_stock', label: `In Stock (${inStockCount})` },
            { id: 'out_of_stock', label: `Out of Stock (${outStockCount})` },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStockFilter(f.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap cursor-pointer ${
                stockFilter === f.id
                  ? 'bg-slate-900 text-emerald-400'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="p-12 flex justify-center">
          <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 sm:p-12 text-center border border-slate-200/80 shadow-xs">
          <Boxes className="w-11 h-11 text-slate-300 mx-auto mb-3" />
          <h4 className="font-black text-slate-800 text-sm">No matching items</h4>
          <p className="text-xs text-slate-500 mt-1">
            Try clearing search or add items from the Master Catalog.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden lg:block bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200/80 text-[11px] font-black text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="py-4 px-6">Product Item</th>
                    <th className="py-4 px-4">Category</th>
                    <th className="py-4 px-4">Selling Price</th>
                    <th className="py-4 px-4">Stock Units</th>
                    <th className="py-4 px-4">Availability</th>
                    <th className="py-4 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {filtered.map((item) => {
                    const isAvailable = item.isAvailable && item.stock > 0;
                    return (
                      <tr key={item._id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-6">
                          <div className="flex items-center gap-3">
                            <img
                              src={item.product?.image}
                              alt={item.product?.name}
                              className="w-11 h-11 object-contain rounded-xl bg-slate-50 p-1 border border-slate-100 shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="font-black text-slate-900 text-sm truncate max-w-[240px]">
                                {item.product?.name}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {item.product?.unit} • {item.product?.brand}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 font-semibold">
                          {item.product?.category?.name || 'General'}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <div>
                              <span className="font-black text-slate-900 text-sm">₹{item.price}</span>
                              {item.discountPrice && (
                                <span className="text-[11px] text-emerald-600 font-bold ml-1.5">
                                  (₹{item.discountPrice})
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => openPriceEditor(item)}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-700 cursor-pointer"
                              title="Edit Price"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleQuickStockUpdate(item, -1)}
                              className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-900 font-black cursor-pointer"
                            >
                              -
                            </button>
                            <span
                              className={`font-black text-sm px-2 tabular-nums ${
                                item.stock < 5 ? 'text-rose-600' : 'text-slate-900'
                              }`}
                            >
                              {item.stock}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleQuickStockUpdate(item, +5)}
                              className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-900 font-black cursor-pointer"
                            >
                              +5
                            </button>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <button
                            type="button"
                            onClick={() => handleToggleAvailability(item)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase cursor-pointer ${
                              isAvailable
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-rose-50 text-rose-700 border border-rose-200'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                isAvailable ? 'bg-emerald-500' : 'bg-rose-500'
                              }`}
                            />
                            <span>{isAvailable ? 'In Stock' : 'Out of Stock'}</span>
                          </button>
                        </td>
                        <td className="py-3.5 px-6 text-right">
                          <button
                            type="button"
                            onClick={() => openPriceEditor(item)}
                            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold cursor-pointer"
                          >
                            Edit Price
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile & Tablet Cards */}
          <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filtered.map((item) => {
              const isAvailable = item.isAvailable && item.stock > 0;
              return (
                <div
                  key={item._id}
                  className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={item.product?.image}
                        alt={item.product?.name}
                        className="w-12 h-12 object-contain rounded-xl bg-slate-50 p-1 border border-slate-100 shrink-0"
                      />
                      <div className="min-w-0">
                        <h4 className="font-black text-slate-900 text-sm truncate">
                          {item.product?.name}
                        </h4>
                        <p className="text-[11px] text-slate-500 truncate">
                          {item.product?.unit} • {item.product?.category?.name || 'General'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleAvailability(item)}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase shrink-0 cursor-pointer ${
                        isAvailable
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}
                    >
                      {isAvailable ? 'In Stock' : 'Out'}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => openPriceEditor(item)}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>₹{item.price}</span>
                      {item.discountPrice && (
                        <span className="text-[10px] text-emerald-700">(₹{item.discountPrice})</span>
                      )}
                      <Edit3 className="w-3 h-3 text-slate-500" />
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleQuickStockUpdate(item, -1)}
                        className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-black text-xs cursor-pointer"
                      >
                        -1
                      </button>
                      <span
                        className={`min-w-[32px] text-center font-black text-xs tabular-nums ${
                          item.stock < 5 ? 'text-rose-600' : 'text-slate-900'
                        }`}
                      >
                        {item.stock}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleQuickStockUpdate(item, +5)}
                        className="w-8 h-8 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-black text-xs cursor-pointer"
                      >
                        +5
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Edit Price Modal */}
      {editingItem && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-black text-slate-900 truncate">
                Edit Price • {editingItem.product?.name}
              </h3>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="p-1.5 rounded-full bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSavePriceEdit} className="space-y-3.5">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Selling Price (₹)</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={editPriceVal}
                  onChange={(e) => setEditPriceVal(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-black text-slate-900"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Offer / Discount Price (₹) (Optional)
                </label>
                <input
                  type="number"
                  min="1"
                  value={editDiscountVal}
                  onChange={(e) => setEditDiscountVal(e.target.value)}
                  placeholder="Leave blank if none"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-xs font-bold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : 'Save Price'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Item From Master Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-slate-200 max-h-[90dvh] overflow-y-auto">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="text-base font-black text-slate-900">Add Product from Master Catalog</h3>
                <p className="text-xs text-slate-500">Pick a product and set your store selling price</p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-full bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {availableMaster.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500">
                All master products are already stocked in your shop!
              </div>
            ) : (
              <form onSubmit={handleAddToInventory} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Select Product</label>
                  <select
                    value={selectedProductId}
                    onChange={(e) => {
                      const prodId = e.target.value;
                      setSelectedProductId(prodId);
                      const found = availableMaster.find((m) => m._id === prodId);
                      if (found) setPrice(found.defaultPrice);
                    }}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-emerald-500"
                  >
                    {availableMaster.map((m) => (
                      <option key={m._id} value={m._id}>
                        {m.name} ({m.unit}) - MRP ₹{m.defaultPrice}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Selling Price (₹)</label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Initial Stock Units</label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={stock}
                      onChange={(e) => setStock(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Discount Price (₹) (Optional)
                  </label>
                  <input
                    type="number"
                    min="1"
                    placeholder="Leave empty if no discount"
                    value={discountPrice}
                    onChange={(e) => setDiscountPrice(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold rounded-xl shadow-xs disabled:opacity-50 cursor-pointer"
                  >
                    {submitting ? 'Stocking...' : 'Add to Shelf'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Inventory;
