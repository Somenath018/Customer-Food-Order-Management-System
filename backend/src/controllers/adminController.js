import { store } from '../data/store.js';

export const getAdminOverview = (req, res) => {
  try {
    const stats = store.getAdminStats();
    res.json({
      success: true,
      stats
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const listAllCustomers = (req, res) => {
  try {
    const customers = store.getCustomers();
    res.json({
      success: true,
      count: customers.length,
      customers,
      users: customers
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const toggleCustomerRestriction = (req, res) => {
  try {
    const { id } = req.params;
    const updatedCustomer = store.toggleCustomerRestriction(id);

    if (!updatedCustomer) {
      return res.status(404).json({ success: false, message: 'Customer account not found.' });
    }

    res.json({
      success: true,
      message: `Customer account is now ${updatedCustomer.is_restricted ? 'RESTRICTED' : 'ACTIVE'}.`,
      customer: updatedCustomer
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const listAllDriversAdmin = (req, res) => {
  try {
    const drivers = store.getAllDrivers();
    res.json({
      success: true,
      count: drivers.length,
      drivers
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const addDeliveryPartnerAdmin = (req, res) => {
  try {
    const { name, email, password, phone, vehicle_type } = req.body;
    const result = store.addDriver({ name, email, password, phone, vehicle_type });

    res.status(201).json({
      success: true,
      message: 'Delivery partner registered successfully.',
      driver: result.driver,
      user: result.user
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const approveDeliveryPartnerAdmin = (req, res) => {
  try {
    const { id } = req.params;
    const existing = store.getDriverById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Delivery partner not found.' });
    }

    const nextApproved = req.body?.is_approved !== undefined ? Boolean(req.body.is_approved) : !existing.is_approved;
    const driver = store.approveDriver(id, nextApproved);

    res.json({
      success: true,
      message: `Delivery partner ${driver.name} is now ${driver.is_approved ? 'APPROVED' : 'PENDING'}.`,
      driver
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteDeliveryPartnerAdmin = (req, res) => {
  try {
    const { id } = req.params;
    const deleted = store.deleteDriver(id);

    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Delivery partner not found.' });
    }

    res.json({
      success: true,
      message: 'Delivery partner deleted successfully.'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const listAllRestaurantsAdmin = (req, res) => {
  try {
    const restaurants = store.getAllRestaurantsAdmin();
    res.json({
      success: true,
      count: restaurants.length,
      restaurants
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const approveRestaurantAdmin = (req, res) => {
  try {
    const { id } = req.params;
    const existing = store.getRestaurantById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Restaurant not found.' });
    }

    const nextApproved = req.body?.is_approved !== undefined ? Boolean(req.body.is_approved) : !existing.is_approved;
    const restaurant = store.approveRestaurant(id, nextApproved);

    res.json({
      success: true,
      message: `${restaurant.name} is now ${restaurant.is_approved ? 'APPROVED' : 'PENDING'}.`,
      restaurant
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
