import React, { useState, useEffect } from 'react';
import { api } from '../../api/client';
import {
  ShieldCheck,
  Bike,
  Plus,
  Trash2,
  RefreshCw,
  ArrowLeft,
  X,
  Store,
  CheckCircle2,
  Clock
} from 'lucide-react';

export const AdminDashboard = ({ onBackToCustomer }) => {
  const [stats, setStats] = useState(null);
  const [restaurants, setRestaurants] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeAdminTab, setActiveAdminTab] = useState('overview'); // 'overview' | 'restaurants' | 'drivers' | 'customers'

  const [isAddDriverOpen, setIsAddDriverOpen] = useState(false);
  const [driverFormData, setDriverFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    vehicle_type: 'Motorcycle'
  });
  const [addingDriver, setAddingDriver] = useState(false);
  const [driverModalError, setDriverModalError] = useState('');

  const fetchAdminData = async () => {
    try {
      setLoading(true);
      setError('');
      const [statsRes, restRes, custRes, driversRes] = await Promise.all([
        api.getAdminStats(),
        api.getAdminRestaurants(),
        api.getAdminCustomers(),
        api.getAdminDrivers()
      ]);

      if (statsRes?.stats) setStats(statsRes.stats);
      if (restRes?.restaurants) setRestaurants(restRes.restaurants);
      if (custRes?.customers) setCustomers(custRes.customers);
      if (driversRes?.drivers) setDrivers(driversRes.drivers);
    } catch (err) {
      setError(err.message || 'Error loading platform administration data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleToggleRestaurantApproval = async (restaurantId, currentApproved) => {
    try {
      const res = await api.toggleRestaurantApproval(restaurantId, !currentApproved);
      if (res?.restaurant) {
        setRestaurants((prev) =>
          prev.map((r) =>
            r.id === restaurantId
              ? { ...r, is_approved: res.restaurant.is_approved, is_open: res.restaurant.is_open }
              : r
          )
        );
      }
    } catch (err) {
      alert(`Restaurant approval update failed: ${err.message}`);
    }
  };

  const handleToggleDriverApproval = async (driverId, currentApproved) => {
    try {
      const res = await api.toggleDriverApproval(driverId, !currentApproved);
      if (res?.driver) {
        setDrivers((prev) =>
          prev.map((d) =>
            d.id === driverId
              ? { ...d, is_approved: res.driver.is_approved, is_online: res.driver.is_online }
              : d
          )
        );
      }
    } catch (err) {
      alert(`Driver approval update failed: ${err.message}`);
    }
  };

  const handleToggleRestriction = async (customerId) => {
    try {
      const res = await api.toggleCustomerRestriction(customerId);
      if (res?.customer) {
        setCustomers((prev) =>
          prev.map((c) => (c.id === customerId ? { ...c, is_restricted: res.customer.is_restricted } : c))
        );
      }
    } catch (err) {
      alert(`Customer status update failed: ${err.message}`);
    }
  };

  const handleCreateDriver = async (e) => {
    e.preventDefault();
    setDriverModalError('');
    setAddingDriver(true);

    try {
      const res = await api.addDriverAdmin(driverFormData);
      if (res?.driver) {
        setDrivers((prev) => [...prev, res.driver]);
        setIsAddDriverOpen(false);
        setDriverFormData({
          name: '',
          email: '',
          password: '',
          phone: '',
          vehicle_type: 'Motorcycle'
        });
      }
    } catch (err) {
      setDriverModalError(err.message || 'Failed to register delivery partner');
    } finally {
      setAddingDriver(false);
    }
  };

  const handleDeleteDriver = async (driverId, driverName) => {
    if (!window.confirm(`Are you sure you want to remove delivery partner "${driverName}"?`)) {
      return;
    }

    try {
      await api.deleteDriverAdmin(driverId);
      setDrivers((prev) => prev.filter((d) => d.id !== driverId));
    } catch (err) {
      alert(`Failed to remove delivery partner: ${err.message}`);
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-16 flex flex-col items-center justify-center space-y-3">
        <div className="w-10 h-10 border-4 border-[var(--accent-teal)] border-t-transparent rounded-full animate-spin"></div>
        <span className="text-xs font-black text-[var(--text-primary)]">Loading Platform Administration Console...</span>
      </div>
    );
  }

  const pendingRestaurantsCount = restaurants.filter((r) => !r.is_approved).length;
  const pendingDriversCount = drivers.filter((d) => !d.is_approved).length;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Admin Header */}
      <div className="bg-[var(--bg-surface)] rounded-3xl p-6 border border-[var(--border-subtle)] shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[var(--accent-teal-soft)] text-[var(--accent-teal)] border border-teal-200 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-black text-[var(--text-primary)]">Foodie Platform Administration</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Partner approvals, delivery fleet governance, and customer account moderation
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {onBackToCustomer && (
            <button
              type="button"
              onClick={onBackToCustomer}
              className="flex items-center space-x-1.5 px-3.5 py-2 rounded-2xl bg-[var(--accent-teal-soft)] hover:bg-teal-100 text-[var(--accent-teal-text)] font-bold text-xs transition cursor-pointer border border-teal-200"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Customer View</span>
            </button>
          )}
          <button
            type="button"
            onClick={fetchAdminData}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-2xl bg-[var(--bg-subtle)] hover:bg-stone-200 text-[var(--text-primary)] font-bold text-xs transition cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Sync</span>
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="p-4 rounded-2xl bg-rose-50 border border-rose-300 text-rose-800 text-xs font-semibold">
          {error}
        </div>
      )}

      {/* KPI Stats */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="p-4 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-xs space-y-1">
            <span className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">Gross Sales (GMV)</span>
            <div className="text-2xl font-black text-[var(--text-primary)]">₹{stats.grossMerchandiseValue}</div>
            <span className="text-[10px] text-[var(--accent-teal)] font-bold">Total Platform Orders</span>
          </div>

          <div className="p-4 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-xs space-y-1">
            <span className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">Platform Commission</span>
            <div className="text-2xl font-black text-[var(--brand-primary)]">₹{stats.platformRevenue}</div>
            <span className="text-[10px] text-[var(--text-secondary)] font-bold">15% Take Rate</span>
          </div>

          <div className="p-4 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-xs space-y-1">
            <span className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">Pending Approvals</span>
            <div className="text-2xl font-black text-amber-800">
              {pendingRestaurantsCount + pendingDriversCount}
            </div>
            <span className="text-[10px] text-[var(--text-secondary)] font-bold">
              {pendingRestaurantsCount} kitchens • {pendingDriversCount} riders
            </span>
          </div>

          <div className="p-4 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-xs space-y-1">
            <span className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">Ecosystem Active</span>
            <div className="text-2xl font-black text-[var(--text-primary)]">
              {restaurants.length} Kitchens • {drivers.length} Drivers
            </div>
            <span className="text-[10px] text-[var(--text-secondary)] font-bold">{customers.length} customers registered</span>
          </div>
        </div>
      )}

      {/* Admin Tabs */}
      <div className="flex items-center flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-3 text-xs font-black uppercase tracking-wider">
        {[
          { id: 'overview', label: 'Platform Status' },
          { id: 'restaurants', label: `Partner Kitchens (${restaurants.length})${pendingRestaurantsCount ? ` • ${pendingRestaurantsCount} Pending` : ''}` },
          { id: 'drivers', label: `Delivery Fleet (${drivers.length})${pendingDriversCount ? ` • ${pendingDriversCount} Pending` : ''}` },
          { id: 'customers', label: `Customer Accounts (${customers.length})` }
        ].map((tab) => (
          <button
            type="button"
            key={tab.id}
            onClick={() => setActiveAdminTab(tab.id)}
            className={`px-4 py-2 rounded-2xl transition cursor-pointer ${
              activeAdminTab === tab.id
                ? 'bg-[var(--bg-dark)] text-white shadow-sm'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] border border-[var(--border-subtle)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Overview */}
      {activeAdminTab === 'overview' && stats?.ordersByStatus && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {Object.entries(stats.ordersByStatus).map(([status, count]) => (
              <div key={status} className="p-4 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-center space-y-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-[var(--text-muted)] block truncate">
                  {status.replace(/_/g, ' ')}
                </span>
                <div className="text-2xl font-black text-[var(--text-primary)]">{count}</div>
              </div>
            ))}
          </div>

          <div className="p-5 rounded-3xl bg-[var(--accent-teal-soft)] border border-teal-200 text-xs text-[var(--text-primary)] space-y-2">
            <span className="font-extrabold uppercase tracking-wider text-[var(--accent-teal-text)] block">
              Administrative Governance Scope
            </span>
            <p className="text-[var(--text-secondary)] leading-relaxed">
              Administrators approve or suspend newly onboarded restaurants and delivery riders, manage delivery fleet accounts,
              and moderate customer accounts. Restaurant menus and kitchen operations remain isolated to each partner’s own account.
            </p>
          </div>
        </div>
      )}

      {/* TAB 2: Partner Restaurants Governance */}
      {activeAdminTab === 'restaurants' && (
        <div className="bg-[var(--bg-surface)] rounded-3xl border border-[var(--border-subtle)] overflow-hidden shadow-xs space-y-4 p-5">
          <div>
            <h3 className="text-base font-black text-[var(--text-primary)] flex items-center space-x-2">
              <Store className="w-4 h-4 text-[var(--brand-primary)]" />
              <span>Partner Kitchens &amp; Approval Queue</span>
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Approve new restaurant signups before they appear in customer search or accept orders.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--bg-subtle)] text-[var(--text-muted)] font-bold uppercase tracking-wider">
                <tr>
                  <th className="p-3">Restaurant</th>
                  <th className="p-3">Owner</th>
                  <th className="p-3">Cuisine</th>
                  <th className="p-3">Menu / Orders</th>
                  <th className="p-3">Approval</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] font-medium text-[var(--text-secondary)]">
                {restaurants.map((r) => (
                  <tr key={r.id} className="hover:bg-[var(--bg-canvas)]">
                    <td className="p-3">
                      <div className="font-bold text-[var(--text-primary)]">{r.name}</div>
                      <div className="text-[11px] text-[var(--text-muted)] truncate max-w-[200px]">{r.address}</div>
                    </td>
                    <td className="p-3">
                      <div className="font-semibold text-[var(--text-primary)]">{r.owner_name}</div>
                      <div className="text-[11px] font-mono text-[var(--text-muted)]">{r.owner_email}</div>
                    </td>
                    <td className="p-3">{r.cuisine}</td>
                    <td className="p-3 font-mono">{r.menu_count} dishes • {r.order_count} orders</td>
                    <td className="p-3">
                      <span
                        className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                          r.is_approved
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {r.is_approved ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                        <span>{r.is_approved ? 'APPROVED' : 'PENDING'}</span>
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggleRestaurantApproval(r.id, r.is_approved)}
                        className={`px-3 py-1.5 rounded-xl font-bold text-xs transition cursor-pointer ${
                          r.is_approved
                            ? 'bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300'
                            : 'bg-[var(--accent-teal)] hover:bg-teal-800 text-white'
                        }`}
                      >
                        {r.is_approved ? 'Suspend' : 'Approve Kitchen'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Delivery Fleet Governance */}
      {activeAdminTab === 'drivers' && (
        <div className="bg-[var(--bg-surface)] rounded-3xl border border-[var(--border-subtle)] overflow-hidden shadow-xs space-y-4 p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-black text-[var(--text-primary)]">Delivery Fleet Partners</h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Approve new delivery applicants or register and manage fleet members.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsAddDriverOpen(true)}
              className="flex items-center space-x-1.5 px-4 py-2.5 rounded-2xl bg-[var(--brand-primary)] hover:bg-[var(--brand-hover)] text-white font-extrabold text-xs transition shadow-sm cursor-pointer self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Add Delivery Partner</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--bg-subtle)] text-[var(--text-muted)] font-bold uppercase tracking-wider">
                <tr>
                  <th className="p-3">Rider Name</th>
                  <th className="p-3">Vehicle</th>
                  <th className="p-3">Phone</th>
                  <th className="p-3">Approval</th>
                  <th className="p-3">Duty Status</th>
                  <th className="p-3">Deliveries</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] font-medium text-[var(--text-secondary)]">
                {drivers.map((d) => (
                  <tr key={d.id} className="hover:bg-[var(--bg-canvas)]">
                    <td className="p-3 font-bold text-[var(--text-primary)]">{d.name}</td>
                    <td className="p-3">{d.vehicle_type || 'Two-Wheeler'}</td>
                    <td className="p-3 font-mono">{d.phone || '—'}</td>
                    <td className="p-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                          d.is_approved
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {d.is_approved ? 'APPROVED' : 'PENDING'}
                      </span>
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                          d.is_online
                            ? 'bg-teal-100 text-teal-900'
                            : 'bg-stone-100 text-stone-600'
                        }`}
                      >
                        {d.is_online ? 'ON DUTY' : 'OFF DUTY'}
                      </span>
                    </td>
                    <td className="p-3 font-black text-[var(--text-primary)]">{d.total_deliveries || 0}</td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          type="button"
                          onClick={() => handleToggleDriverApproval(d.id, d.is_approved)}
                          className={`px-3 py-1.5 rounded-xl font-bold text-xs transition cursor-pointer ${
                            d.is_approved
                              ? 'bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300'
                              : 'bg-[var(--accent-teal)] hover:bg-teal-800 text-white'
                          }`}
                        >
                          {d.is_approved ? 'Suspend' : 'Approve'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteDriver(d.id, d.name)}
                          className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs transition cursor-pointer inline-flex items-center space-x-1 border border-rose-200"
                          title="Delete delivery partner"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: Customer Governance */}
      {activeAdminTab === 'customers' && (
        <div className="bg-[var(--bg-surface)] rounded-3xl border border-[var(--border-subtle)] overflow-hidden shadow-xs p-5 space-y-4">
          <div>
            <h3 className="text-base font-black text-[var(--text-primary)]">Customer Accounts</h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Audit customer profiles and restrict accounts engaging in fraudulent or abusive ordering behavior.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--bg-subtle)] text-[var(--text-muted)] font-bold uppercase tracking-wider">
                <tr>
                  <th className="p-3">Customer</th>
                  <th className="p-3">Email</th>
                  <th className="p-3">Phone</th>
                  <th className="p-3">Primary Address</th>
                  <th className="p-3">Account Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] font-medium text-[var(--text-secondary)]">
                {customers.map((c) => (
                  <tr key={c.id} className="hover:bg-[var(--bg-canvas)]">
                    <td className="p-3 font-bold text-[var(--text-primary)]">{c.name}</td>
                    <td className="p-3 font-mono">{c.email}</td>
                    <td className="p-3 font-mono">{c.phone || '—'}</td>
                    <td className="p-3 max-w-[200px] truncate">{c.address || '—'}</td>
                    <td className="p-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                          c.is_restricted
                            ? 'bg-rose-100 text-rose-800 font-bold'
                            : 'bg-emerald-100 text-emerald-800 font-bold'
                        }`}
                      >
                        {c.is_restricted ? 'RESTRICTED' : 'ACTIVE'}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggleRestriction(c.id)}
                        className={`px-3 py-1.5 rounded-xl font-bold text-xs transition cursor-pointer ${
                          c.is_restricted
                            ? 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-300'
                            : 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
                        }`}
                      >
                        {c.is_restricted ? 'Unrestrict' : 'Restrict Account'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Add Delivery Partner */}
      {isAddDriverOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C1917]/65 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[var(--bg-surface)] rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-[var(--border-subtle)]">
            <div className="p-5 border-b border-[var(--border-subtle)] flex items-center justify-between bg-[var(--bg-subtle)]">
              <div className="flex items-center space-x-2">
                <Bike className="w-5 h-5 text-[var(--brand-primary)]" />
                <h3 className="text-base font-black text-[var(--text-primary)]">Add New Delivery Partner</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAddDriverOpen(false)}
                aria-label="Close modal"
                className="p-1 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-stone-200 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateDriver} className="p-5 space-y-3.5">
              {driverModalError && (
                <div role="alert" className="p-3 rounded-2xl bg-rose-50 border border-rose-300 text-rose-800 text-xs font-semibold">
                  {driverModalError}
                </div>
              )}

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] block mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Karthik Rao"
                  value={driverFormData.name}
                  onChange={(e) => setDriverFormData({ ...driverFormData, name: e.target.value })}
                  className="w-full px-3 py-2.5 bg-[var(--bg-subtle)] rounded-2xl border border-[var(--border-strong)] text-xs text-[var(--text-primary)] focus:bg-white focus:border-[var(--brand-primary)] outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] block mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  placeholder="karthik.driver@foodsystem.com"
                  value={driverFormData.email}
                  onChange={(e) => setDriverFormData({ ...driverFormData, email: e.target.value })}
                  className="w-full px-3 py-2.5 bg-[var(--bg-subtle)] rounded-2xl border border-[var(--border-strong)] text-xs text-[var(--text-primary)] focus:bg-white focus:border-[var(--brand-primary)] outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] block mb-1">
                  Password (min. 8 characters)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  placeholder="••••••••"
                  value={driverFormData.password}
                  onChange={(e) => setDriverFormData({ ...driverFormData, password: e.target.value })}
                  className="w-full px-3 py-2.5 bg-[var(--bg-subtle)] rounded-2xl border border-[var(--border-strong)] text-xs text-[var(--text-primary)] focus:bg-white focus:border-[var(--brand-primary)] outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] block mb-1">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    placeholder="+91 98765 43210"
                    value={driverFormData.phone}
                    onChange={(e) => setDriverFormData({ ...driverFormData, phone: e.target.value })}
                    className="w-full px-3 py-2.5 bg-[var(--bg-subtle)] rounded-2xl border border-[var(--border-strong)] text-xs text-[var(--text-primary)] focus:bg-white focus:border-[var(--brand-primary)] outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] block mb-1">
                    Vehicle Type
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Honda Activa"
                    value={driverFormData.vehicle_type}
                    onChange={(e) => setDriverFormData({ ...driverFormData, vehicle_type: e.target.value })}
                    className="w-full px-3 py-2.5 bg-[var(--bg-subtle)] rounded-2xl border border-[var(--border-strong)] text-xs text-[var(--text-primary)] focus:bg-white focus:border-[var(--brand-primary)] outline-none"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => setIsAddDriverOpen(false)}
                  className="flex-1 py-2.5 rounded-2xl border border-[var(--border-strong)] text-[var(--text-primary)] font-bold text-xs hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingDriver}
                  className="brand-cta flex-1 py-2.5 rounded-2xl bg-[var(--brand-primary)] hover:bg-[var(--brand-hover)] text-white font-extrabold text-xs shadow-sm cursor-pointer"
                >
                  {addingDriver ? 'Creating...' : 'Create Driver'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
