import { store } from '../data/store.js';

export const getAllRestaurants = (req, res) => {
  try {
    const { cuisine, search, onlyOpen, onlyVeg } = req.query;
    const restaurants = store.getRestaurants({
      cuisine,
      search,
      onlyOpen: onlyOpen === 'true',
      onlyVeg: onlyVeg === 'true'
    });
    res.json({ success: true, count: restaurants.length, restaurants });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getDishes = (req, res) => {
  try {
    const { cuisine, category, search, onlyVeg, onlyOpen } = req.query;
    const dishes = store.getDishes({
      category: category || cuisine,
      search,
      onlyVeg: onlyVeg === 'true',
      onlyOpen: onlyOpen === 'true'
    });
    res.json({ success: true, count: dishes.length, dishes });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getRestaurantById = (req, res) => {
  try {
    const { id } = req.params;
    const restaurant = store.getRestaurantById(id);

    if (!restaurant || !restaurant.is_approved) {
      return res.status(404).json({ success: false, message: 'Restaurant not found.' });
    }

    const menu = store.getMenuByRestaurantId(id);

    res.json({
      success: true,
      restaurant: {
        ...restaurant,
        menu
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getMyRestaurant = (req, res) => {
  try {
    const { restaurantId } = req.query;
    const { forbidden, restaurant } = store.getRestaurantForUser(req.user, restaurantId);

    if (forbidden) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You cannot access another restaurant dashboard.'
      });
    }

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'No restaurant profile is linked to this partner account.'
      });
    }

    const menu = store.getMenuByRestaurantId(restaurant.id);
    const activeOrders = store.getOrders({ restaurantId: restaurant.id });

    const allRestaurants = req.user.role === 'admin'
      ? store.restaurants.map((r) => ({
          id: r.id,
          name: r.name,
          cuisine: r.cuisine,
          address: r.address,
          rating: r.rating,
          is_approved: Boolean(r.is_approved)
        }))
      : [{
          id: restaurant.id,
          name: restaurant.name,
          cuisine: restaurant.cuisine,
          address: restaurant.address,
          rating: restaurant.rating,
          is_approved: Boolean(restaurant.is_approved)
        }];

    res.json({
      success: true,
      restaurant: {
        ...restaurant,
        menu,
        activeOrders
      },
      allRestaurants
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateRestaurant = (req, res) => {
  try {
    const { id } = req.params;
    const restaurant = store.getRestaurantById(id);
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found.' });
    }

    if (req.user.role !== 'admin' && !store.isRestaurantOwnedBy(id, req.user)) {
      return res.status(403).json({ success: false, message: 'Not authorized to edit this restaurant.' });
    }

    const allowedFields = ['name', 'cuisine', 'description', 'phone', 'address', 'delivery_fee', 'delivery_time_mins', 'image_url', 'min_order'];
    const safeUpdates = {};
    for (const key of allowedFields) {
      if (req.body[key] !== undefined) {
        if (key === 'delivery_fee' || key === 'delivery_time_mins' || key === 'min_order') {
          const num = Number(req.body[key]);
          if (!Number.isFinite(num) || num < 0) {
            return res.status(400).json({ success: false, message: `Invalid numeric value for ${key}.` });
          }
          safeUpdates[key] = num;
        } else {
          safeUpdates[key] = String(req.body[key]).trim();
        }
      }
    }

    const updated = store.updateRestaurant(id, safeUpdates);
    res.json({ success: true, message: 'Restaurant updated successfully.', restaurant: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const toggleOpenStatus = (req, res) => {
  try {
    const { id } = req.params;
    const restaurant = store.getRestaurantById(id);

    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found.' });
    }

    if (req.user.role !== 'admin' && !store.isRestaurantOwnedBy(id, req.user)) {
      return res.status(403).json({ success: false, message: 'Not authorized to change status for this restaurant.' });
    }

    if (!restaurant.is_approved && !restaurant.is_open) {
      return res.status(403).json({
        success: false,
        message: 'Restaurant is pending admin approval and cannot open for orders yet.'
      });
    }

    const updated = store.updateRestaurant(id, { is_open: !restaurant.is_open });
    res.json({
      success: true,
      message: `Restaurant is now ${updated.is_open ? 'OPEN' : 'CLOSED'}.`,
      is_open: updated.is_open
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
