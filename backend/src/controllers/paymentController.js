import { store } from '../data/store.js';
import { v4 as uuidv4 } from 'uuid';

export const processMockPayment = (req, res) => {
  try {
    const { order_id, amount, payment_method, card_number, upi_id, bank_name } = req.body;

    if (!payment_method) {
      return res.status(400).json({ success: false, message: 'Payment method is required.' });
    }

    const validMethods = ['card', 'upi', 'netbanking', 'cod'];
    if (!validMethods.includes(payment_method)) {
      return res.status(400).json({ success: false, message: `Invalid payment method. Allowed: ${validMethods.join(', ')}` });
    }

    let targetOrder = null;
    if (order_id) {
      targetOrder = store.getOrderById(order_id);
      if (!targetOrder) {
        return res.status(404).json({ success: false, message: 'Order not found.' });
      }
      if (req.user.role !== 'admin' && targetOrder.customer_id !== req.user.id) {
        return res.status(403).json({ success: false, message: 'Forbidden: You cannot pay for another user’s order.' });
      }
      if (targetOrder.status === 'cancelled') {
        return res.status(400).json({ success: false, message: 'Cannot process payment for a cancelled order.' });
      }
      if (targetOrder.payment?.payment_status === 'paid') {
        return res.status(409).json({ success: false, message: 'Order has already been paid.' });
      }
    }

    let cardLast4 = null;
    let upiHandle = null;

    if (payment_method === 'card') {
      const cleanCard = (card_number || '4242424242424242').replace(/\D/g, '');
      cardLast4 = cleanCard.slice(-4) || '4242';
    } else if (payment_method === 'upi') {
      upiHandle = upi_id?.trim() || `${req.user?.name?.toLowerCase().replace(/\s+/g, '') || 'user'}@okaxis`;
    }

    const transactionId = `TXN_SIM_${Math.floor(10000000 + Math.random() * 90000000)}`;
    const isPaid = payment_method !== 'cod';
    const authoritativeAmount = targetOrder ? Number(targetOrder.total) : Number(amount) || 0;

    if (!targetOrder && authoritativeAmount <= 0) {
      return res.status(400).json({ success: false, message: 'A valid positive payment amount or order_id is required.' });
    }

    const paymentRecord = {
      id: `pay_${uuidv4().slice(0, 8)}`,
      order_id: targetOrder ? targetOrder.id : null,
      transaction_id: transactionId,
      payment_method,
      payment_status: isPaid ? 'paid' : 'pending',
      amount: authoritativeAmount,
      card_last4: cardLast4,
      upi_id: upiHandle,
      bank_name: payment_method === 'netbanking' ? (bank_name || 'HDFC Bank') : null,
      paid_at: isPaid ? new Date().toISOString() : null,
      is_simulation: true,
      receipt_url: `/api/payments/receipt/${transactionId}`
    };

    if (targetOrder) {
      targetOrder.payment = paymentRecord;
      store.payments.push(paymentRecord);
    }

    res.json({
      success: true,
      is_simulation: true,
      message: isPaid
        ? 'Simulated mock payment recorded (no real funds charged).'
        : 'Simulated Cash on Delivery (COD) recorded.',
      payment: paymentRecord
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getPaymentReceipt = (req, res) => {
  try {
    const { identifier } = req.params;
    const order = store.orders.find((o) => o.id === identifier || o.payment?.transaction_id === identifier);

    if (!order || !order.payment) {
      return res.status(404).json({ success: false, message: 'Payment receipt not found.' });
    }

    if (!store.canUserAccessOrder(order.id, req.user)) {
      return res.status(403).json({ success: false, message: 'Forbidden: Not authorized to view this payment receipt.' });
    }

    res.json({
      success: true,
      receipt: {
        transaction_id: order.payment.transaction_id,
        order_id: order.id,
        restaurant_name: order.restaurant_name,
        customer_name: order.customer_name,
        items: order.items,
        amount: order.payment.amount,
        payment_method: order.payment.payment_method,
        payment_status: order.payment.payment_status,
        is_simulation: true,
        paid_at: order.payment.paid_at || 'Pending on delivery',
        card_last4: order.payment.card_last4,
        upi_id: order.payment.upi_id
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
