import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { deliveryApi } from '../../api/deliveryApi';

import { ShiftStatusBar } from './dashboard/ShiftStatusBar';
import { MetricsGrid } from './dashboard/MetricsGrid';
import { NewTaskList } from './tasks/NewTaskList';
import { ActiveDeliveryView } from './active/ActiveDeliveryView';
import { EarningsView } from './earnings/EarningsView';
import { HistoryView } from './history/HistoryView';
import { ProfileView } from './profile/ProfileView';
import { BottomNav } from './common/BottomNav';
import { AlertBanner } from './common/AlertBanner';
import { soundEngine } from '../../utils/audio';
import {
  Bike,
  Volume2,
  VolumeX,
  ArrowLeft,
  RefreshCw,
  AlertCircle,
  Clock
} from 'lucide-react';

export const DeliveryDashboard = ({ onBackToCustomer }) => {
  const { user, driver, loading: authLoading, toggleOnline, refreshDriverDashboard } = useAuth();
  const { isConnected, lastEvent } = useSocket();

  const [activeTab, setActiveTab] = useState('dashboard');
  const [availableOrders, setAvailableOrders] = useState([]);
  const [activeDelivery, setActiveDelivery] = useState(null);
  const [completedDeliveries, setCompletedDeliveries] = useState([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [isMuted, setIsMuted] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const isApproved = driver ? Boolean(driver.is_approved) : false;
  const isOnline = driver ? Boolean(driver.is_online) : false;

  const fetchData = useCallback(async () => {
    if (!user) return;
    try {
      setIsRefreshing(true);
      setLoadError('');
      const [dashRes, availRes] = await Promise.all([
        deliveryApi.getDashboard(),
        deliveryApi.getAvailableDeliveries()
      ]);

      if (dashRes && dashRes.success) {
        if (dashRes.activeDeliveries && dashRes.activeDeliveries.length > 0) {
          setActiveDelivery(dashRes.activeDeliveries[0]);
        } else {
          setActiveDelivery(null);
        }
        setCompletedDeliveries(dashRes.completedDeliveries || []);
      }

      if (availRes && availRes.success) {
        setAvailableOrders(availRes.orders || []);
      }
    } catch (err) {
      console.error('Error loading delivery partner data:', err);
      setLoadError(err.message || 'Could not load delivery partner dashboard.');
    } finally {
      setIsRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    fetchData();
    if (refreshDriverDashboard) {
      refreshDriverDashboard();
    }
  }, [fetchData, refreshDriverDashboard]);

  useEffect(() => {
    if (lastEvent?.type === 'delivery:task_ready' || lastEvent?.type === 'order:created') {
      fetchData();
      if (!isMuted && isApproved && isOnline) {
        soundEngine.playNewTaskChime();
      }
    }
  }, [lastEvent, fetchData, isMuted, isApproved, isOnline]);

  useEffect(() => {
    if (!user || !isApproved || !isOnline) return;
    const interval = setInterval(() => {
      deliveryApi
        .getAvailableDeliveries()
        .then((res) => {
          if (res && res.success && res.orders) {
            setAvailableOrders(res.orders);
          }
        })
        .catch(() => {});
    }, 20000);
    return () => clearInterval(interval);
  }, [user, isApproved, isOnline]);

  const handleStatusToggle = async () => {
    if (!isApproved) return;
    try {
      setIsUpdatingStatus(true);
      if (toggleOnline) {
        await toggleOnline(!isOnline);
      } else {
        await deliveryApi.toggleStatus(!isOnline);
      }
      await fetchData();
      if (refreshDriverDashboard) {
        await refreshDriverDashboard();
      }
    } catch (err) {
      alert(`Could not update duty status: ${err.message}`);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleSoundToggle = () => {
    const next = !isMuted;
    setIsMuted(next);
    soundEngine.setMuted(next);
    if (!next) {
      soundEngine.playNewTaskChime();
    }
  };

  const handleAcceptOrder = async (orderId) => {
    try {
      const res = await deliveryApi.acceptTask(orderId);
      if (res && res.success && res.order) {
        setActiveDelivery(res.order);
        setAvailableOrders((prev) => prev.filter((o) => o.id !== orderId));
        setActiveTab('active');
        if (refreshDriverDashboard) {
          await refreshDriverDashboard();
        }
      }
    } catch (err) {
      alert(`Could not accept order: ${err.message}`);
      await fetchData();
    }
  };

  const handleDeliveryComplete = async () => {
    setActiveDelivery(null);
    await fetchData();
    if (refreshDriverDashboard) {
      await refreshDriverDashboard();
    }
    setActiveTab('dashboard');
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)] flex items-center justify-center">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-10 h-10 border-4 border-[var(--brand-primary)] border-t-transparent rounded-full animate-spin"></div>
          <span className="text-xs font-black text-[var(--text-primary)] tracking-wide">Loading Foodie Fleet...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col pb-24 sm:pb-10 font-sans">
      {/* Top Fleet Bar */}
      <header className="sticky top-0 z-30 bg-[var(--bg-surface)]/95 backdrop-blur-md border-b border-[var(--border-subtle)] px-4 py-3 shadow-xs">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center space-x-3 sm:space-x-4">
            {onBackToCustomer && (
              <button
                type="button"
                onClick={onBackToCustomer}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-subtle)] hover:bg-stone-200 text-[var(--text-primary)] text-xs font-bold transition cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Customer App</span>
              </button>
            )}

            <div className="flex items-center space-x-2">
              <span className="w-8 h-8 rounded-xl bg-[var(--brand-primary)] flex items-center justify-center text-white shadow-xs">
                <Bike className="w-4 h-4" />
              </span>
              <div>
                <span className="text-xs font-black text-[var(--text-primary)] tracking-wide block">
                  Foodie Fleet Rider
                </span>
                <span className="text-[10px] text-[var(--text-secondary)] font-semibold">
                  {driver?.name || user?.name || 'Rider Portal'}
                </span>
              </div>
            </div>

            <div className="hidden md:flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-[var(--bg-subtle)] border border-[var(--border-subtle)] text-[10px]">
              <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-emerald-600' : 'bg-amber-500'}`}></span>
              <span className={isConnected ? 'text-emerald-800 font-bold' : 'text-amber-800 font-bold'}>
                {isConnected ? 'DISPATCH LIVE' : 'CONNECTING...'}
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-2 sm:space-x-3">
            <button
              type="button"
              onClick={handleStatusToggle}
              disabled={isUpdatingStatus || !isApproved}
              className={`flex items-center space-x-2 px-3 sm:px-4 py-1.5 rounded-full font-bold text-xs transition-all border ${
                !isApproved
                  ? 'bg-amber-50 text-amber-900 border-amber-300 cursor-not-allowed opacity-80'
                  : isOnline
                  ? 'bg-[var(--accent-teal-soft)] text-[var(--accent-teal-text)] border-teal-400 hover:bg-teal-100 cursor-pointer'
                  : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-strong)] hover:bg-stone-200 cursor-pointer'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  !isApproved ? 'bg-amber-500' : isOnline ? 'bg-emerald-600' : 'bg-stone-400'
                }`}
              ></span>
              <span>
                {!isApproved
                  ? 'PENDING APPROVAL'
                  : isUpdatingStatus
                  ? 'UPDATING...'
                  : isOnline
                  ? 'ON DUTY'
                  : 'OFF DUTY'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleSoundToggle}
              title={isMuted ? 'Unmute alert sounds' : 'Mute alert sounds'}
              aria-label={isMuted ? 'Unmute alert sounds' : 'Mute alert sounds'}
              className="p-2 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer"
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-rose-700" /> : <Volume2 className="w-4 h-4 text-[var(--accent-teal)]" />}
            </button>

            <button
              type="button"
              onClick={fetchData}
              disabled={isRefreshing}
              title="Refresh Tasks"
              aria-label="Refresh Tasks"
              className="p-2 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-[var(--brand-primary)]' : ''}`} />
            </button>
          </div>
        </div>
      </header>

      <AlertBanner onGoToTasks={() => setActiveTab('tasks')} />

      <main className="flex-1 max-w-5xl w-full mx-auto p-4 sm:p-6 space-y-5">
        {loadError && (
          <div role="alert" className="rounded-2xl bg-rose-50 border border-rose-300 p-4 flex items-center justify-between gap-3 text-xs text-rose-900">
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-rose-700 shrink-0" />
              <span>{loadError}</span>
            </div>
            <button
              type="button"
              onClick={fetchData}
              className="px-3 py-1.5 rounded-xl bg-white border border-rose-300 font-bold text-rose-800 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {driver && !isApproved && (
          <div role="status" className="rounded-3xl bg-amber-50 border border-amber-300 p-4 sm:p-5 flex items-start space-x-3 shadow-xs">
            <Clock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-xs text-amber-950 space-y-1">
              <h3 className="font-black text-sm">Delivery Partner Account Pending Approval</h3>
              <p className="text-amber-900 leading-relaxed">
                Your rider profile is isolated to your account and currently awaiting Platform Admin approval.
                You can review and update your profile details, and once approved you can go On Duty to receive available delivery dispatches.
              </p>
            </div>
          </div>
        )}

        {activeTab === 'dashboard' && (
          <div className="space-y-5 animate-in fade-in duration-200">
            <ShiftStatusBar
              onGoToTasks={() => setActiveTab('tasks')}
              onGoToActive={() => setActiveTab('active')}
              hasActiveDelivery={!!activeDelivery}
              availableCount={availableOrders.length}
            />

            <MetricsGrid
              driver={driver}
              activeCount={activeDelivery ? 1 : 0}
              completedCount={completedDeliveries.length}
            />

            {activeDelivery && (
              <div className="bg-[var(--brand-soft)] border border-[var(--brand-border)] rounded-3xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
                <div>
                  <span className="text-[11px] font-black uppercase tracking-wider text-[var(--brand-primary)]">
                    Active Food Delivery In Progress
                  </span>
                  <h4 className="text-sm font-bold text-[var(--text-primary)] mt-0.5">
                    Order #{activeDelivery.id?.slice(-4).toUpperCase()} • {activeDelivery.restaurant_name}
                  </h4>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Destination: {activeDelivery.delivery_address}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('active')}
                  className="brand-cta px-5 py-2.5 rounded-2xl bg-[var(--brand-primary)] hover:bg-[var(--brand-hover)] text-white font-black text-xs transition shadow-sm cursor-pointer whitespace-nowrap"
                >
                  Open Live GPS Navigation Map
                </button>
              </div>
            )}

            <div className="pt-2">
              <NewTaskList
                orders={availableOrders}
                onAccept={handleAcceptOrder}
                onRefresh={fetchData}
                isRefreshing={isRefreshing}
              />
            </div>
          </div>
        )}

        {activeTab === 'tasks' && (
          <div className="animate-in fade-in duration-200">
            <NewTaskList
              orders={availableOrders}
              onAccept={handleAcceptOrder}
              onRefresh={fetchData}
              isRefreshing={isRefreshing}
            />
          </div>
        )}

        {activeTab === 'active' && (
          <div className="animate-in fade-in duration-200">
            <ActiveDeliveryView
              order={activeDelivery}
              onCompleteDelivery={handleDeliveryComplete}
              onRefresh={fetchData}
            />
          </div>
        )}

        {activeTab === 'earnings' && (
          <div className="animate-in fade-in duration-200">
            <EarningsView
              driver={driver}
              completedOrders={completedDeliveries}
            />
          </div>
        )}

        {activeTab === 'history' && (
          <div className="animate-in fade-in duration-200">
            <HistoryView completedOrders={completedDeliveries} />
          </div>
        )}

        {activeTab === 'profile' && (
          <div className="animate-in fade-in duration-200">
            <ProfileView completedCount={completedDeliveries.length} />
          </div>
        )}
      </main>

      <BottomNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
        availableCount={availableOrders.length}
        hasActiveDelivery={!!activeDelivery}
      />
    </div>
  );
};

export default DeliveryDashboard;
