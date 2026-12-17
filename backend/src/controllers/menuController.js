import { store } from '../data/store.js';

function verifyRestaurantAccess(req, res, restaurantId) {
  const restaurant = store.getRestaurantById(restaurantId);
  if (!restaurant) {
    res.status(404).json({ success: false, message: 'Restaurant not found.' });
    return null;
  }

  if (req.user.role !== 'admin' && !store.isRestaurantOwnedBy(restaurantId, req.user)) {
    res.status(403).json({ success: false, message: 'Forbidden: You do not own this restaurant.' });
    return null;
  }

  return restaurant;
}

export const getMenuByRestaurant = (req, res) => {
  try {
    const { restaurantId } = req.params;
    const { onlyAvailable } = req.query;

    const restaurant = store.getRestaurantById(restaurantId);
    if (!restaurant || !restaurant.is_approved) {
      return res.status(404).json({ success: false, message: 'Restaurant not found.' });
    }

    const items = store.getMenuByRestaurantId(restaurantId, onlyAvailable === 'true');
    res.json({ success: true, count: items.length, menu: items });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const addMenuItem = (req, res) => {
  try {
    const { restaurantId } = req.params;
    const restaurant = verifyRestaurantAccess(req, res, restaurantId);
    if (!restaurant) return;

    const { name, price, description, category, image_url, dietary, is_available, preparation_time_mins } = req.body;
    const numericPrice = Number(price);

    if (!name?.trim() || !Number.isFinite(numericPrice) || numericPrice <= 0) {
      return res.status(400).json({ success: false, message: 'Valid dish name and positive price are required.' });
    }

    const newItem = store.createMenuItem(restaurantId, {
      name: name.trim(),
      price: numericPrice,
      description: description?.trim() || '',
      category: category?.trim() || 'Main Course',
      image_url: image_url?.trim() || '',
      dietary: ['veg', 'non-veg', 'vegan', 'gluten-free'].includes(dietary) ? dietary : 'non-veg',
      is_available: is_available !== undefined ? Boolean(is_available) : true,
      preparation_time_mins: Number(preparation_time_mins) || 15
    });

    res.status(201).json({
      success: true,
      message: 'Menu item added successfully.',
      item: newItem
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateMenuItem = (req, res) => {
  try {
    const { restaurantId, itemId } = req.params;
    const restaurant = verifyRestaurantAccess(req, res, restaurantId);
    if (!restaurant) return;

    const existingItem = store.getMenuItemById(itemId);
    if (!existingItem) {
      return res.status(404).json({ success: false, message: 'Menu item not found.' });
    }
    if (existingItem.restaurant_id !== restaurantId) {
      return res.status(403).json({ success: false, message: 'Forbidden: Menu item does not belong to this restaurant.' });
    }

    const updates = {};
    if (req.body.name !== undefined && String(req.body.name).trim()) {
      updates.name = String(req.body.name).trim();
    }
    if (req.body.price !== undefined) {
      const numericPrice = Number(req.body.price);
      if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
        return res.status(400).json({ success: false, message: 'Price must be a positive number.' });
      }
      updates.price = numericPrice;
    }
    if (req.body.description !== undefined) updates.description = String(req.body.description).trim();
    if (req.body.category !== undefined) updates.category = String(req.body.category).trim();
    if (req.body.image_url !== undefined) updates.image_url = String(req.body.image_url).trim();
    if (req.body.dietary !== undefined && ['veg', 'non-veg', 'vegan', 'gluten-free'].includes(req.body.dietary)) {
      updates.dietary = req.body.dietary;
    }
    if (req.body.is_available !== undefined) updates.is_available = Boolean(req.body.is_available);
    if (req.body.preparation_time_mins !== undefined) {
      const prep = Number(req.body.preparation_time_mins);
      if (Number.isFinite(prep) && prep > 0) updates.preparation_time_mins = prep;
    }

    const updated = store.updateMenuItem(itemId, updates);
    res.json({
      success: true,
      message: 'Menu item updated successfully.',
      item: updated
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const toggleItemAvailability = (req, res) => {
  try {
    const { restaurantId, itemId } = req.params;
    const restaurant = verifyRestaurantAccess(req, res, restaurantId);
    if (!restaurant) return;

    const item = store.getMenuItemById(itemId);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Menu item not found.' });
    }
    if (item.restaurant_id !== restaurantId) {
      return res.status(403).json({ success: false, message: 'Forbidden: Menu item does not belong to this restaurant.' });
    }

    const updated = store.updateMenuItem(itemId, { is_available: item.is_available === false });
    res.json({
      success: true,
      message: `Dish is now ${updated.is_available ? 'Available' : 'Out of Stock'}.`,
      is_available: updated.is_available,
      item: updated
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteMenuItem = (req, res) => {
  try {
    const { restaurantId, itemId } = req.params;
    const restaurant = verifyRestaurantAccess(req, res, restaurantId);
    if (!restaurant) return;

    const item = store.getMenuItemById(itemId);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Menu item not found.' });
    }
    if (item.restaurant_id !== restaurantId) {
      return res.status(403).json({ success: false, message: 'Forbidden: Menu item does not belong to this restaurant.' });
    }

    store.deleteMenuItem(itemId);
    res.json({ success: true, message: 'Menu item deleted successfully.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
