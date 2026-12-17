import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import {
  Bike,
  ShieldCheck,
  Star,
  Phone,
  Mail,
  LogOut,
  Edit3,
  X,
  Save,
  Check,
  Clock,
  MapPin
} from 'lucide-react';
import { formatPhone } from '../../../utils/formatters';

export const ProfileView = ({ completedCount = 0 }) => {
  const { user, driver, updateProfile, logout } = useAuth();

  const riderName = user?.name || driver?.name || 'Delivery Partner';
  const riderEmail = user?.email || '';
  const riderPhone = user?.phone || driver?.phone || '';
  const vehicleType = driver?.vehicle_type || user?.vehicle_type || 'Two-Wheeler';
  const zoneAddress = user?.address || driver?.address || 'Not set';
  const ratingDisplay = driver?.rating != null ? Number(driver.rating).toFixed(1) : 'New';
  const totalTrips = Number(driver?.total_deliveries ?? completedCount ?? 0);
  const isApproved = Boolean(driver?.is_approved);

  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: riderName,
    phone: riderPhone,
    vehicle_type: vehicleType,
    address: zoneAddress
  });
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSaveSuccess(false);

    try {
      if (updateProfile) {
        await updateProfile({
          name: formData.name,
          phone: formData.phone,
          vehicle_type: formData.vehicle_type,
          address: formData.address
        });
      }
      setSaveSuccess(true);
      setTimeout(() => {
        setSaveSuccess(false);
        setIsEditing(false);
      }, 1000);
    } catch (err) {
      setError(err.message || 'Failed to update rider profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-3xl p-5 sm:p-6 shadow-xs relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-5 text-center sm:text-left">
          <div className="relative">
            <img
              src={
                user?.avatar_url ||
                'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80'
              }
              alt={riderName}
              className="w-24 h-24 rounded-2xl object-cover border-2 border-[var(--brand-primary)] shadow-sm"
            />
            <span
              className={`absolute -bottom-1 -right-1 text-white p-1 rounded-full border-2 border-white shadow ${
                isApproved ? 'bg-[var(--accent-teal)]' : 'bg-amber-600'
              }`}
            >
              {isApproved ? <ShieldCheck className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
            </span>
          </div>

          <div className="space-y-1.5 flex-1">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <h3 className="text-xl font-extrabold text-[var(--text-primary)]">{riderName}</h3>
                <span
                  className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                    isApproved
                      ? 'bg-[var(--accent-teal-soft)] text-[var(--accent-teal-text)] border-teal-200'
                      : 'bg-amber-50 text-amber-900 border-amber-300'
                  }`}
                >
                  <span>{isApproved ? 'Approved Partner' : 'Pending Approval'}</span>
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  setFormData({
                    name: riderName,
                    phone: riderPhone,
                    vehicle_type: vehicleType,
                    address: zoneAddress
                  });
                  setIsEditing(true);
                }}
                className="flex items-center justify-center space-x-1.5 px-3 py-1.5 rounded-xl bg-[var(--brand-soft)] hover:bg-orange-100 text-[var(--brand-primary)] border border-[var(--brand-border)] text-xs font-bold transition cursor-pointer mx-auto sm:mx-0"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Profile</span>
              </button>
            </div>

            <div className="space-y-1 text-xs text-[var(--text-secondary)] pt-1">
              {riderEmail && (
                <p className="flex items-center justify-center sm:justify-start space-x-1.5">
                  <Mail className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                  <span>{riderEmail}</span>
                </p>
              )}
              <p className="flex items-center justify-center sm:justify-start space-x-1.5 font-mono">
                <Phone className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                <span>{riderPhone ? formatPhone(riderPhone) : 'No phone number added'}</span>
              </p>
              <p className="flex items-center justify-center sm:justify-start space-x-1.5">
                <MapPin className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                <span>Zone: {zoneAddress}</span>
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 mt-6 pt-5 border-t border-[var(--border-subtle)] text-center">
          <div className="p-2.5 bg-[var(--bg-subtle)] rounded-xl border border-[var(--border-subtle)]">
            <div className="flex items-center justify-center space-x-1 text-amber-700 font-extrabold text-base">
              <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
              <span>{ratingDisplay}</span>
            </div>
            <div className="text-[10px] text-[var(--text-muted)] uppercase font-medium mt-0.5">Rating</div>
          </div>

          <div className="p-2.5 bg-[var(--bg-subtle)] rounded-xl border border-[var(--border-subtle)]">
            <div className="text-[var(--accent-teal-text)] font-extrabold text-base">
              {isApproved ? 'Verified' : 'Pending'}
            </div>
            <div className="text-[10px] text-[var(--text-muted)] uppercase font-medium mt-0.5">Account Status</div>
          </div>

          <div className="p-2.5 bg-[var(--bg-subtle)] rounded-xl border border-[var(--border-subtle)]">
            <div className="text-[var(--text-primary)] font-extrabold text-base">{totalTrips}</div>
            <div className="text-[10px] text-[var(--text-muted)] uppercase font-medium mt-0.5">Total Trips</div>
          </div>
        </div>
      </div>

      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
        <h4 className="font-bold text-sm text-[var(--text-primary)] flex items-center space-x-2">
          <Bike className="w-4 h-4 text-[var(--brand-primary)]" />
          <span>Registered Delivery Vehicle</span>
        </h4>
        <div className="p-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)] flex items-center justify-between text-xs">
          <div>
            <div className="font-bold text-[var(--text-primary)]">{vehicleType}</div>
            <div className="text-[var(--text-muted)] text-[11px] mt-0.5">Hub / Zone: {zoneAddress}</div>
          </div>
          <span
            className={`px-2.5 py-1 rounded-full border font-bold text-[11px] ${
              isApproved
                ? 'bg-[var(--accent-teal-soft)] text-[var(--accent-teal-text)] border-teal-200'
                : 'bg-amber-50 text-amber-900 border-amber-300'
            }`}
          >
            {isApproved ? 'ACTIVE' : 'PENDING'}
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={logout}
        className="w-full flex items-center justify-center space-x-2 py-3 px-4 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs transition cursor-pointer"
      >
        <LogOut className="w-4 h-4" />
        <span>Sign Out from Rider Portal</span>
      </button>

      {isEditing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C1917]/65 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-3xl max-w-md w-full overflow-hidden shadow-2xl flex flex-col">
            <div className="p-5 border-b border-[var(--border-subtle)] flex items-center justify-between bg-[var(--bg-subtle)]">
              <div>
                <h3 className="text-base font-extrabold text-[var(--text-primary)]">Edit Partner Profile</h3>
                <p className="text-xs text-[var(--text-secondary)]">Update your rider contact and vehicle info</p>
              </div>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-stone-200 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-4">
              {saveSuccess && (
                <div className="p-3 rounded-2xl bg-[var(--accent-teal-soft)] border border-teal-200 text-[var(--accent-teal-text)] text-xs font-bold flex items-center space-x-2">
                  <Check className="w-4 h-4" />
                  <span>Profile updated successfully!</span>
                </div>
              )}

              {error && (
                <div role="alert" className="p-3 rounded-2xl bg-rose-50 border border-rose-300 text-rose-800 text-xs font-bold">
                  {error}
                </div>
              )}

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] block mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2.5 bg-[var(--bg-subtle)] rounded-2xl border border-[var(--border-strong)] text-[var(--text-primary)] text-xs focus:bg-white focus:border-[var(--brand-primary)] outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] block mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  required
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-3 py-2.5 bg-[var(--bg-subtle)] rounded-2xl border border-[var(--border-strong)] text-[var(--text-primary)] text-xs focus:bg-white focus:border-[var(--brand-primary)] outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] block mb-1">
                  Registered Vehicle Model
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Honda Activa, Electric Bike"
                  value={formData.vehicle_type}
                  onChange={(e) => setFormData({ ...formData, vehicle_type: e.target.value })}
                  className="w-full px-3 py-2.5 bg-[var(--bg-subtle)] rounded-2xl border border-[var(--border-strong)] text-[var(--text-primary)] text-xs focus:bg-white focus:border-[var(--brand-primary)] outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] block mb-1">
                  Primary Delivery Hub / Zone
                </label>
                <textarea
                  rows={2}
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full px-3 py-2 bg-[var(--bg-subtle)] rounded-2xl border border-[var(--border-strong)] text-[var(--text-primary)] text-xs focus:bg-white focus:border-[var(--brand-primary)] outline-none"
                />
              </div>

              <div className="pt-2 flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="flex-1 py-2.5 rounded-2xl border border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] text-xs font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="brand-cta flex-1 py-2.5 rounded-2xl bg-[var(--brand-primary)] hover:bg-[var(--brand-hover)] text-white font-black text-xs transition shadow-sm flex items-center justify-center space-x-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{saving ? 'Saving...' : 'Save Changes'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
