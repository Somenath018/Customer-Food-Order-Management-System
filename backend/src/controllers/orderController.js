import { store } from '../data/store.js';
import { emitToRoom } from '../sockets/socketManager.js';
import { config } from '../config/config.js';

const SERVER_COUPONS = {
  FOODIE50: { discountPercent: 50, maxDiscount: 100, minOrder: 199 },
  TASTY30: { discountPercent: 30, maxDiscount: 150, minOrder: 299 },
  FREEDELIVERY: { freeDelivery: true, minOrder: 149 }
};

const VALID_TRANSITIONS = {
  placed: ['confirmed', 'cancelled'],
  confirmed: ['preparing', 'cancelled'],
  preparing: ['ready_for_pickup', 'cancelled'],
  ready_for_pickup: ['out_for_delivery'],
  out_for_delivery: ['delivered'],
  delivered: [],
  cancelled: []
};

export const createOrder = (req, res) => {
  try {
    const {
      restaurant_id,
      items,
      delivery_address,
      customer_phone,
      special_instructions,
      payment_method = 'card',
      card_number,
      upi_id,
      coupon_code
    } = req.body;

    if (req.user && req.user.is_restricted) {
      return res.status(403).json({
        success: false,
        message: 'Your customer account is currently restricted by platform administration. You cannot place orders.'
      });
    }

    if (!restaurant_id || !Array.isArray(items) || items.length === 0 || !delivery_address?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Restaurant ID, at least one menu item, and delivery address are required.'
      });
    }

    const validPaymentMethods = ['card', 'upi', 'netbanking', 'cod'];
    if (!validPaymentMethods.includes(payment_method)) {
      return res.status(400).json({
        success: false,
        message: `Invalid payment method. Allowed: ${validPaymentMethods.join(', ')}`
      });
    }

    const restaurant = store.getRestaurantById(restaurant_id);
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found.' });
    }
    if (!restaurant.is_approved) {
      return res.status(403).json({ success: false, message: 'This restaurant is pending platform approval and cannot accept orders.' });
    }
    if (!restaurant.is_open) {
      return res.status(400).json({ success: false, message: `${restaurant.name} is currently closed and not accepting orders.` });
    }

    let subtotal = 0;
    const validatedItems = [];

    for (const item of items) {
      const itemId = item?.menu_item_id || item?.id;
      const menuItem = itemId ? store.getMenuItemById(itemId) : null;
      if (!menuItem) {
        return res.status(400).json({ success: false, message: `Unknown menu item: ${itemId || 'missing ID'}.` });
      }
      if (menuItem.restaurant_id !== restaurant.id) {
        return res.status(400).json({
          success: false,
          message: `Item "${menuItem.name}" does not belong to ${restaurant.name}.`
        });
      }
      if (menuItem.is_available === false) {
        return res.status(400).json({
          success: false,
          message: `Item "${menuItem.name}" is currently out of stock.`
        });
      }

      const qty = Number(item.quantity);
      if (!Number.isInteger(qty) || qty < 1 || qty > 50) {
        return res.status(400).json({
          success: false,
          message: `Invalid quantity for "${menuItem.name}". Quantity must be an integer between 1 and 50.`
        });
      }

      const trustedPrice = Number(menuItem.price);
      subtotal += trustedPrice * qty;
      validatedItems.push({
        menu_item_id: menuItem.id,
        name: menuItem.name,
        price: trustedPrice,
        quantity: qty,
        special_notes: item.special_notes ? String(item.special_notes).slice(0, 300) : ''
      });
    }

    subtotal = Number(subtotal.toFixed(2));
    let deliveryFee = Number(restaurant.delivery_fee ?? config.deliveryFeeBase);
    let discount = 0;

    if (coupon_code && String(coupon_code).trim()) {
      const normalizedCode = String(coupon_code).trim().toUpperCase();
      const coupon = SERVER_COUPONS[normalizedCode];
      if (!coupon) {
        return res.status(400).json({ success: false, message: `Invalid coupon code "${normalizedCode}".` });
      }
      if (coupon.minOrder && subtotal < coupon.minOrder) {
        return res.status(400).json({
          success: false,
          message: `Coupon "${normalizedCode}" requires a minimum subtotal of ₹${coupon.minOrder}.`
        });
      }
      if (coupon.freeDelivery) {
        deliveryFee = 0;
      }
      if (coupon.discountPercent) {
        const calcDiscount = (subtotal * coupon.discountPercent) / 100;
        discount = Number(Math.min(calcDiscount, coupon.maxDiscount || calcDiscount).toFixed(2));
      }
    }

    const tax = Number((subtotal * config.taxRate).toFixed(2));
    const total = Number(Math.max(0, subtotal + deliveryFee + tax - discount).toFixed(2));

    const cleanCardDigits = card_number ? String(card_number).replace(/\D/g, '') : '';
    const order = store.createOrder({
      customer: req.user,
      restaurant,
      items: validatedItems,
      subtotal,
      deliveryFee,
      tax,
      discount,
      total,
      deliveryAddress: delivery_address.trim(),
      customerPhone: customer_phone?.trim() || '',
      specialInstructions: special_instructions ? String(special_instructions).slice(0, 500) : '',
      paymentInfo: {
        method: payment_method,
        cardLast4: payment_method === 'card' ? (cleanCardDigits.slice(-4) || '4242') : null,
        upiId: payment_method === 'upi' ? (upi_id?.trim() || null) : null
      }
    });

    emitToRoom(`restaurant_${restaurant.id}`, 'order:created', {
      message: `New Order #${order.id.slice(-4).toUpperCase()} received!`,
      order
    });
    emitToRoom('admin_room', 'order:created', { order });

    res.status(201).json({
      success: true,
      message: 'Order placed successfully! (Simulated payment status recorded)',
      order
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getOrders = (req, res) => {
  try {
    const { role, id } = req.user;
    const { status } = req.query;

    let orders = [];
    if (role === 'customer') {
      orders = store.getOrders({ customerId: id, status });
    } else if (role === 'restaurant') {
      const { restaurant } = store.getRestaurantForUser(req.user);
      orders = restaurant ? store.getOrders({ restaurantId: restaurant.id, status }) : [];
    } else if (role === 'driver') {
      orders = store.getOrders({ driverId: id, status });
    } else if (role === 'admin') {
      orders = store.getOrders({ status });
    }

    res.json({ success: true, count: orders.length, orders });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getOrderById = (req, res) => {
  try {
    const { id } = req.params;
    const order = store.getOrderById(id);

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    if (!store.canUserAccessOrder(id, req.user)) {
      return res.status(403).json({ success: false, message: 'Forbidden: You are not authorized to view this order.' });
    }

    res.json({ success: true, order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateOrderStatus = (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = Object.keys(VALID_TRANSITIONS);
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: `Invalid status. Valid values: ${validStatuses.join(', ')}` });
    }

    const order = store.getOrderById(id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    const user = req.user;
    if (user.role === 'customer') {
      if (order.customer_id !== user.id) {
        return res.status(403).json({ success: false, message: 'Forbidden: You can only cancel your own orders.' });
      }
      if (status !== 'cancelled' || order.status !== 'placed') {
        return res.status(403).json({ success: false, message: 'Customers can only cancel orders while in placed status.' });
      }
    } else if (user.role === 'restaurant') {
      if (!store.isRestaurantOwnedBy(order.restaurant_id, user)) {
        return res.status(403).json({ success: false, message: 'Forbidden: You cannot update orders for another restaurant.' });
      }
      const rest = store.getRestaurantById(order.restaurant_id);
      if (!rest || !rest.is_approved) {
        return res.status(403).json({ success: false, message: 'Restaurant must be approved before processing orders.' });
      }
      if (!['confirmed', 'preparing', 'ready_for_pickup', 'cancelled'].includes(status)) {
        return res.status(403).json({ success: false, message: 'Restaurants cannot transition orders to delivery stages.' });
      }
    } else if (user.role === 'driver') {
      if (order.driver_id !== user.id) {
        return res.status(403).json({ success: false, message: 'Forbidden: You can only update orders assigned to you.' });
      }
      if (!['out_for_delivery', 'delivered'].includes(status)) {
        return res.status(403).json({ success: false, message: 'Drivers can only transition assigned orders to out_for_delivery or delivered.' });
      }
    } else if (user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Forbidden.' });
    }

    const allowedNext = VALID_TRANSITIONS[order.status] || [];
    if (!allowedNext.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid state transition from "${order.status}" to "${status}".`
      });
    }

    const updatedOrder = store.updateOrderStatus(id, status);

    emitToRoom(`order_${id}`, 'order:status_changed', { order: updatedOrder, status });
    emitToRoom(`customer_${updatedOrder.customer_id}`, 'order:status_changed', { order: updatedOrder, status });
    emitToRoom(`restaurant_${updatedOrder.restaurant_id}`, 'order:status_changed', { order: updatedOrder, status });
    emitToRoom('admin_room', 'order:status_changed', { order: updatedOrder, status });

    if (status === 'ready_for_pickup') {
      emitToRoom('driver_pool', 'delivery:task_ready', {
        orderId: updatedOrder.id,
        restaurantName: updatedOrder.restaurant_name,
        restaurantAddress: updatedOrder.restaurant_address,
        dropoffAddress: updatedOrder.delivery_address,
        fee: updatedOrder.delivery_fee
      });
    }

    res.json({
      success: true,
      message: `Order status updated to ${status}.`,
      order: updatedOrder
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const addFeedback = (req, res) => {
  try {
    const { id } = req.params;
    const { rating, comment } = req.body;

    const order = store.getOrderById(id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    if (req.user.role !== 'admin' && order.customer_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Forbidden: Only the ordering customer can review this order.' });
    }

    if (order.status !== 'delivered') {
      return res.status(400).json({ success: false, message: 'Feedback can only be submitted after delivery.' });
    }

    const numericRating = Number(rating);
    if (!Number.isFinite(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ success: false, message: 'Rating must be between 1 and 5.' });
    }

    const updated = store.addOrderFeedback(id, {
      rating: numericRating,
      comment: comment ? String(comment).slice(0, 500) : ''
    });

    res.json({
      success: true,
      message: 'Feedback submitted successfully! Thank you.',
      order: updated
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
