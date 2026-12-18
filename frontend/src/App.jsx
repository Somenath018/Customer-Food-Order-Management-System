import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Search, X, AlertCircle, RefreshCw } from 'lucide-react';
import { useAuth } from './context/AuthContext';
import { useCart } from './context/CartContext';
import { api } from './api/client';

// Common Components
import { Navbar } from './components/common/Navbar';
import { RoleSwitcherBanner } from './components/common/RoleSwitcherBanner';
import { Footer } from './components/common/Footer';
import { LocationModal } from './components/common/LocationModal';
import { AuthModal } from './components/common/AuthModal';
import { ProfileModal } from './components/common/ProfileModal';
import { RestaurantSelectModal } from './components/restaurant/RestaurantSelectModal';

// Customer Components
import { HeroBanner } from './components/customer/HeroBanner';
import { CategorySlider } from './components/customer/CategorySlider';
import { CategoryDishesSection } from './components/customer/CategoryDishesSection';
import { FilterBar } from './components/customer/FilterBar';
import { RestaurantCard } from './components/customer/RestaurantCard';
import { RestaurantDetailView } from './components/customer/RestaurantDetailView';
import { CartDrawer } from './components/customer/CartDrawer';
import { CheckoutModal } from './components/customer/CheckoutModal';
import { OrderTrackingModal } from './components/customer/OrderTrackingModal';
import { OrderHistoryView } from './components/customer/OrderHistoryView';
import { ReviewModal } from './components/customer/ReviewModal';

// Role Dashboards
import { RestaurantDashboard } from './components/restaurant/RestaurantDashboard';
import { DeliveryDashboard } from './components/delivery/DeliveryDashboard';
import { AdminDashboard } from './components/admin/AdminDashboard';

export function AppContent() {
  const { user, role, loading: authLoading } = useAuth();

  // Navigation & View state - Foodie opens on the Customer page ('home') by default
  const [activeView, setActiveView] = useState('home'); // 'home' | 'restaurant-detail' | 'orders' | 'restaurant' | 'admin' | 'driver'
  const [selectedRestaurantId, setSelectedRestaurantId] = useState(null);

  // Search & Filtering
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [pureVeg, setPureVeg] = useState(false);
  const [ratingFilter, setRatingFilter] = useState(false);
  const [fastDelivery, setFastDelivery] = useState(false);
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [sortBy, setSortBy] = useState('relevance');

  // Restaurant & Dish Data
  const [restaurants, setRestaurants] = useState([]);
  const [loadingRestaurants, setLoadingRestaurants] = useState(true);
  const [restaurantsError, setRestaurantsError] = useState('');
  const [dishResultsMeta, setDishResultsMeta] = useState({ count: 0, loading: false });
  const restaurantAbortRef = useRef(null);

  // Modals state
  const [isLocationOpen, setIsLocationOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState('login');
  const [authTargetRole, setAuthTargetRole] = useState(null);
  const [isRestaurantSelectOpen, setIsRestaurantSelectOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [activeTrackingOrder, setActiveTrackingOrder] = useState(null);
  const [reviewingOrder, setReviewingOrder] = useState(null);

  // Sync active view based on user role when switching
  useEffect(() => {
    if (role === 'restaurant') {
      setActiveView('restaurant');
    } else if (role === 'admin') {
      setActiveView('admin');
    } else if (role === 'driver') {
      setActiveView('driver');
    } else if (role === 'customer' || role === 'guest') {
      if (activeView === 'restaurant' || activeView === 'admin' || activeView === 'driver') {
        setActiveView('home');
      }
    }
  }, [role]);

  // Debounce search input while clearing immediately
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setDebouncedSearchQuery('');
      return;
    }
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 180);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch restaurants matching selected category/cuisine, search, and filters
  const fetchRestaurants = useCallback(async () => {
    if (restaurantAbortRef.current) {
      restaurantAbortRef.current.abort();
    }
    const controller = new AbortController();
    restaurantAbortRef.current = controller;

    try {
      setLoadingRestaurants(true);
      setRestaurantsError('');
      const res = await api.getRestaurants(
        {
          cuisine: selectedCategory,
          search: debouncedSearchQuery,
          onlyOpen,
          onlyVeg: pureVeg
        },
        { signal: controller.signal }
      );
      if (!controller.signal.aborted && res && res.restaurants) {
        setRestaurants(res.restaurants);
      }
    } catch (err) {
      if (err.name === 'AbortError') return;
      console.error('Error fetching restaurants:', err);
      if (!controller.signal.aborted) {
        setRestaurants([]);
        setRestaurantsError(err.message || 'Unable to connect to the backend API.');
      }
    } finally {
      if (!controller.signal.aborted) {
        setLoadingRestaurants(false);
      }
    }
  }, [selectedCategory, debouncedSearchQuery, onlyOpen, pureVeg]);

  useEffect(() => {
    fetchRestaurants();
    return () => {
      if (restaurantAbortRef.current) {
        restaurantAbortRef.current.abort();
      }
    };
  }, [fetchRestaurants]);

  const handleDishResultsChange = useCallback((meta) => {
    setDishResultsMeta(meta);
  }, []);

  // Apply frontend filters & sorting
  const processedRestaurants = restaurants
    .filter((r) => {
      if (ratingFilter && Number(r.rating) < 4.0) return false;
      if (fastDelivery && Number(r.delivery_time_mins) > 30) return false;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'delivery_time') return a.delivery_time_mins - b.delivery_time_mins;
      if (sortBy === 'rating') return b.rating - a.rating;
      if (sortBy === 'cost_asc') return a.delivery_fee - b.delivery_fee;
      if (sortBy === 'cost_desc') return b.delivery_fee - a.delivery_fee;
      return 0;
    });

  const handleOpenRestaurant = (id) => {
    setSelectedRestaurantId(id);
    setActiveView('restaurant-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToRestaurants = () => {
    setSelectedRestaurantId(null);
    setActiveView('home');
  };

  const handleSearchSubmit = useCallback((queryValue) => {
    const nextQuery = typeof queryValue === 'string' ? queryValue : searchQuery;
    setSearchQuery(nextQuery);
    setDebouncedSearchQuery(nextQuery);
    if (activeView !== 'home') {
      setSelectedRestaurantId(null);
      setActiveView('home');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeView, searchQuery]);

  const isCustomerRole = !role || role === 'customer' || role === 'guest';
  const isCustomerView = activeView === 'home' || activeView === 'restaurant-detail' || activeView === 'orders';

  // Normal Role Navigation with Authentication Verification
  const handleRoleSelect = (targetRole) => {
    if (targetRole === 'customer') {
      setActiveView('home');
      setSelectedRestaurantId(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (targetRole === 'restaurant') {
      if (user && user.role === 'restaurant') {
        setActiveView('restaurant');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        setIsRestaurantSelectOpen(true);
      }
      return;
    }

    if (targetRole === 'driver') {
      if (user && (user.role === 'driver' || user.role === 'admin')) {
        setActiveView('driver');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        setAuthInitialMode('login');
        setAuthTargetRole('driver');
        setIsAuthOpen(true);
      }
      return;
    }

    if (targetRole === 'admin') {
      if (user && user.role === 'admin') {
        setActiveView('admin');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        setAuthInitialMode('login');
        setAuthTargetRole('admin');
        setIsAuthOpen(true);
      }
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)] flex items-center justify-center">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-12 h-12 border-4 border-[var(--brand-primary)] border-t-transparent rounded-full animate-spin"></div>
          <span className="text-xs font-black text-[var(--text-secondary)] tracking-wider">Loading Foodie...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col selection:bg-[var(--brand-primary)] selection:text-white">
      {/* Normal Role Navigation Banner (Customer, Restaurant Partner, Delivery Partner) */}
      <RoleSwitcherBanner
        activeView={activeView}
        onSelectRole={handleRoleSelect}
      />

      {/* Main Navbar */}
      <Navbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={handleSearchSubmit}
        activeView={activeView}
        onViewChange={(v) => {
          if (v === 'restaurant' || v === 'driver' || v === 'admin') {
            handleRoleSelect(v);
          } else {
            if (v === 'home') {
              setSelectedRestaurantId(null);
            }
            setActiveView(v);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }}
        onOpenAuth={() => {
          setAuthInitialMode('login');
          setAuthTargetRole(null);
          setIsAuthOpen(true);
        }}
        onOpenProfile={() => setIsProfileOpen(true)}
        onOpenLocation={() => setIsLocationOpen(true)}
      />

      {/* Main Container */}
      <main className="flex-1 pb-16">
        {/* VIEW 1: CUSTOMER RESTAURANTS & FOOD EXPLORER (DEFAULT) */}
        {activeView === 'home' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-8 animate-in fade-in duration-200">
            {/* Hero Promotion Banner (hidden while actively searching so results appear immediately) */}
            {!searchQuery.trim() && (
              <HeroBanner onCategoryClick={(cat) => setSelectedCategory(cat)} />
            )}

            {/* Active Search Summary Banner */}
            {searchQuery.trim() && (
              <div
                role="status"
                aria-live="polite"
                className="bg-white rounded-3xl border border-[var(--brand-border)] shadow-xs px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start sm:items-center gap-3">
                  <div className="w-9 h-9 rounded-2xl bg-[var(--brand-soft)] text-[var(--brand-primary)] flex items-center justify-center shrink-0">
                    <Search className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="text-sm font-black text-slate-900">
                      Search results for &ldquo;{searchQuery.trim()}&rdquo;
                    </div>
                    <p className="text-xs text-slate-500">
                      {loadingRestaurants || dishResultsMeta.loading
                        ? 'Searching kitchens and dishes...'
                        : `Found ${dishResultsMeta.count} dish${dishResultsMeta.count === 1 ? '' : 'es'} and ${processedRestaurants.length} kitchen${processedRestaurants.length === 1 ? '' : 's'}`}
                      {selectedCategory !== 'All' && ` in ${selectedCategory}`}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {selectedCategory !== 'All' && (
                    <button
                      type="button"
                      onClick={() => setSelectedCategory('All')}
                      className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
                    >
                      <span>Category: {selectedCategory}</span>
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl bg-[var(--brand-soft)] hover:bg-emerald-100 text-[var(--brand-primary)] border border-[var(--brand-border)] text-xs font-extrabold transition cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Clear search</span>
                  </button>
                </div>
              </div>
            )}

            {/* Food Categories Horizontal Slider */}
            <CategorySlider
              selectedCategory={selectedCategory}
              onSelectCategory={(cat) => setSelectedCategory(cat)}
            />

            {/* Actual Menu Food Items For Selected Category & Search */}
            <CategoryDishesSection
              selectedCategory={selectedCategory}
              searchQuery={debouncedSearchQuery}
              pureVeg={pureVeg}
              onlyOpen={onlyOpen}
              ratingFilter={ratingFilter}
              fastDelivery={fastDelivery}
              onSelectRestaurant={handleOpenRestaurant}
              onResultsChange={handleDishResultsChange}
            />

            {/* Filter and Sort Bar */}
            <div className="pt-2">
              <div className="flex items-center justify-between pb-3">
                <div>
                  <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                    {searchQuery.trim()
                      ? `Matching Kitchens for "${searchQuery.trim()}"`
                      : selectedCategory === 'All'
                        ? 'Top Restaurant Chains Near You'
                        : `Top ${selectedCategory === 'Rolls' ? 'Rolls & Wraps' : selectedCategory === 'Beverages' ? 'Shakes & Chai' : selectedCategory === 'Healthy' ? 'Healthy Bowls' : selectedCategory} Kitchens`}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Showing {processedRestaurants.length} {pureVeg ? 'pure veg ' : ''}verified kitchen{processedRestaurants.length === 1 ? '' : 's'} in Bengaluru
                  </p>
                </div>
              </div>

              <FilterBar
                pureVeg={pureVeg}
                setPureVeg={setPureVeg}
                ratingFilter={ratingFilter}
                setRatingFilter={setRatingFilter}
                fastDelivery={fastDelivery}
                setFastDelivery={setFastDelivery}
                onlyOpen={onlyOpen}
                setOnlyOpen={setOnlyOpen}
                sortBy={sortBy}
                setSortBy={setSortBy}
              />
            </div>

            {/* Restaurant Cards Grid */}
            {restaurantsError ? (
              <div role="alert" className="py-12 px-6 text-center bg-rose-50 rounded-3xl border border-rose-300 space-y-3">
                <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center">
                  <AlertCircle className="w-6 h-6" aria-hidden="true" />
                </div>
                <h4 className="text-base font-black text-rose-950">Could not load restaurants</h4>
                <p className="text-xs text-rose-800 max-w-md mx-auto">
                  {restaurantsError}. Make sure the backend server is running and reachable, then retry.
                </p>
                <button
                  type="button"
                  onClick={fetchRestaurants}
                  className="inline-flex items-center space-x-1.5 px-5 py-2 rounded-2xl bg-[var(--brand-primary)] hover:bg-[var(--brand-hover)] text-white font-extrabold text-xs shadow-sm cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Retry Search</span>
                </button>
              </div>
            ) : loadingRestaurants ? (
              <div className="py-20 flex flex-col items-center justify-center space-y-3">
                <div className="w-10 h-10 border-4 border-[var(--brand-primary)] border-t-transparent rounded-full animate-spin"></div>
                <span className="text-xs font-bold text-slate-600">Finding delicious restaurants...</span>
              </div>
            ) : processedRestaurants.length === 0 ? (
              <div className="py-20 text-center bg-white rounded-3xl border border-slate-200/80 p-8 space-y-3">
                <div className="w-14 h-14 mx-auto rounded-full bg-[var(--brand-soft)] text-[var(--brand-primary)] flex items-center justify-center font-black">
                  🍴
                </div>
                <h4 className="text-base font-black text-slate-900">
                  {searchQuery.trim()
                    ? dishResultsMeta.count > 0
                      ? 'No kitchens match your additional filters'
                      : `No restaurants or dishes match "${searchQuery.trim()}"`
                    : 'No restaurants match your filters'}
                </h4>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  {searchQuery.trim()
                    ? 'Try different keywords (like biryani, paneer, pizza, or Indiranagar), clear the category, or reset your filters.'
                    : 'Try clearing your search terms or relaxing rating & pure veg criteria.'}
                </p>
                <div className="flex items-center justify-center gap-2 pt-1">
                  {searchQuery.trim() && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="px-4 py-2 rounded-2xl bg-[var(--brand-soft)] text-[var(--brand-primary)] border border-[var(--brand-border)] font-extrabold text-xs hover:bg-emerald-100 cursor-pointer"
                    >
                      Clear Search
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('All');
                      setSearchQuery('');
                      setPureVeg(false);
                      setRatingFilter(false);
                      setFastDelivery(false);
                      setOnlyOpen(false);
                    }}
                    className="px-5 py-2 rounded-2xl bg-[var(--brand-primary)] hover:bg-[var(--brand-hover)] text-white font-extrabold text-xs shadow-md cursor-pointer"
                  >
                    Reset All Filters
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {processedRestaurants.map((restaurant) => (
                  <RestaurantCard
                    key={restaurant.id}
                    restaurant={restaurant}
                    onClick={() => handleOpenRestaurant(restaurant.id)}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* VIEW 2: RESTAURANT DETAIL & MENU VIEW */}
        {activeView === 'restaurant-detail' && (
          <RestaurantDetailView
            restaurantId={selectedRestaurantId}
            onBack={handleBackToRestaurants}
          />
        )}

        {/* VIEW 3: CUSTOMER ORDER HISTORY */}
        {activeView === 'orders' && (
          <OrderHistoryView
            onTrackOrder={(ord) => setActiveTrackingOrder(ord)}
            onOpenReview={(ord) => setReviewingOrder(ord)}
            onGoToRestaurants={handleBackToRestaurants}
          />
        )}

        {/* VIEW 4: RESTAURANT PARTNER PORTAL */}
        {activeView === 'restaurant' && (
          <RestaurantDashboard onBackToCustomer={() => setActiveView('home')} />
        )}

        {/* VIEW 5: PLATFORM ADMIN CONSOLE (SEPARATE ADMIN DASHBOARD) */}
        {activeView === 'admin' && (
          <AdminDashboard onBackToCustomer={() => setActiveView('home')} />
        )}

        {/* VIEW 6: DELIVERY PARTNER EMBEDDED DASHBOARD */}
        {activeView === 'driver' && (
          <DeliveryDashboard onBackToCustomer={() => setActiveView('home')} />
        )}
      </main>

      {/* Slide-over Cart Drawer & Checkout (Customer Only) */}
      {isCustomerRole && isCustomerView && (
        <>
          <CartDrawer
            onProceedToCheckout={() => setIsCheckoutOpen(true)}
            onOpenAuth={() => {
              setAuthTargetRole('customer');
              setIsAuthOpen(true);
            }}
          />

          <CheckoutModal
            isOpen={isCheckoutOpen}
            onClose={() => setIsCheckoutOpen(false)}
            onOrderPlaced={(newOrder) => setActiveTrackingOrder(newOrder)}
          />
        </>
      )}

      {/* Real-Time Live Order Tracking Modal */}
      <OrderTrackingModal
        order={activeTrackingOrder}
        isOpen={!!activeTrackingOrder}
        onClose={() => setActiveTrackingOrder(null)}
        onOpenReview={(ord) => setReviewingOrder(ord)}
      />

      {/* Feedback / Review Modal */}
      <ReviewModal
        order={reviewingOrder}
        isOpen={!!reviewingOrder}
        onClose={() => setReviewingOrder(null)}
        onFeedbackSubmitted={() => {
          fetchRestaurants();
        }}
      />

      {/* Location Picker Modal */}
      <LocationModal
        isOpen={isLocationOpen}
        onClose={() => setIsLocationOpen(false)}
      />

      {/* Proper Login / Register Auth Modal with Multiple Account Support */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => {
          setIsAuthOpen(false);
          setAuthTargetRole(null);
          setAuthInitialMode('login');
        }}
        initialMode={authInitialMode}
        targetRole={authTargetRole}
        onSuccess={(authUser) => {
          if (authTargetRole === 'restaurant' || authUser?.role === 'restaurant') {
            setActiveView('restaurant');
          } else if (authTargetRole === 'driver' || authUser?.role === 'driver') {
            setActiveView('driver');
          } else if (authTargetRole === 'admin' || authUser?.role === 'admin') {
            setActiveView('admin');
          } else {
            setActiveView('home');
          }
          setAuthTargetRole(null);
          setAuthInitialMode('login');
        }}
      />

      {/* Restaurant Selection & Private PIN Verification Modal */}
      <RestaurantSelectModal
        isOpen={isRestaurantSelectOpen}
        onClose={() => setIsRestaurantSelectOpen(false)}
        onOpenOnboarding={() => {
          setAuthInitialMode('register');
          setAuthTargetRole('restaurant');
          setIsAuthOpen(true);
        }}
        onSuccess={(authenticatedUser, rest) => {
          setActiveView('restaurant');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* Edit Profile Modal */}
      <ProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
      />

      {/* Global Footer */}
      <Footer />
    </div>
  );
}

// Wrap with all necessary Providers
export default function App() {
  return <AppContent />;
}
