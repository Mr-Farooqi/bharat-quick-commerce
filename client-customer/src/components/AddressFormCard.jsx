import React, { useState } from 'react';
import { Crosshair, Phone, FileText, MapPin } from 'lucide-react';
import { useLocation } from '../context/LocationContext';

const QUICK_INSTRUCTION_CHIPS = [
  'Call on arrival',
  'Leave at door',
  'Deliver to security guard',
  "Don't ring doorbell",
];

const AddressFormCard = ({
  defaultPhone = '',
  defaultCity = '',
  defaultPincode = '',
  onSave,
  onCancel,
  saving = false,
  submitLabel = 'Save Delivery Address',
}) => {
  const { detectCurrentLocation, detectingGps } = useLocation();
  const [label, setLabel] = useState('Home');
  const [fullAddress, setFullAddress] = useState('');
  const [city, setCity] = useState(defaultCity);
  const [pincode, setPincode] = useState(defaultPincode);
  const [contactPhone, setContactPhone] = useState(defaultPhone);
  const [deliveryInstructions, setDeliveryInstructions] = useState('');
  const [isGps, setIsGps] = useState(false);
  const [coords, setCoords] = useState(null);
  const [formError, setFormError] = useState('');

  const handleFillFromGps = async () => {
    setFormError('');
    const detected = await detectCurrentLocation();
    if (detected) {
      setFullAddress(detected.fullAddress || detected.title || '');
      if (detected.city) setCity(detected.city);
      if (detected.pincode) setPincode(detected.pincode);
      if (Array.isArray(detected.coordinates) && detected.coordinates.length === 2) {
        setCoords(detected.coordinates);
      }
      setIsGps(true);
    } else {
      setFormError('GPS detect nahi ho paya. Please type address manually below.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    const cleanAddr = fullAddress.trim();
    const cleanPhone = contactPhone.replace(/\D/g, '').slice(-10);

    if (cleanAddr.length < 5) {
      setFormError('Please enter your complete house no, gali, area / landmark.');
      return;
    }
    if (cleanPhone.length < 10) {
      setFormError('Please enter a valid 10-digit delivery contact number.');
      return;
    }

    await onSave({
      label,
      fullAddress: cleanAddr,
      city: city.trim() || 'New Delhi',
      pincode: pincode.trim() || '110001',
      contactPhone: cleanPhone,
      deliveryInstructions: deliveryInstructions.trim(),
      isGps,
      coordinates: coords || undefined,
      isDefault: true,
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="p-3.5 sm:p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-2.5 text-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {['Home', 'Work', 'Other'].map((lbl) => (
            <button
              key={lbl}
              type="button"
              onClick={() => setLabel(lbl)}
              className={`px-3 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer transition-colors ${
                label === lbl
                  ? 'bg-[#06371B] text-[#D9F99D]'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleFillFromGps}
          disabled={detectingGps}
          className="px-2.5 py-1 rounded-lg bg-white hover:bg-emerald-100 border border-emerald-300 text-emerald-800 text-[10px] font-black inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
        >
          <Crosshair className={`w-3 h-3 ${detectingGps ? 'animate-spin' : ''}`} />
          <span>{detectingGps ? 'Detecting...' : 'Use GPS'}</span>
        </button>
      </div>

      {formError && (
        <p className="p-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-bold">
          {formError}
        </p>
      )}

      <div>
        <label className="text-[10px] font-black uppercase tracking-wider text-slate-600 block mb-1">
          Full Delivery Address *
        </label>
        <div className="relative">
          <MapPin className="w-3.5 h-3.5 text-emerald-700 absolute left-3 top-2.5" />
          <textarea
            rows={2}
            required
            value={fullAddress}
            onChange={(e) => {
              setIsGps(false);
              setFullAddress(e.target.value);
            }}
            placeholder="House / Flat No., Floor, Gali, Mohalla / Area, Landmark..."
            className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:border-emerald-600"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-[10px] font-black uppercase tracking-wider text-slate-600 block mb-1">
            City *
          </label>
          <input
            type="text"
            required
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="City"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:border-emerald-600"
          />
        </div>
        <div>
          <label className="text-[10px] font-black uppercase tracking-wider text-slate-600 block mb-1">
            Pincode *
          </label>
          <input
            type="tel"
            inputMode="numeric"
            maxLength={6}
            required
            value={pincode}
            onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="Pincode"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:border-emerald-600"
          />
        </div>
      </div>

      <div>
        <label className="text-[10px] font-black uppercase tracking-wider text-slate-600 block mb-1">
          Delivery Contact Number *
        </label>
        <div className="relative flex items-center bg-white rounded-xl border border-slate-200 focus-within:border-emerald-600">
          <Phone className="w-3.5 h-3.5 text-emerald-700 ml-3 shrink-0" />
          <span className="text-[11px] font-black text-slate-500 pl-2 pr-1.5 border-r border-slate-200">
            +91
          </span>
          <input
            type="tel"
            inputMode="numeric"
            maxLength={10}
            required
            value={contactPhone}
            onChange={(e) => setContactPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
            placeholder="10-digit receiver mobile number"
            className="w-full px-2.5 py-2 bg-transparent text-xs font-bold text-slate-900 focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="text-[10px] font-black uppercase tracking-wider text-slate-600 block mb-1">
          Delivery Instructions <span className="text-slate-400 font-semibold normal-case">(Optional)</span>
        </label>
        <div className="relative">
          <FileText className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            maxLength={250}
            value={deliveryInstructions}
            onChange={(e) => setDeliveryInstructions(e.target.value)}
            placeholder="e.g. Call before arrival, leave at main gate..."
            className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:border-emerald-600"
          />
        </div>
        <div className="flex flex-wrap gap-1.5 mt-1.5">
          {QUICK_INSTRUCTION_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => setDeliveryInstructions(chip)}
              className="px-2 py-0.5 rounded-lg bg-white hover:bg-emerald-100 border border-slate-200 text-[10px] font-bold text-slate-600 cursor-pointer"
            >
              + {chip}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2 pt-1">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={saving}
          className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#06371B] to-[#0E5E2F] hover:brightness-110 text-[#D9F99D] text-xs font-black cursor-pointer disabled:opacity-60 shadow-xs"
        >
          {saving ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
};

export default AddressFormCard;
