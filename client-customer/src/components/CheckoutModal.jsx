import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useLocation } from '../context/LocationContext';
import { useConfig } from '../context/ConfigContext';
import {
  MapPin,
  CreditCard,
  Banknote,
  ShieldCheck,
  Check,
  Plus,
  X,
  Clock,
  ArrowRight,
  Wallet,
  Truck,
  Trash2,
  Phone,
  FileText
} from 'lucide-react';
import AddressFormCard from './AddressFormCard';

const CheckoutModal = ({ isOpen, onClose, onOrderPlaced }) => {
  const { user, addAddress, deleteAddress, refreshUser } = useAuth();
  const { cartItems, itemsList, activeShop, totalAmount, clearCart } = useCart();
  const { location } = useLocation();
  const { config } = useConfig();

  const codEnabled = config?.codEnabled !== false;
  const onlineEnabled = config?.onlinePaymentEnabled !== false;

  const [selectedAddressIndex, setSelectedAddressIndex] = useState(0);
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [savingNewAddr, setSavingNewAddr] = useState(false);
  const [contactPhoneInput, setContactPhoneInput] = useState(user?.phone || '');
  const [deliveryInstructionsInput, setDeliveryInstructionsInput] = useState('');
  const [paymentMethod, setPaymentMethod] = useState(codEnabled ? 'COD' : 'ONLINE');
  const [useWallet, setUseWallet] = useState(true);
  const [useFreeDelivery, setUseFreeDelivery] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!codEnabled && onlineEnabled) setPaymentMethod('ONLINE');
    else if (codEnabled && !onlineEnabled) setPaymentMethod('COD');
  }, [codEnabled, onlineEnabled]);

  const savedList = Array.isArray(user?.addresses) ? user.addresses : [];
  const addresses = savedList.length > 0 ? savedList : [
    {
      label: location.isGps ? 'Current GPS' : 'Current Location',
      fullAddress: location.fullAddress || location.title,
      city: location.city || 'New Delhi',
      pincode: location.pincode || '110001',
      contactPhone: user?.phone || '',
      deliveryInstructions: '',
    }
  ];

  const safeIdx = Math.min(selectedAddressIndex, Math.max(0, addresses.length - 1));
  const selectedAddressObj = addresses[safeIdx];

  useEffect(() => {
    if (!isOpen) return;
    setContactPhoneInput(selectedAddressObj?.contactPhone || user?.phone || '');
    setDeliveryInstructionsInput(selectedAddressObj?.deliveryInstructions || '');
  }, [isOpen, safeIdx, selectedAddressObj?._id]);

  if (!isOpen) return null;

  const freeThreshold = Number(config?.freeDeliveryThreshold ?? 199);
  const configuredDeliveryFee = Number(config?.deliveryFee ?? 15);
  const baseDeliveryFee = totalAmount > freeThreshold ? 0 : configuredDeliveryFee;
  const freeDeliveryCredits = Number(user?.freeDeliveryCredits || 0);
  const canUseFreeDelivery = freeDeliveryCredits > 0 && baseDeliveryFee > 0;
  const effectiveDeliveryFee = canUseFreeDelivery && useFreeDelivery ? 0 : baseDeliveryFee;

  const walletBalance = Number(user?.walletBalance || 0);
  const maxRedeemPerOrder = Number(config?.maxWalletRedeemPerOrder ?? 100);
  const walletCap = maxRedeemPerOrder > 0 ? maxRedeemPerOrder : walletBalance;
  const maxApplicableWallet = Math.round(
    Math.min(walletBalance, walletCap, totalAmount + effectiveDeliveryFee)
  );
  const appliedWalletDiscount = useWallet && maxApplicableWallet > 0 ? maxApplicableWallet : 0;
  const finalPayable = Math.max(0, totalAmount + effectiveDeliveryFee - appliedWalletDiscount);

  const handleSaveNewAddress = async (addrPayload) => {
    setSavingNewAddr(true);
    setError('');
    try {
      const prevLen = savedList.length;
      const res = await addAddress({
        label: addrPayload.label || 'Home',
        fullAddress: addrPayload.fullAddress,
        city: addrPayload.city || location?.city || 'New Delhi',
        pincode: addrPayload.pincode || location?.pincode || '110001',
        contactPhone: addrPayload.contactPhone || user?.phone || '',
        deliveryInstructions: addrPayload.deliveryInstructions || '',
        isGps: Boolean(addrPayload.isGps),
        coordinates: addrPayload.coordinates || location?.coordinates || [77.209, 28.6139],
        isDefault: true,
      });
      setShowAddAddress(false);
      const nextCount = Array.isArray(res?.addresses) ? res.addresses.length : prevLen + 1;
      setSelectedAddressIndex(Math.max(0, nextCount - 1));
      setContactPhoneInput(addrPayload.contactPhone || user?.phone || '');
      setDeliveryInstructionsInput(addrPayload.deliveryInstructions || '');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save address.');
    } finally {
      setSavingNewAddr(false);
    }
  };

  const handleDeleteSavedAddress = async (e, addressId) => {
    e.stopPropagation();
    if (!addressId) return;
    try {
      await deleteAddress(addressId);
      setSelectedAddressIndex(0);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete address.');
    }
  };

  const handlePlaceOrder = async () => {
    const resolvedShopId = activeShop?._id || itemsList?.[0]?.shopId;
    if (!itemsList || itemsList.length === 0) {
      setError('Your cart is empty. Please add items before placing an order.');
      return;
    }
    if (!resolvedShopId) {
      setError('Store information is missing for your cart. Please clear cart and re-add items.');
      return;
    }
    const cleanContact = String(contactPhoneInput || '').replace(/\D/g, '').slice(-10);
    if (cleanContact.length < 10) {
      setError('Please enter a valid 10-digit delivery contact number.');
      return;
    }
    setError('');
    setSubmitting(true);

    try {
      const chosenAddr = addresses[safeIdx] || {
        label: 'Home',
        fullAddress: location.fullAddress || location.title,
        city: location.city || 'New Delhi',
        pincode: location.pincode,
      };
      const resolvedFullAddress =
        String(chosenAddr.fullAddress || location?.fullAddress || location?.title || '').trim() ||
        'Local Delivery Address';
      const resolvedPaymentMethod =
        (paymentMethod === 'ONLINE' && onlineEnabled) || !codEnabled ? 'ONLINE' : 'COD';

      const payload = {
        shopId: resolvedShopId,
        items: itemsList.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
        })),
        deliveryAddress: {
          label: chosenAddr.label || 'Home',
          fullAddress: resolvedFullAddress,
          city: chosenAddr.city || 'Delhi',
          pincode: chosenAddr.pincode || '110001',
          contactPhone: cleanContact,
          deliveryInstructions: String(deliveryInstructionsInput || '').trim(),
        },
        paymentMethod: resolvedPaymentMethod,
        useWallet: Boolean(useWallet && maxApplicableWallet > 0),
        useFreeDelivery: Boolean(useFreeDelivery && canUseFreeDelivery),
      };

      const res = await api.post('/customer/orders', payload);

      if (res.data.success) {
        try {
          confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 },
          });
        } catch (e) {}

        clearCart();
        if (refreshUser) refreshUser();
        onClose();
        onOrderPlaced(res.data.order);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to place order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-2xl sm:rounded-3xl max-w-lg w-full max-h-[92dvh] flex flex-col p-4 sm:p-6 shadow-2xl border border-slate-200 overflow-hidden relative my-auto">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 sm:right-5 sm:top-5 p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-800 transition-colors cursor-pointer z-10"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="shrink-0 pr-8">
          <h3 className="text-lg font-black text-slate-900 tracking-tight">Checkout & Instant Delivery</h3>
          <p className="text-xs text-slate-500 mt-0.5">Delivered to your door in 10-15 minutes</p>

          {error && (
            <div className="mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
              {error}
            </div>
          )}
        </div>

        <div className="mt-4 space-y-5 text-xs flex-1 overflow-y-auto pr-0.5">
          {/* Section 1: Delivery Address */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-slate-900 uppercase text-[10px] tracking-wider">
                Select Delivery Address
              </span>
              <button
                onClick={() => setShowAddAddress(!showAddAddress)}
                className="text-emerald-700 font-bold hover:underline flex items-center gap-1"
              >
                <Plus className="w-3 h-3" />
                <span>{showAddAddress ? 'Cancel' : 'Add New'}</span>
              </button>
            </div>

            {showAddAddress ? (
              <div className="mb-3">
                <AddressFormCard
                  defaultPhone={user?.phone || ''}
                  defaultCity={location?.city || ''}
                  defaultPincode={location?.pincode || ''}
                  saving={savingNewAddr}
                  submitLabel="Save & Select Address"
                  onSave={handleSaveNewAddress}
                  onCancel={() => setShowAddAddress(false)}
                />
              </div>
            ) : null}

            <div className="space-y-2 max-h-44 overflow-y-auto pr-0.5">
              {addresses.map((addr, idx) => {
                const isSelected = safeIdx === idx;
                return (
                  <div
                    key={addr._id || idx}
                    onClick={() => setSelectedAddressIndex(idx)}
                    className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-start justify-between gap-2.5 ${
                      isSelected
                        ? 'bg-emerald-50/70 border-emerald-600 shadow-xs ring-1 ring-emerald-600/25'
                        : 'bg-white border-slate-200/80 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div className={`w-4 h-4 rounded-full border mt-0.5 flex items-center justify-center flex-shrink-0 ${
                        isSelected ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-300'
                      }`}>
                        {isSelected && <Check className="w-2.5 h-2.5" />}
                      </div>
                      <div className="min-w-0">
                        <div className="font-extrabold text-slate-900 text-xs flex items-center gap-1.5 flex-wrap">
                          <span>{addr.label || 'Saved Location'}</span>
                          {addr.isDefault && (
                            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-slate-200 text-slate-700">DEFAULT</span>
                          )}
                          {addr.isGps && (
                            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-blue-50 text-blue-700">GPS</span>
                          )}
                        </div>
                        <p className="text-slate-600 text-[11px] mt-0.5 leading-snug">
                          {addr.fullAddress}
                        </p>
                        {addr.contactPhone && (
                          <p className="text-[10px] font-bold text-emerald-700 mt-0.5">
                            📞 +91 {addr.contactPhone}
                          </p>
                        )}
                      </div>
                    </div>
                    {addr._id && (
                      <button
                        type="button"
                        onClick={(e) => handleDeleteSavedAddress(e, addr._id)}
                        title="Delete saved address"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 1B: Delivery Contact Number & Optional Instructions */}
          <div className="grid grid-cols-1 gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
            <div>
              <label className="font-bold text-slate-900 uppercase text-[10px] tracking-wider block mb-1.5">
                Delivery Contact Number *
              </label>
              <div className="flex items-center bg-white rounded-xl border border-slate-200 focus-within:border-emerald-600">
                <Phone className="w-3.5 h-3.5 text-emerald-700 ml-3 shrink-0" />
                <span className="text-[11px] font-black text-slate-500 pl-2 pr-1.5 border-r border-slate-200">
                  +91
                </span>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  required
                  value={contactPhoneInput}
                  onChange={(e) => setContactPhoneInput(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="10-digit mobile number for rider"
                  className="w-full px-2.5 py-2 bg-transparent text-xs font-bold text-slate-900 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="font-bold text-slate-900 uppercase text-[10px] tracking-wider block mb-1.5">
                Delivery Instructions <span className="text-slate-400 font-semibold normal-case">(Optional)</span>
              </label>
              <div className="relative">
                <FileText className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  maxLength={250}
                  value={deliveryInstructionsInput}
                  onChange={(e) => setDeliveryInstructionsInput(e.target.value)}
                  placeholder="e.g. Call when near gate, leave at door..."
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:border-emerald-600"
                />
              </div>
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {['Call on arrival', 'Leave at door', 'Deliver to guard', "Don't ring bell"].map((tip) => (
                  <button
                    key={tip}
                    type="button"
                    onClick={() => setDeliveryInstructionsInput(tip)}
                    className="px-2 py-0.5 rounded-lg bg-white hover:bg-emerald-50 border border-slate-200 text-[10px] font-bold text-slate-600 cursor-pointer"
                  >
                    + {tip}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Section 2: Payment Method */}
          <div>
            <span className="font-bold text-slate-900 uppercase text-[10px] tracking-wider block mb-2">
              Payment Method
            </span>
            <div className="grid grid-cols-2 gap-3">
              {codEnabled && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod('COD')}
                  className={`p-3.5 rounded-2xl border text-left transition-all flex flex-col justify-between ${
                    paymentMethod === 'COD'
                      ? 'border-emerald-600 bg-emerald-50/60 shadow-xs ring-1 ring-emerald-600/30'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <Banknote className="w-5 h-5 text-emerald-700 mb-2" />
                  <div>
                    <h5 className="font-extrabold text-slate-900 text-xs">Cash on Delivery</h5>
                    <p className="text-[10px] text-slate-500 mt-0.5">Pay at doorstep via cash or UPI</p>
                  </div>
                </button>
              )}

              {onlineEnabled && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod('ONLINE')}
                  className={`p-3.5 rounded-2xl border text-left transition-all flex flex-col justify-between ${
                    paymentMethod === 'ONLINE'
                      ? 'border-emerald-600 bg-emerald-50/60 shadow-xs ring-1 ring-emerald-600/30'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <CreditCard className="w-5 h-5 text-blue-600 mb-2" />
                  <div>
                    <h5 className="font-extrabold text-slate-900 text-xs">UPI / Online Pay</h5>
                    <p className="text-[10px] text-slate-500 mt-0.5">Instant simulated payment</p>
                  </div>
                </button>
              )}
            </div>
          </div>

          {/* Referral / Wallet Benefits Toggle */}
          {(walletBalance > 0 || canUseFreeDelivery) && (
            <div className="space-y-2">
              {walletBalance > 0 && (
                <label className="p-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 flex items-center justify-between gap-2 cursor-pointer">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <Wallet className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-extrabold text-emerald-950 text-xs">
                        Use Wallet Balance (₹{walletBalance})
                      </div>
                      <div className="text-[10px] font-bold text-emerald-700">
                        Save ₹{maxApplicableWallet} on this order
                      </div>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={useWallet}
                    onChange={(e) => setUseWallet(e.target.checked)}
                    className="w-4 h-4 accent-emerald-600"
                  />
                </label>
              )}

              {canUseFreeDelivery && (
                <label className="p-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 flex items-center justify-between gap-2 cursor-pointer">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <Truck className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-extrabold text-emerald-950 text-xs">
                        Apply Free Delivery Pass ({freeDeliveryCredits} left)
                      </div>
                      <div className="text-[10px] font-bold text-emerald-700">
                        Save ₹{baseDeliveryFee} delivery charge
                      </div>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={useFreeDelivery}
                    onChange={(e) => setUseFreeDelivery(e.target.checked)}
                    className="w-4 h-4 accent-emerald-600"
                  />
                </label>
              )}
            </div>
          )}

          {/* Section 3: Summary */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
            <div className="flex items-center justify-between text-slate-600">
              <span>Items Total ({itemsList.length})</span>
              <span className="font-bold text-slate-800">₹{totalAmount}</span>
            </div>
            <div className="flex items-center justify-between text-slate-600">
              <span>Delivery Fee</span>
              <span className="font-bold text-emerald-700">
                {effectiveDeliveryFee === 0 ? 'FREE' : `₹${effectiveDeliveryFee}`}
              </span>
            </div>
            {appliedWalletDiscount > 0 && (
              <div className="flex items-center justify-between text-emerald-700 font-bold">
                <span>Wallet Reward Applied</span>
                <span>-₹{appliedWalletDiscount}</span>
              </div>
            )}
            <div className="flex items-center justify-between text-slate-900 font-black pt-1 border-t border-slate-200/80">
              <span>Payable Total</span>
              <span>₹{finalPayable}</span>
            </div>
            <div className="flex items-center justify-between text-slate-600">
              <span>Estimated Delivery</span>
              <span className="font-bold text-emerald-700">10-15 Minutes</span>
            </div>
          </div>
        </div>

        {/* Place Order CTA */}
        <div className="shrink-0 mt-4 pt-3.5 border-t border-[#06371B]/10 bg-white">
          <button
            type="button"
            onClick={handlePlaceOrder}
            disabled={submitting}
            className="w-full py-3.5 bg-gradient-to-r from-[#06371B] via-[#0B4D26] to-[#0E5E2F] hover:brightness-110 text-[#D9F99D] font-black text-sm rounded-2xl shadow-[0_8px_24px_rgba(6,55,27,0.28)] flex items-center justify-center gap-2 transition-all transform active:scale-[0.98] disabled:opacity-50 cursor-pointer touch-manipulation"
          >
            {submitting ? (
              <span className="inline-block w-5 h-5 border-2 border-[#D9F99D] border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <span>Place Order • ₹{finalPayable}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CheckoutModal;
