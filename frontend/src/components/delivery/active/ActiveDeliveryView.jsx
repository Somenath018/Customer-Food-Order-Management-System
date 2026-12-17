import React, { useState } from 'react';
import { NavigationMap } from '../map/NavigationMap';
import { GpsSimulator } from '../map/GpsSimulator';
import { OrderItemChecklist } from './OrderItemChecklist';
import { CashCollectionCard } from './CashCollectionCard';
import { DeliverySuccessModal } from './DeliverySuccessModal';
import { ChatDrawer } from '../communication/ChatDrawer';
import { CallModal } from '../communication/CallModal';
import { StatusBadge } from '../common/StatusBadge';
import { deliveryApi } from '../../../api/deliveryApi';
import { DEFAULT_NYC_COORDS } from '../../../utils/locationSimulator';
import { MapPin, Phone, MessageSquare, CheckCircle2, ArrowRight } from 'lucide-react';

export const ActiveDeliveryView = ({ order, onCompleteDelivery, onRefresh }) => {
  const getInitialStage = () => {
    if (order?.delivery?.delivery_status === 'picked_up' || order?.status === 'out_for_delivery') {
      return 'on_the_way';
    }
    return 'heading_to_restaurant';
  };

  const [currentStage, setCurrentStage] = useState(getInitialStage);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isCashCollected, setIsCashCollected] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [callModalInfo, setCallModalInfo] = useState(null);

  const [driverCoords, setDriverCoords] = useState(
    order?.delivery?.current_lat
      ? { lat: order.delivery.current_lat, lng: order.delivery.current_lng }
      : DEFAULT_NYC_COORDS.driver
  );

  if (!order) {
    return (
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-3xl p-8 text-center space-y-3">
        <h4 className="font-extrabold text-base text-[var(--text-primary)]">No Active Delivery in Progress</h4>
        <p className="text-xs text-[var(--text-secondary)]">
          Accept an available ready order from the Orders tab to begin pickup and delivery.
        </p>
      </div>
    );
  }

  const restaurantCoords = {
    lat: order.restaurant?.lat || 12.936,
    lng: order.restaurant?.lng || 77.6255
  };

  const customerCoords = {
    lat: order.delivery?.dropoff_lat || 12.9392,
    lng: order.delivery?.dropoff_lng || 77.6185
  };

  const targetCoords =
    currentStage === 'heading_to_restaurant' || currentStage === 'at_restaurant'
      ? restaurantCoords
      : customerCoords;

  const handleArrivedAtRestaurant = () => {
    setCurrentStage('at_restaurant');
  };

  const handleConfirmPickup = async () => {
    try {
      setIsUpdating(true);
      await deliveryApi.updateStage(order.id, 'picked_up');
      setCurrentStage('on_the_way');
      if (onRefresh) onRefresh();
    } catch (err) {
      alert(`Failed to update stage: ${err.message}`);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleArrivedAtCustomer = async () => {
    try {
      setIsUpdating(true);
      await deliveryApi.updateStage(order.id, 'on_the_way');
      setCurrentStage('at_customer');
      if (onRefresh) onRefresh();
    } catch (err) {
      alert(`Failed to update stage: ${err.message}`);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleCompleteDelivery = async () => {
    const isCOD = order.payment?.payment_method === 'cod';
    if (isCOD && !isCashCollected) {
      alert('Please confirm that cash payment was collected from customer.');
      return;
    }

    try {
      setIsUpdating(true);
      await deliveryApi.updateStage(order.id, 'delivered');
      setShowSuccessModal(true);
    } catch (err) {
      alert(`Failed to mark delivered: ${err.message}`);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleFinishAndReturn = () => {
    setShowSuccessModal(false);
    onCompleteDelivery();
  };

  return (
    <div className="space-y-4">
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center space-x-2">
            <h3 className="font-extrabold text-base text-[var(--text-primary)]">
              Trip #{order.id?.slice(-4).toUpperCase()}
            </h3>
            <StatusBadge status={order.delivery?.delivery_status || order.status} />
          </div>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Pickup: <strong className="text-[var(--text-primary)]">{order.restaurant_name}</strong> → Dropoff:{' '}
            <strong className="text-[var(--text-primary)]">{order.customer_name || 'Customer'}</strong>
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={() => setShowChat(true)}
            className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-[var(--bg-subtle)] hover:bg-stone-200 text-[var(--brand-primary)] text-xs font-bold border border-[var(--border-strong)] transition cursor-pointer"
          >
            <MessageSquare className="w-4 h-4" />
            <span>Chat</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const isDropoff = currentStage === 'on_the_way' || currentStage === 'at_customer';
              setCallModalInfo({
                name: isDropoff ? order.customer_name || 'Customer' : order.restaurant_name || 'Restaurant Partner',
                role: isDropoff ? 'Customer (Dropoff)' : 'Kitchen Staff',
                phone: isDropoff ? order.customer_phone || '' : order.restaurant_phone || ''
              });
            }}
            className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-[var(--accent-teal-soft)] hover:bg-teal-100 text-[var(--accent-teal-text)] text-xs font-bold border border-teal-200 transition cursor-pointer"
          >
            <Phone className="w-4 h-4" />
            <span>Call</span>
          </button>
        </div>
      </div>

      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-3 sm:p-4 shadow-xs">
        <div className="grid grid-cols-4 gap-2 text-center">
          {[
            { id: 'heading_to_restaurant', label: '1. To Store' },
            { id: 'at_restaurant', label: '2. Check & Pack' },
            { id: 'on_the_way', label: '3. Out for Delivery' },
            { id: 'at_customer', label: '4. Handover' }
          ].map((step, idx) => {
            const stepOrder = ['heading_to_restaurant', 'at_restaurant', 'on_the_way', 'at_customer'];
            const currentIdx = stepOrder.indexOf(currentStage);
            const isPassed = currentIdx >= idx;
            const isCurrent = currentIdx === idx;

            return (
              <div key={step.id} className="flex flex-col items-center">
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black transition mb-1 ${
                    isCurrent
                      ? 'bg-[var(--brand-primary)] text-white ring-2 ring-[var(--brand-border)]'
                      : isPassed
                      ? 'bg-[var(--accent-teal-soft)] text-[var(--accent-teal-text)] border border-teal-300'
                      : 'bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                  }`}
                >
                  {idx + 1}
                </div>
                <span
                  className={`text-[10px] sm:text-xs font-semibold ${
                    isCurrent
                      ? 'text-[var(--brand-primary)] font-bold'
                      : isPassed
                      ? 'text-[var(--text-primary)]'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <NavigationMap
        driverCoords={driverCoords}
        restaurantCoords={restaurantCoords}
        customerCoords={customerCoords}
        activeStage={currentStage}
        height="320px"
      />

      <GpsSimulator
        orderId={order.id}
        currentCoords={driverCoords}
        targetCoords={targetCoords}
        onLocationUpdate={setDriverCoords}
        activeStage={currentStage}
      />

      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        {currentStage === 'heading_to_restaurant' && (
          <div className="space-y-3">
            <div>
              <span className="text-xs font-bold text-amber-800 uppercase tracking-wider">Pickup Location</span>
              <h4 className="text-base font-extrabold text-[var(--text-primary)] mt-0.5">{order.restaurant_name}</h4>
              <p className="text-xs text-[var(--text-secondary)] mt-1 flex items-center space-x-1">
                <MapPin className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                <span>{order.restaurant_address}</span>
              </p>
            </div>

            <button
              type="button"
              onClick={handleArrivedAtRestaurant}
              className="w-full flex items-center justify-center space-x-2 py-3.5 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-black text-sm transition shadow-sm cursor-pointer"
            >
              <span>Arrived at Restaurant</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {currentStage === 'at_restaurant' && (
          <div className="space-y-4">
            <div>
              <span className="text-xs font-bold text-amber-800 uppercase tracking-wider">
                Step 2: Food Pickup Verification
              </span>
              <h4 className="text-base font-extrabold text-[var(--text-primary)] mt-0.5">
                Inspect and Pack Items
              </h4>
            </div>

            <OrderItemChecklist items={order.items || []} />

            <button
              type="button"
              onClick={handleConfirmPickup}
              disabled={isUpdating}
              className="brand-cta w-full flex items-center justify-center space-x-2 py-3.5 rounded-2xl bg-[var(--brand-primary)] hover:bg-[var(--brand-hover)] text-white font-black text-sm transition shadow-sm cursor-pointer"
            >
              {isUpdating ? (
                <span>Confirming Pickup...</span>
              ) : (
                <>
                  <span>Confirm Pickup &amp; Start Delivery</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        )}

        {currentStage === 'on_the_way' && (
          <div className="space-y-3">
            <div>
              <span className="text-xs font-bold text-[var(--brand-primary)] uppercase tracking-wider">
                Customer Dropoff Location
              </span>
              <h4 className="text-base font-extrabold text-[var(--text-primary)] mt-0.5">
                {order.customer_name || 'Customer'}
              </h4>
              <p className="text-xs text-[var(--text-secondary)] mt-1 flex items-center space-x-1">
                <MapPin className="w-3.5 h-3.5 text-[var(--brand-primary)] shrink-0" />
                <span>{order.delivery_address}</span>
              </p>
              {order.special_instructions && (
                <div className="mt-2 text-xs bg-amber-50 p-2.5 rounded-xl border border-amber-200 text-amber-950">
                  <strong>Delivery Note:</strong> {order.special_instructions}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleArrivedAtCustomer}
              disabled={isUpdating}
              className="w-full flex items-center justify-center space-x-2 py-3.5 rounded-xl bg-[var(--bg-dark)] hover:bg-[var(--bg-dark-elevated)] text-white font-extrabold text-sm transition shadow-sm cursor-pointer"
            >
              <span>Arrived at Customer Door</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {currentStage === 'at_customer' && (
          <div className="space-y-4">
            <div>
              <span className="text-xs font-bold text-[var(--accent-teal-text)] uppercase tracking-wider">
                Step 4: Final Handover &amp; Payment
              </span>
              <h4 className="text-base font-extrabold text-[var(--text-primary)] mt-0.5">
                Deliver to {order.customer_name || 'Customer'}
              </h4>
            </div>

            <CashCollectionCard
              order={order}
              isCashCollected={isCashCollected}
              onToggleCashCollected={() => setIsCashCollected(!isCashCollected)}
            />

            <button
              type="button"
              onClick={handleCompleteDelivery}
              disabled={isUpdating}
              className="w-full flex items-center justify-center space-x-2 py-4 rounded-xl bg-[var(--accent-teal)] hover:bg-teal-800 text-white font-black text-base transition shadow-sm cursor-pointer"
            >
              {isUpdating ? (
                <span>Finalizing Delivery...</span>
              ) : (
                <>
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Mark as Delivered</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      <ChatDrawer isOpen={showChat} onClose={() => setShowChat(false)} order={order} />

      <CallModal
        isOpen={!!callModalInfo}
        onClose={() => setCallModalInfo(null)}
        contactName={callModalInfo?.name}
        contactRole={callModalInfo?.role}
        phone={callModalInfo?.phone}
      />

      <DeliverySuccessModal isOpen={showSuccessModal} order={order} onClose={handleFinishAndReturn} />
    </div>
  );
};
