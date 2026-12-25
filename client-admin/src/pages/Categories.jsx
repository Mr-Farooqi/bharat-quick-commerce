import React, { useState, useEffect } from 'react';
import api from '../api';
import { Grid, Plus, Trash2, Image, Layers } from 'lucide-react';

const Categories = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  // Form state
  const [name, setName] = useState('');
  const [image, setImage] = useState('');
  const [icon, setIcon] = useState('ShoppingBag');
  const [submitting, setSubmitting] = useState(false);

  const fetchCategories = async () => {
    try {
      const res = await api.get('/admin/categories');
      setCategories(res.data.categories || []);
    } catch (err) {
      console.error('Failed to load categories:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/admin/categories', {
        name,
        image: image || 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=300&q=80',
        icon: icon || 'ShoppingBag',
        displayOrder: categories.length + 1,
      });
      setName('');
      setImage('');
      setShowModal(false);
      fetchCategories();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create category');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id, catName) => {
    if (!window.confirm(`Delete category "${catName}"?`)) return;
    try {
      await api.delete(`/admin/categories/${id}`);
      fetchCategories();
    } catch (err) {
      alert('Failed to delete category');
    }
  };

  return (
    <div className="p-3.5 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-4 sm:space-y-5">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">Master Grocery Categories</h2>
          <p className="text-xs text-slate-500 mt-0.5">Global categories displayed in the customer browsing catalog</p>
        </div>
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="w-full sm:w-auto justify-center px-4 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold rounded-xl text-xs flex items-center gap-2 shadow-xs transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Category</span>
        </button>
      </div>

      {/* Pending Seller Category Requests */}
      {(() => {
        const pendingCats = categories.filter((c) => c.approvalStatus === 'pending');
        if (pendingCats.length === 0) return null;
        const handleReviewCat = async (id, action) => {
          let rejectionReason = '';
          if (action === 'reject') {
            rejectionReason = window.prompt('Rejection reason (optional):', 'Category not eligible') ?? null;
            if (rejectionReason === null) return;
          }
          try {
            await api.put(`/admin/categories/${id}/review`, { action, rejectionReason });
            fetchCategories();
          } catch (err) {
            alert(err.response?.data?.message || 'Action failed');
          }
        };
        return (
          <div className="bg-amber-50/90 border border-amber-200 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-black text-amber-950">
                  Pending Seller Category Requests ({pendingCats.length})
                </h3>
                <p className="text-xs text-amber-800">
                  Approve karne ke baad hi ye categories Customer App me show hongi
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {pendingCats.map((cat) => (
                <div
                  key={cat._id}
                  className="bg-white rounded-xl border border-amber-200/80 p-3.5 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    {cat.image ? (
                      <img src={cat.image} alt={cat.name} className="w-11 h-11 rounded-xl object-cover border border-slate-100 shrink-0" />
                    ) : (
                      <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-700 font-black flex items-center justify-center text-sm shrink-0">
                        {cat.name?.charAt(0)?.toUpperCase() || 'C'}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-black text-slate-900 truncate">{cat.name}</p>
                      <p className="text-[11px] font-semibold text-slate-500 truncate">
                        Shop: {cat.submittedByShop?.name || 'Seller Shop'}
                      </p>
                      <p className="text-[10px] text-slate-400 truncate">
                        By: {cat.submittedByUser?.name || cat.submittedByUser?.phone || 'Seller'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleReviewCat(cat._id, 'approve')}
                      className="flex-1 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer transition-colors"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReviewCat(cat._id, 'reject')}
                      className="flex-1 py-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-extrabold cursor-pointer transition-colors"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {/* Categories Grid */}
      {loading ? (
        <div className="p-12 flex justify-center">
          <div className="w-8 h-8 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-5">
          {categories.map((cat) => (
            <div
              key={cat._id}
              className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between group"
            >
              <div className="p-4 flex flex-col items-center text-center">
                <div className="w-20 h-20 rounded-2xl bg-slate-50 p-2 mb-3 overflow-hidden flex items-center justify-center">
                  <img
                    src={cat.image}
                    alt={cat.name}
                    className="w-full h-full object-cover rounded-xl group-hover:scale-105 transition-transform"
                  />
                </div>
                <h4 className="font-extrabold text-xs text-slate-900 leading-tight">{cat.name}</h4>
                <p className="text-[10px] text-slate-400 font-semibold mt-1">/{cat.slug}</p>
              </div>

              <div className="p-2 bg-slate-50 border-t border-slate-100 flex justify-end">
                <button
                  onClick={() => handleDelete(cat._id, cat.name)}
                  className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-rose-50 transition-colors"
                  title="Delete category"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-base font-extrabold text-slate-900 mb-1">Create Master Category</h3>
            <p className="text-xs text-slate-500 mb-6">Add a brand new department to the platform catalog</p>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Category Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Organic Herbs & Seasoning"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-yellow-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Image URL</label>
                <input
                  type="url"
                  placeholder="https://images.unsplash.com/..."
                  value={image}
                  onChange={(e) => setImage(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-yellow-400"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-yellow-400 hover:bg-yellow-300 text-slate-950 text-xs font-extrabold rounded-xl transition-colors shadow-sm disabled:opacity-50"
                >
                  {submitting ? 'Creating...' : 'Save Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Categories;
