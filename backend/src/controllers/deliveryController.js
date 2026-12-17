import { store } from '../data/store.js';
import { emitToRoom } from '../sockets/socketManager.js';

export const getAvailableDeliveries = (req, res) => {
  try {
    if (req.user.role === 'driver') {
      const driver = store.getDriverById(req.user.id);
      if (!driver || !driver.is_approved || !driver.is_online) {
        return res.json({
          success: true,
          count: 0,
          orders: [],
          approved: Boolean(driver?.is_approved),
          is_online: Boolean(driver?.is_online)
        });
      }
    }

    const availableOrders = store.getAvailableDeliveryOrders();
    res.json({
      success: true,
      count: availableOrders.length,
      orders: availableOrders
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const acceptDeliveryTask = (req, res) => {
  try {
    const { orderId } = req.params;
    const driverId = req.user.id;

    const result = store.assignDriverToOrder(orderId, driverId);
    if (result?.error) {
      return res.status(result.status || 400).json({ success: false, message: result.error });
    }

    const order = result.order;
    emitToRoom(`order_${orderId}`, 'delivery:assigned', {
      orderId,
      driverName: req.user.name,
      driverPhone: req.user.phone,
      delivery: order.delivery
    });
    emitToRoom(`customer_${order.customer_id}`, 'delivery:assigned', {
      orderId,
      driverName: req.user.name,
      delivery: order.delivery
    });

    res.json({
      success: true,
      message: 'Delivery task accepted!',
      order
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateDeliveryStage = (req, res) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body; // 'picked_up' | 'on_the_way' | 'delivered'

    if (!['picked_up', 'on_the_way', 'delivered'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid delivery stage. Allowed: picked_up, on_the_way, delivered.'
      });
    }

    const order = store.getOrderById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    if (req.user.role !== 'admin' && order.driver_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You can only update deliveries assigned to you.'
      });
    }

    if (order.status === 'delivered' || order.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: `Order is already ${order.status}.`
      });
    }

    let orderStatus = order.status;
    if (status === 'picked_up' || status === 'on_the_way') {
      orderStatus = 'out_for_delivery';
    } else if (status === 'delivered') {
      orderStatus = 'delivered';
    }

    const updated = store.updateOrderStatus(orderId, orderStatus);
    if (updated && updated.delivery) {
      updated.delivery.delivery_status = status;
    }

    emitToRoom(`order_${orderId}`, 'order:status_changed', { order: updated, status: orderStatus });
    emitToRoom(`customer_${updated.customer_id}`, 'order:status_changed', { order: updated, status: orderStatus });
    emitToRoom(`restaurant_${updated.restaurant_id}`, 'order:status_changed', { order: updated, status: orderStatus });

    res.json({
      success: true,
      message: `Delivery updated to ${status}.`,
      order: updated
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateDriverLocation = (req, res) => {
  try {
    const { orderId, lat, lng } = req.body;
    const latNum = Number(lat);
    const lngNum = Number(lng);

    if (
      !orderId ||
      !Number.isFinite(latNum) ||
      !Number.isFinite(lngNum) ||
      latNum < -90 ||
      latNum > 90 ||
      lngNum < -180 ||
      lngNum > 180
    ) {
      return res.status(400).json({ success: false, message: 'Valid orderId, lat, and lng are required.' });
    }

    const order = store.getOrderById(orderId);
    if (!order || !order.delivery) {
      return res.status(404).json({ success: false, message: 'Active delivery not found for this order.' });
    }

    if (req.user.role !== 'admin' && order.driver_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You cannot update location for another driver’s delivery.'
      });
    }

    const delivery = store.updateDeliveryLocation(orderId, latNum, lngNum);
    emitToRoom(`order_${orderId}`, 'delivery:location_update', {
      orderId,
      lat: latNum,
      lng: lngNum,
      updatedAt: new Date().toISOString()
    });

    res.json({
      success: true,
      message: 'Location updated.',
      delivery
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const toggleDriverStatus = (req, res) => {
  try {
    const driverId = req.user.id;
    const { is_online } = req.body;

    const result = store.toggleDriverOnline(driverId, is_online);
    if (!result) {
      return res.status(404).json({ success: false, message: 'Driver profile not found.' });
    }
    if (result.error) {
      return res.status(403).json({ success: false, message: result.error });
    }

    const { driver } = result;
    res.json({
      success: true,
      message: `Driver status is now ${driver.is_online ? 'ONLINE' : 'OFFLINE'}.`,
      driver
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getDriverDashboard = (req, res) => {
  try {
    const driverId = req.user.id;
    const driver = store.getDriverById(driverId);

    if (!driver) {
      return res.status(404).json({
        success: false,
        message: 'No delivery partner profile is linked to this account.'
      });
    }

    const myOrders = store.getOrders({ driverId });
    const activeDeliveries = myOrders.filter((o) =>
      o.status === 'ready_for_pickup' || o.status === 'out_for_delivery'
    );
    const completedDeliveries = myOrders.filter((o) => o.status === 'delivered');
    const availableOrders =
      driver.is_approved && driver.is_online ? store.getAvailableDeliveryOrders() : [];

    res.json({
      success: true,
      driver,
      activeDeliveries,
      completedDeliveries,
      availableOrders
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
