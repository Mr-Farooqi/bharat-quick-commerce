import React, { useState, useEffect } from 'react';
import api from '../api';
import {
  Bell,
  Send,
  Trash2,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Clock,
  RefreshCw,
  Smartphone
} from 'lucide-react';

const TAG_OPTIONS = [
  'Offer & Deals',
  'Flash Sale',
  'Fresh Stock Alert',
  'Festival Special',
  'Service Update',
];

const QUICK_PRESETS = [
  {
    tag: 'Flash Sale',
    title: '⚡ Flash Sale: Up to 30% OFF on Groceries!',
    body: 'Limited time deal! Order fresh vegetables, milk & snacks now and get 10-minute doorstep delivery.',
  },
  {
    tag: 'Offer & Deals',
    title: '🚚 Zero Delivery Fee Today!',
    body: 'Enjoy FREE superfast delivery on your favorite nearby stores. Tap to shop now!',
  },
  {
    tag: 'Fresh Stock Alert',
    title: '🥬 Morning Fresh Harvest Just Arrived!',
    body: 'Farm-fresh fruits, vegetables & dairy are now live at your nearest BharatBasket store.',
  },
];

const Notifications = () => {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [tag, setTag] = useState('Offer & Deals');
  const [sending, setSending] = useState(false);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState(null);

  const fetchHistory = async () => {
    try {
      const res = await api.get('/admin/notifications');
      setHistory(Array.isArray(res.data?.notifications) ? res.data.notifications : []);
    } catch (err) {
      console.error('Failed to load notifications history:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!title.trim() || !body.trim() || sending) return;
    setSending(true);
    setFeedback(null);

    try {
      const res = await api.post('/admin/notifications', {
        title: title.trim(),
        body: body.trim(),
        tag,
      });
      if (res.data?.success) {
        setFeedback({
          type: 'success',
          text: res.data.message || 'Notification sent to all customers!',
        });
        setTitle('');
        setBody('');
        await fetchHistory();
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Could not send notification.',
      });
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/admin/notifications/${id}`);
      setHistory((prev) => prev.filter((n) => n._id !== id));
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  return (
    <div className="p-3.5 sm:p-6 lg:p-8 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left: Compose Broadcast */}
      <div className="lg:col-span-7 space-y-4">
        <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900">
                Broadcast Push Notification
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Send alerts &amp; offers to ALL BharatBasket customers (open &amp; background devices)
              </p>
            </div>
          </div>

          {/* Quick Templates */}
          <div className="space-y-1.5">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-500" />
              <span>Quick Presets</span>
            </span>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_PRESETS.map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setTag(preset.tag);
                    setTitle(preset.title);
                    setBody(preset.body);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200/80 text-[11px] font-bold text-amber-950 cursor-pointer transition-colors"
                >
                  {preset.tag}
                </button>
              ))}
            </div>
          </div>

          {feedback && (
            <div
              className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center gap-2 ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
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

          <form onSubmit={handleSend} className="space-y-3.5">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">Category Tag</label>
              <div className="flex flex-wrap gap-1.5">
                {TAG_OPTIONS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTag(t)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-extrabold border transition-all cursor-pointer ${
                      tag === t
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">
                Notification Title *
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Flash Deal! Fresh Alphonso Mangoes in 10 mins"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm font-bold text-slate-900 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">
                Notification Message *
              </label>
              <textarea
                rows={3}
                required
                maxLength={500}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Write the offer or announcement details customers will see on their phone..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs sm:text-sm font-medium text-slate-900 focus:outline-none focus:border-amber-500"
              />
            </div>

            <button
              type="submit"
              disabled={sending || !title.trim() || !body.trim()}
              className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 text-slate-950 font-black text-sm shadow-lg shadow-amber-400/25 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
            >
              <Send className="w-4 h-4 stroke-[2.5]" />
              <span>{sending ? 'Broadcasting...' : 'Send Notification to All Customers'}</span>
            </button>
          </form>

          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-start gap-2.5 text-[11px] text-slate-600">
            <Smartphone className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <strong>Delivery Coverage:</strong> Open apps aur browsers par notification turant (&lt;1s) pahunchta hai, aur closed Android APK phones background sync (`JobScheduler`) ke zariye system status-bar par alert receive karte hain.
            </div>
          </div>
        </div>
      </div>

      {/* Right: Sent History */}
      <div className="lg:col-span-5">
        <div className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-sm flex flex-col max-h-[76vh]">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-black text-slate-900">Sent Notifications</h3>
              <p className="text-[11px] text-slate-500">{history.length} recent broadcasts</p>
            </div>
            <button
              type="button"
              onClick={fetchHistory}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
              title="Refresh history"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto pt-3 space-y-2.5 pr-1">
            {loading ? (
              <div className="py-12 flex justify-center">
                <div className="w-7 h-7 border-3 border-amber-400 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : history.length === 0 ? (
              <div className="py-12 text-center text-slate-400">
                <Bell className="w-10 h-10 mx-auto mb-2 opacity-35" />
                <p className="text-xs font-bold text-slate-600">No notifications sent yet</p>
              </div>
            ) : (
              history.map((item) => (
                <div
                  key={item._id}
                  className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                      {item.tag || 'Offer'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDelete(item._id)}
                      className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                      title="Delete notification"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <h4 className="text-xs font-black text-slate-900">{item.title}</h4>
                  <p className="text-[11px] text-slate-600 leading-relaxed">{item.body}</p>
                  <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(item.createdAt).toLocaleString()}
                    </span>
                    <span>By {item.sentBy || 'Admin'}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Notifications;
