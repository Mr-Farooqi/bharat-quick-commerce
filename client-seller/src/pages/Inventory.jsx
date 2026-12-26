import React, { useState, useEffect } from 'react';
import api from '../api';
import {
  Boxes,
  Plus,
  Search,
  CheckCircle2,
  AlertCircle,
  Edit3,
  X,
  FolderPlus,
  Sparkles,
  Clock,
  XCircle,
  Upload,
  Trash2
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

  const [categories, setCategories] = useState([]);
  const [sellerCategories, setSellerCategories] = useState([]);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [catName, setCatName] = useState('');
  const [catImage, setCatImage] = useState('');
  const [catSubmitting, setCatSubmitting] = useState(false);

  const [showNewProductModal, setShowNewProductModal] = useState(false);
  const [npName, setNpName] = useState('');
  const [npCategoryMode, setNpCategoryMode] = useState('existing');
  const [npCategoryId, setNpCategoryId] = useState('');
  const [npNewCategory, setNpNewCategory] = useState('');
  const [npBrand, setNpBrand] = useState('');
  const [npUnit, setNpUnit] = useState('1 pc');
  const [npImage, setNpImage] = useState('');
  const [npDescription, setNpDescription] = useState('');
  const [npPrice, setNpPrice] = useState('');
  const [npDiscountPrice, setNpDiscountPrice] = useState('');
  const [npStock, setNpStock] = useState('10');
  const [npSubmitting, setNpSubmitting] = useState(false);
  const [statusBanner, setStatusBanner] = useState(null);
  const [requireCatalogApproval, setRequireCatalogApproval] = useState(true);
  const [editingCategory, setEditingCategory] = useState(null);
  const [editCatSubmitting, setEditCatSubmitting] = useState(false);
  const [editName, setEditName] = useState('');
  const [editBrand, setEditBrand] = useState('');
  const [editUnit, setEditUnit] = useState('');
  const [editImage, setEditImage] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editCategoryId, setEditCategoryId] = useState('');
  const [editStockVal, setEditStockVal] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const handleConfirmDeleteItem = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      const res = await api.delete(`/seller/inventory/${deleteTarget._id}`);
      setStatusBanner({
        type: 'success',
        text: res.data?.message || `"${deleteTarget.product?.name || 'Item'}" deleted from inventory.`,
      });
      setDeleteTarget(null);
      await fetchInventory();
    } catch (err) {
      setStatusBanner({
        type: 'error',
        text: err.response?.data?.message || 'Failed to delete inventory item.',
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleLocalImageSelect = (file, setter) => {
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) {
      setStatusBanner({ type: 'error', text: 'Image size 1.5MB se kam rakhein.' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setter(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleRequestCategory = async (e) => {
    e.preventDefault();
    if (!catName.trim()) return;
    setCatSubmitting(true);
    try {
      const res = await api.post('/seller/categories', {
        name: catName.trim(),
        image: catImage.trim(),
      });
      setStatusBanner({ type: 'success', text: res.data.message || 'Category request sent for Admin approval!' });
      setCatName('');
      setCatImage('');
      setShowCategoryModal(false);
      await fetchInventory();
    } catch (err) {
      setStatusBanner({ type: 'error', text: err.response?.data?.message || 'Category request failed' });
    } finally {
      setCatSubmitting(false);
    }
  };

  const handleRequestNewProduct = async (e) => {
    e.preventDefault();
    if (!npName.trim() || !npPrice) return;
    setNpSubmitting(true);
    try {
      const payload = {
        name: npName.trim(),
        categoryId: npCategoryMode === 'existing' ? npCategoryId : undefined,
        newCategoryName: npCategoryMode === 'new' ? npNewCategory.trim() : undefined,
        brand: npBrand.trim() || 'Local Brand',
        unit: npUnit.trim() || '1 pc',
        image: npImage.trim(),
        description: npDescription.trim(),
        price: Number(npPrice),
        discountPrice: npDiscountPrice ? Number(npDiscountPrice) : undefined,
        stock: Number(npStock || 0),
      };
      const res = await api.post('/seller/products/request', payload);
      setStatusBanner({ type: 'success', text: res.data.message || 'New stock sent for Admin approval!' });
      setNpName('');
      setNpNewCategory('');
      setNpBrand('');
      setNpUnit('1 pc');
      setNpImage('');
      setNpDescription('');
      setNpPrice('');
      setNpDiscountPrice('');
      setNpStock('10');
      setShowNewProductModal(false);
      await fetchInventory();
    } catch (err) {
      setStatusBanner({ type: 'error', text: err.response?.data?.message || 'Product request failed' });
    } finally {
      setNpSubmitting(false);
    }
  };

  const fetchInventory = async () => {
    try {
      const res = await api.get('/seller/inventory');
      setInventory(res.data.inventory || []);
      const masterList = res.data.availableMasterProducts || [];
      setAvailableMaster(masterList);
      const catList = res.data.categories || [];
      setCategories(catList);
      setSellerCategories(res.data.sellerCategories || []);
      setRequireCatalogApproval(res.data.requireCatalogApproval !== false);
      if (catList.length > 0 && !npCategoryId) {
        setNpCategoryId(catList[0]._id);
      }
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
    setEditStockVal(String(item.stock ?? 0));
    setEditName(item.product?.name || '');
    setEditBrand(item.product?.brand || '');
    setEditUnit(item.product?.unit || '');
    setEditImage(item.product?.image || '');
    setEditDescription(item.product?.description || '');
    setEditCategoryId(item.product?.category?._id || '');
  };

  const handleSaveCategoryEdit = async (e) => {
    e.preventDefault();
    if (!editingCategory || !editingCategory.name?.trim()) return;
    setEditCatSubmitting(true);
    try {
      const res = await api.put(`/seller/categories/${editingCategory._id}`, {
        name: editingCategory.name.trim(),
        image: editingCategory.image || '',
      });
      setStatusBanner({ type: 'success', text: res.data.message || 'Category updated!' });
      setEditingCategory(null);
      await fetchInventory();
    } catch (err) {
      setStatusBanner({ type: 'error', text: err.response?.data?.message || 'Category update failed' });
    } finally {
      setEditCatSubmitting(false);
    }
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
    const payload = {
      price: numPrice,
      discountPrice: numDiscount,
      stock: editStockVal !== '' ? Math.max(0, Number(editStockVal)) : undefined,
    };
    if (!requireCatalogApproval) {
      payload.name = editName.trim();
      payload.brand = editBrand.trim();
      payload.unit = editUnit.trim();
      payload.image = editImage.trim();
      payload.description = editDescription.trim();
      if (editCategoryId) payload.categoryId = editCategoryId;
    }
    setSubmitting(true);
    try {
      await api.put(`/seller/inventory/${editingItem._id}`, payload);
      setEditingItem(null);
      setFeedback({
        type: 'success',
        text: requireCatalogApproval ? 'Product pricing & stock updated!' : 'Product & stock updated directly!',
      });
      fetchInventory();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to update product.' });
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
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 bg-white p-4 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base sm:text-lg font-black text-slate-900">
              Inventory &amp; Shelf Pricing
            </h2>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase border ${
                requireCatalogApproval
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
              }`}
            >
              {requireCatalogApproval ? 'Admin Approval Needed' : 'Direct Add & Edit ON'}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {inStockCount} in stock • {outStockCount} out of stock • {inventory.length} total items
            {!requireCatalogApproval && ' • Nayi category & product seedhe live honge'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          <button
            type="button"
            onClick={() => setShowCategoryModal(true)}
            className="flex-1 sm:flex-none px-3.5 py-2.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-extrabold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer shrink-0"
          >
            <FolderPlus className="w-4 h-4" />
            <span>{requireCatalogApproval ? 'Request Category' : 'Add Category'}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowNewProductModal(true)}
            className="flex-1 sm:flex-none px-3.5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer shrink-0"
          >
            <Sparkles className="w-4 h-4" />
            <span>Add New Stock</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="w-full sm:w-auto px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl text-xs flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add From Catalog ({availableMaster.length})</span>
          </button>
        </div>
      </div>

      {statusBanner && (
        <div
          className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-xs font-bold ${
            statusBanner.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {statusBanner.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{statusBanner.text}</span>
          </div>
          <button type="button" onClick={() => setStatusBanner(null)} className="p-1 hover:opacity-70 cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {sellerCategories.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <div className="flex items-center justify-between mb-2.5">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-700">
              Your Categories ({sellerCategories.length})
            </h3>
            <span className="text-[11px] font-semibold text-slate-400">
              {requireCatalogApproval ? 'Admin approve karne par live hongi' : 'Direct live & editable'}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {sellerCategories.map((cat) => (
              <div
                key={cat._id}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold ${
                  cat.approvalStatus === 'approved'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : cat.approvalStatus === 'rejected'
                      ? 'bg-rose-50 border-rose-200 text-rose-800'
                      : 'bg-amber-50 border-amber-200 text-amber-800'
                }`}
              >
                {cat.approvalStatus === 'approved' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                ) : cat.approvalStatus === 'rejected' ? (
                  <XCircle className="w-3.5 h-3.5 text-rose-600" />
                ) : (
                  <Clock className="w-3.5 h-3.5 text-amber-600" />
                )}
                <span>{cat.name}</span>
                <span className="text-[10px] uppercase opacity-75">
                  ({cat.approvalStatus === 'approved' ? 'Approved' : cat.approvalStatus === 'rejected' ? 'Rejected' : 'Pending Approval'})
                </span>
                {(!requireCatalogApproval || cat.approvalStatus === 'pending') && (
                  <button
                    type="button"
                    onClick={() => setEditingCategory({ _id: cat._id, name: cat.name, image: cat.image || '' })}
                    className="p-1 rounded-md hover:bg-black/10 cursor-pointer"
                    title="Edit Category"
                  >
                    <Edit3 className="w-3 h-3" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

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
                    const approvalStatus = item.approvalStatus || 'approved';
                    const isPendingApproval = approvalStatus === 'pending';
                    const isRejected = approvalStatus === 'rejected';
                    const isAvailable = item.isAvailable && item.stock > 0 && !isPendingApproval && !isRejected;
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
                              {isPendingApproval && (
                                <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold">
                                  <Clock className="w-3 h-3" /> Pending Admin Approval
                                </span>
                              )}
                              {isRejected && (
                                <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-md bg-rose-50 border border-rose-200 text-rose-800 text-[10px] font-bold">
                                  <XCircle className="w-3 h-3" /> Rejected{item.rejectionReason ? `: ${item.rejectionReason}` : ''}
                                </span>
                              )}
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
                          {isPendingApproval ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase bg-amber-50 text-amber-700 border border-amber-200">
                              <Clock className="w-3 h-3" />
                              <span>Pending Admin</span>
                            </span>
                          ) : isRejected ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase bg-rose-50 text-rose-700 border border-rose-200">
                              <XCircle className="w-3 h-3" />
                              <span>Rejected</span>
                            </span>
                          ) : (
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
                          )}
                        </td>
                        <td className="py-3.5 px-6 text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => openPriceEditor(item)}
                              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold cursor-pointer"
                            >
                              {requireCatalogApproval ? 'Edit Price' : 'Edit'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(item)}
                              title="Delete Product Item"
                              className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/70 cursor-pointer transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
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

                    {item.approvalStatus === 'pending' ? (
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase shrink-0 bg-amber-50 text-amber-700 border border-amber-200">
                        Pending
                      </span>
                    ) : item.approvalStatus === 'rejected' ? (
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase shrink-0 bg-rose-50 text-rose-700 border border-rose-200">
                        Rejected
                      </span>
                    ) : (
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
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                    <div className="flex items-center gap-1.5">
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
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        title="Delete Item"
                        className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/70 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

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

      {/* Edit Product / Price Modal */}
      {editingItem && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-4 my-auto">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-black text-slate-900 truncate">
                {requireCatalogApproval ? `Edit Price • ${editingItem.product?.name}` : `Edit Product & Stock • ${editingItem.product?.name}`}
              </h3>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="p-1.5 rounded-full bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSavePriceEdit} className="space-y-3 max-h-[75vh] overflow-y-auto pr-1">
              {!requireCatalogApproval && (
                <>
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">Product Name</label>
                    <input
                      type="text"
                      required
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">Brand</label>
                      <input
                        type="text"
                        value={editBrand}
                        onChange={(e) => setEditBrand(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">Unit</label>
                      <input
                        type="text"
                        value={editUnit}
                        onChange={(e) => setEditUnit(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                      />
                    </div>
                  </div>
                  {categories.length > 0 && (
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">Category</label>
                      <select
                        value={editCategoryId}
                        onChange={(e) => setEditCategoryId(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                      >
                        {categories.map((c) => (
                          <option key={c._id} value={c._id}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">Image URL or Upload</label>
                    <input
                      type="text"
                      value={editImage}
                      onChange={(e) => setEditImage(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900"
                    />
                    <label className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer">
                      <Upload className="w-3 h-3" />
                      <span>Upload Image</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleLocalImageSelect(e.target.files?.[0], setEditImage)}
                      />
                    </label>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">Description</label>
                    <textarea
                      rows="2"
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900"
                    />
                  </div>
                </>
              )}

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Price (₹)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={editPriceVal}
                    onChange={(e) => setEditPriceVal(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-black text-slate-900"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Offer (₹)</label>
                  <input
                    type="number"
                    min="1"
                    value={editDiscountVal}
                    onChange={(e) => setEditDiscountVal(e.target.value)}
                    placeholder="None"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Stock</label>
                  <input
                    type="number"
                    min="0"
                    value={editStockVal}
                    onChange={(e) => setEditStockVal(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-black text-slate-900"
                  />
                </div>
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
                  {submitting ? 'Saving...' : requireCatalogApproval ? 'Save Price' : 'Save Changes'}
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

      {/* Modal: Request New Category */}
      {showCategoryModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md border border-slate-200 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-black text-slate-900">
                  {requireCatalogApproval ? 'Request New Category' : 'Add New Category (Direct Live)'}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {requireCatalogApproval
                    ? 'Admin approval ke baad hi customers ko dikhegi'
                    : 'Bina approval ke turant live hogi (Admin record me save hoga)'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCategoryModal(false)}
                className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleRequestCategory} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1.5">Category Name *</label>
                <input
                  type="text"
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="e.g., Organic Spices"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1.5">Category Image URL (Optional)</label>
                <input
                  type="text"
                  value={catImage}
                  onChange={(e) => setCatImage(e.target.value)}
                  placeholder="https://... or upload below"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-amber-500"
                />
                <label className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Image</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleLocalImageSelect(e.target.files?.[0], setCatImage)}
                  />
                </label>
                {catImage && (
                  <img src={catImage} alt="Preview" className="mt-2 w-14 h-14 rounded-xl object-cover border border-slate-200" />
                )}
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCategoryModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-extrabold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={catSubmitting}
                  className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-black cursor-pointer disabled:opacity-60"
                >
                  {catSubmitting
                    ? 'Saving...'
                    : requireCatalogApproval
                      ? 'Submit for Approval'
                      : 'Add & Publish Now'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Category */}
      {editingCategory && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md border border-slate-200 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-black text-slate-900">Edit Category</h3>
                <p className="text-[11px] text-slate-500">Changes Admin activity record me save honge</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingCategory(null)}
                className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveCategoryEdit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1.5">Category Name *</label>
                <input
                  type="text"
                  required
                  value={editingCategory.name}
                  onChange={(e) => setEditingCategory({ ...editingCategory, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1.5">Category Image URL</label>
                <input
                  type="text"
                  value={editingCategory.image}
                  onChange={(e) => setEditingCategory({ ...editingCategory, image: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium"
                />
                <label className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Image</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      handleLocalImageSelect(e.target.files?.[0], (url) =>
                        setEditingCategory((prev) => ({ ...prev, image: url }))
                      )
                    }
                  />
                </label>
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingCategory(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-extrabold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editCatSubmitting}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer disabled:opacity-60"
                >
                  {editCatSubmitting ? 'Saving...' : 'Save Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Request Brand New Stock / Product */}
      {showNewProductModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl w-full max-w-lg border border-slate-200 shadow-2xl overflow-hidden my-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-black text-slate-900">
                  {requireCatalogApproval ? 'Add New Stock / Product' : 'Add & Publish Stock Directly'}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {requireCatalogApproval
                    ? 'Product aur stock Admin approve karne ke baad store me live hoga'
                    : 'Bina Admin approval ke turant store me live hoga'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNewProductModal(false)}
                className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleRequestNewProduct} className="p-6 space-y-3.5 max-h-[80vh] overflow-y-auto">
              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1">Product Name *</label>
                <input
                  type="text"
                  required
                  value={npName}
                  onChange={(e) => setNpName(e.target.value)}
                  placeholder="e.g., Fresh Alphonso Mango"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-semibold focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-extrabold text-slate-700">Category *</label>
                  <button
                    type="button"
                    onClick={() => setNpCategoryMode(npCategoryMode === 'existing' ? 'new' : 'existing')}
                    className="text-[11px] font-bold text-indigo-600 hover:underline cursor-pointer"
                  >
                    {npCategoryMode === 'existing' ? '+ Enter New Category Name' : 'Choose Existing Category'}
                  </button>
                </div>
                {npCategoryMode === 'existing' ? (
                  <select
                    value={npCategoryId}
                    onChange={(e) => setNpCategoryId(e.target.value)}
                    required
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-semibold bg-white"
                  >
                    {categories.length === 0 && <option value="">No approved category yet</option>}
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>{c.name}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    required
                    value={npNewCategory}
                    onChange={(e) => setNpNewCategory(e.target.value)}
                    placeholder="New category name (goes for Admin approval)"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
                  />
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1">Brand</label>
                  <input
                    type="text"
                    value={npBrand}
                    onChange={(e) => setNpBrand(e.target.value)}
                    placeholder="e.g., FarmFresh"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1">Pack / Unit *</label>
                  <input
                    type="text"
                    required
                    value={npUnit}
                    onChange={(e) => setNpUnit(e.target.value)}
                    placeholder="e.g., 500 g / 1 kg"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1">Price (₹) *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={npPrice}
                    onChange={(e) => setNpPrice(e.target.value)}
                    placeholder="99"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1">Offer Price</label>
                  <input
                    type="number"
                    min="1"
                    value={npDiscountPrice}
                    onChange={(e) => setNpDiscountPrice(e.target.value)}
                    placeholder="Optional"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1">Stock Qty *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={npStock}
                    onChange={(e) => setNpStock(e.target.value)}
                    placeholder="20"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1">Product Image URL or Upload</label>
                <input
                  type="text"
                  value={npImage}
                  onChange={(e) => setNpImage(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium"
                />
                <label className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Product Image</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleLocalImageSelect(e.target.files?.[0], setNpImage)}
                  />
                </label>
                {npImage && (
                  <img src={npImage} alt="Preview" className="mt-2 w-14 h-14 rounded-xl object-contain border border-slate-200 p-1" />
                )}
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1">Description (Optional)</label>
                <textarea
                  rows="2"
                  value={npDescription}
                  onChange={(e) => setNpDescription(e.target.value)}
                  placeholder="Product details..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewProductModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-extrabold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={npSubmitting}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black cursor-pointer disabled:opacity-60"
                >
                  {npSubmitting
                    ? 'Submitting...'
                    : requireCatalogApproval
                      ? 'Send for Admin Approval'
                      : 'Add & Publish Now'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Confirm Delete Inventory Item */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm border border-slate-200 shadow-2xl p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-black text-slate-900">Delete Product Item?</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Kya aap <span className="font-bold text-slate-800">{deleteTarget.product?.name}</span> ko apne store inventory se delete karna chahte hain?
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-extrabold cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDeleteItem}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black cursor-pointer disabled:opacity-60"
              >
                {deleting ? 'Deleting...' : 'Delete Item'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Inventory;
