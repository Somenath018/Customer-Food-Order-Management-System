import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { FoodieLogo } from './FoodieLogo';
import {
  X,
  Mail,
  Lock,
  User,
  Phone,
  MapPin,
  Store,
  Bike,
  Shield,
  AlertCircle,
  LogOut,
  UtensilsCrossed,
  Clock
} from 'lucide-react';

export const AuthModal = ({
  isOpen,
  onClose,
  initialMode = 'login',
  targetRole = null,
  onSuccess
}) => {
  const { user, login, register, registerRestaurant, registerDriver, logout } = useAuth();
  const [isRegister, setIsRegister] = useState(initialMode === 'register');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Account & partner onboarding states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [selectedRole, setSelectedRole] = useState(targetRole || 'customer');

  // Restaurant partner onboarding fields
  const [restaurantName, setRestaurantName] = useState('');
  const [cuisine, setCuisine] = useState('');
  const [restaurantDesc, setRestaurantDesc] = useState('');

  // Delivery partner onboarding fields
  const [vehicleType, setVehicleType] = useState('Motorcycle / Scooter');

  useEffect(() => {
    setIsRegister(initialMode === 'register');
    setError('');
  }, [initialMode, isOpen]);

  useEffect(() => {
    if (targetRole && ['customer', 'restaurant', 'driver', 'admin'].includes(targetRole)) {
      setSelectedRole(targetRole);
    } else {
      setSelectedRole('customer');
    }
  }, [targetRole, isOpen]);

  if (!isOpen) return null;

  const roleLabels = {
    customer: 'Customer',
    restaurant: 'Restaurant Partner',
    driver: 'Delivery Partner',
    admin: 'Platform Admin'
  };

  const isRoleMismatch =
    user && targetRole && user.role !== targetRole && user.role !== 'admin';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (isRegister && password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setLoading(true);

    try {
      let resultUser = null;
      if (isRegister) {
        if (selectedRole === 'restaurant') {
          const res = await registerRestaurant({
            name: name.trim(),
            email: email.trim(),
            password,
            phone: phone.trim(),
            restaurantName: restaurantName.trim(),
            cuisine: cuisine.trim() || 'Multi-Cuisine',
            address: address.trim(),
            description: restaurantDesc.trim()
          });
          resultUser = res.user;
        } else if (selectedRole === 'driver') {
          const res = await registerDriver({
            name: name.trim(),
            email: email.trim(),
            password,
            phone: phone.trim(),
            vehicle_type: vehicleType.trim() || 'Motorcycle / Scooter',
            address: address.trim()
          });
          resultUser = res.user;
        } else {
          const res = await register({
            name: name.trim(),
            email: email.trim(),
            password,
            phone: phone.trim(),
            address: address.trim()
          });
          resultUser = res.user;
        }
      } else {
        const res = await login(email.trim(), password);
        resultUser = res.user;
      }

      if (onSuccess) {
        onSuccess(resultUser);
      }
      onClose();
    } catch (err) {
      setError(err.message || 'Authentication failed. Please verify your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleSwitchAccount = () => {
    logout();
    setError('');
    setEmail('');
    setPassword('');
  };

  const registrationOptions =
    targetRole === 'admin'
      ? [{ id: 'customer', label: 'Customer' }]
      : [
          { id: 'customer', label: 'Customer' },
          { id: 'restaurant', label: 'Restaurant' },
          { id: 'driver', label: 'Delivery Rider' }
        ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C1917]/65 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        className="bg-[var(--bg-surface)] rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-[var(--border-subtle)] flex flex-col max-h-[92vh]"
      >
        {/* Header */}
        <div className="p-5 border-b border-[var(--border-subtle)] flex items-center justify-between bg-[var(--brand-soft)]/70">
          <FoodieLogo size="sm" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close authentication modal"
            className="p-1.5 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1">
          {targetRole && (
            <div className="p-3 rounded-2xl bg-[var(--brand-soft)] border border-[var(--brand-border)] text-xs text-[var(--text-primary)] font-medium flex items-center space-x-2.5">
              <span className="p-1.5 rounded-xl bg-[var(--brand-primary)] text-white shrink-0">
                {targetRole === 'restaurant' && <Store className="w-4 h-4" />}
                {targetRole === 'driver' && <Bike className="w-4 h-4" />}
                {targetRole === 'admin' && <Shield className="w-4 h-4" />}
                {targetRole === 'customer' && <User className="w-4 h-4" />}
              </span>
              <div>
                <span className="font-extrabold text-[var(--brand-primary)] block">
                  {roleLabels[targetRole]} Portal
                </span>
                <span className="text-[11px] text-[var(--text-secondary)]">
                  {targetRole === 'admin'
                    ? 'Sign in with an existing platform administrator account.'
                    : 'Sign in or complete partner/customer onboarding below.'}
                </span>
              </div>
            </div>
          )}

          {isRoleMismatch ? (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 space-y-3">
              <div className="flex items-start space-x-2.5">
                <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div className="text-xs text-[var(--text-secondary)]">
                  <p className="font-bold text-amber-950">Different Account Active</p>
                  <p className="mt-1">
                    You are currently signed in as <strong>{user.name}</strong> ({roleLabels[user.role] || user.role}).
                    To open the <strong>{roleLabels[targetRole]}</strong> portal, please sign in with a {roleLabels[targetRole]} account.
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-2 pt-1">
                <button
                  type="button"
                  onClick={handleSwitchAccount}
                  className="px-4 py-2 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-hover)] text-white font-extrabold text-xs transition cursor-pointer flex items-center space-x-1.5 shadow-sm"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Switch Account</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3 py-2 rounded-xl bg-white border border-[var(--border-strong)] text-[var(--text-primary)] font-bold text-xs hover:bg-[var(--bg-subtle)] transition cursor-pointer"
                >
                  Stay as {user.name}
                </button>
              </div>
            </div>
          ) : (
            <>
              <div>
                <h2 id="auth-modal-title" className="text-xl font-black text-[var(--text-primary)]">
                  {isRegister
                    ? selectedRole === 'restaurant'
                      ? 'Onboard Your Restaurant'
                      : selectedRole === 'driver'
                      ? 'Apply as Delivery Partner'
                      : 'Create Customer Account'
                    : 'Sign in to Foodie'}
                </h2>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  {isRegister
                    ? selectedRole === 'customer'
                      ? 'Create your personal ordering account'
                      : 'New partner accounts receive an isolated dashboard and require admin approval before going live.'
                    : 'Access your orders, dashboard, and saved profile'}
                </p>
              </div>

              {error && (
                <div role="alert" className="p-3 rounded-2xl bg-rose-50 border border-rose-300 text-rose-800 text-xs font-semibold flex items-start space-x-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-700" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3 pt-1">
                {isRegister && (
                  <>
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] block mb-1">
                        Account Type
                      </span>
                      <div className={`grid gap-2 ${registrationOptions.length === 3 ? 'grid-cols-3' : 'grid-cols-1'}`}>
                        {registrationOptions.map((r) => (
                          <button
                            type="button"
                            key={r.id}
                            onClick={() => setSelectedRole(r.id)}
                            className={`py-2 px-2 rounded-xl text-xs font-bold transition cursor-pointer border ${
                              selectedRole === r.id
                                ? 'bg-[var(--brand-primary)] text-white border-[var(--brand-primary)] shadow-sm'
                                : 'bg-white border-[var(--border-strong)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                            }`}
                          >
                            {r.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {(selectedRole === 'restaurant' || selectedRole === 'driver') && (
                      <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-start space-x-2">
                        <Clock className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                        <span>
                          {selectedRole === 'restaurant'
                            ? 'Creates a dedicated kitchen profile linked only to your account. Admin approval is required before customers can order.'
                            : 'Creates a dedicated rider profile with 0 initial trips. Admin approval is required before going On Duty.'}
                        </span>
                      </div>
                    )}

                    <div className="relative">
                      <User className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-3" aria-hidden="true" />
                      <input
                        type="text"
                        placeholder={selectedRole === 'restaurant' ? 'Owner / Manager Full Name' : 'Full Name'}
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full pl-10 pr-3 py-2.5 bg-[var(--bg-subtle)] rounded-2xl border border-[var(--border-strong)] text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:bg-white focus:border-[var(--brand-primary)] outline-none"
                      />
                    </div>
                  </>
                )}

                <div className="relative">
                  <Mail className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-3" aria-hidden="true" />
                  <input
                    type="email"
                    placeholder="Email Address"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-3 py-2.5 bg-[var(--bg-subtle)] rounded-2xl border border-[var(--border-strong)] text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:bg-white focus:border-[var(--brand-primary)] outline-none"
                  />
                </div>

                <div className="relative">
                  <Lock className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-3" aria-hidden="true" />
                  <input
                    type="password"
                    placeholder={isRegister ? 'Password (min. 8 characters)' : 'Password'}
                    autoComplete={isRegister ? 'new-password' : 'current-password'}
                    minLength={isRegister ? 8 : undefined}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-3 py-2.5 bg-[var(--bg-subtle)] rounded-2xl border border-[var(--border-strong)] text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:bg-white focus:border-[var(--brand-primary)] outline-none"
                  />
                </div>

                {isRegister && (
                  <>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-3" aria-hidden="true" />
                      <input
                        type="tel"
                        placeholder="Phone Number (e.g. +91 98765 43210)"
                        required={selectedRole !== 'customer'}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full pl-10 pr-3 py-2.5 bg-[var(--bg-subtle)] rounded-2xl border border-[var(--border-strong)] text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:bg-white focus:border-[var(--brand-primary)] outline-none"
                      />
                    </div>

                    {selectedRole === 'restaurant' && (
                      <>
                        <div className="relative">
                          <Store className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-3" aria-hidden="true" />
                          <input
                            type="text"
                            placeholder="Restaurant Name (e.g. Saffron Bistro)"
                            required
                            value={restaurantName}
                            onChange={(e) => setRestaurantName(e.target.value)}
                            className="w-full pl-10 pr-3 py-2.5 bg-[var(--bg-subtle)] rounded-2xl border border-[var(--border-strong)] text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:bg-white focus:border-[var(--brand-primary)] outline-none"
                          />
                        </div>

                        <div className="relative">
                          <UtensilsCrossed className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-3" aria-hidden="true" />
                          <input
                            type="text"
                            placeholder="Cuisine Speciality (e.g. North Indian, Biryani)"
                            required
                            value={cuisine}
                            onChange={(e) => setCuisine(e.target.value)}
                            className="w-full pl-10 pr-3 py-2.5 bg-[var(--bg-subtle)] rounded-2xl border border-[var(--border-strong)] text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:bg-white focus:border-[var(--brand-primary)] outline-none"
                          />
                        </div>
                      </>
                    )}

                    {selectedRole === 'driver' && (
                      <div className="relative">
                        <Bike className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-3" aria-hidden="true" />
                        <input
                          type="text"
                          placeholder="Vehicle Type (e.g. Honda Activa, Electric Bike)"
                          required
                          value={vehicleType}
                          onChange={(e) => setVehicleType(e.target.value)}
                          className="w-full pl-10 pr-3 py-2.5 bg-[var(--bg-subtle)] rounded-2xl border border-[var(--border-strong)] text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:bg-white focus:border-[var(--brand-primary)] outline-none"
                        />
                      </div>
                    )}

                    <div className="relative">
                      <MapPin className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-3" aria-hidden="true" />
                      <input
                        type="text"
                        required={selectedRole === 'restaurant'}
                        placeholder={
                          selectedRole === 'restaurant'
                            ? 'Kitchen Street Address & Area'
                            : selectedRole === 'driver'
                            ? 'Preferred Delivery Hub / Zone'
                            : 'Delivery Address / Area'
                        }
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        className="w-full pl-10 pr-3 py-2.5 bg-[var(--bg-subtle)] rounded-2xl border border-[var(--border-strong)] text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:bg-white focus:border-[var(--brand-primary)] outline-none"
                      />
                    </div>

                    {selectedRole === 'restaurant' && (
                      <textarea
                        rows={2}
                        placeholder="Short kitchen description (optional)"
                        value={restaurantDesc}
                        onChange={(e) => setRestaurantDesc(e.target.value)}
                        className="w-full px-3 py-2 bg-[var(--bg-subtle)] rounded-2xl border border-[var(--border-strong)] text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:bg-white focus:border-[var(--brand-primary)] outline-none"
                      />
                    )}
                  </>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="brand-cta w-full py-3 rounded-2xl bg-[var(--brand-primary)] hover:bg-[var(--brand-hover)] disabled:opacity-60 text-white font-extrabold text-xs transition shadow-md cursor-pointer mt-3"
                >
                  {loading
                    ? 'Authenticating...'
                    : isRegister
                    ? selectedRole === 'restaurant'
                      ? 'Submit Restaurant Onboarding'
                      : selectedRole === 'driver'
                      ? 'Submit Driver Application'
                      : 'Create Customer Account'
                    : 'Sign In to Foodie'}
                </button>
              </form>

              {targetRole !== 'admin' && (
                <div className="text-center pt-2 text-xs text-[var(--text-secondary)]">
                  {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setIsRegister(!isRegister);
                      setError('');
                    }}
                    className="font-bold text-[var(--brand-primary)] hover:underline cursor-pointer"
                  >
                    {isRegister ? 'Sign In' : 'Sign Up / Partner Onboarding'}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default AuthModal;
