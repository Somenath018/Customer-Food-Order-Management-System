import { initialUsers, initialRestaurants, initialMenuItems, initialOrders, initialDrivers } from '../config/seedData.js';
import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcryptjs';

export const CATEGORY_KEYWORD_MAP = {
  biryani: {
    categories: ['biryani', 'rice & biryani', 'dum biryani'],
    keywords: ['biryani', 'dum biryani', 'hyderabadi', 'lucknowi', 'pulao']
  },
  pizza: {
    categories: ['pizza', 'pizzas', 'italian'],
    keywords: ['pizza', 'pizzas', 'calzone', 'fettuccine', 'woodfire', 'woodfired']
  },
  burgers: {
    categories: ['burgers', 'burger', 'american'],
    keywords: ['burger', 'burgers', 'smash burger', 'cheeseburger', 'cheddar fries']
  },
  'north indian': {
    categories: ['north indian', 'curries', 'tandoor', 'mughlai', 'punjabi'],
    keywords: ['butter chicken', 'dal makhani', 'paneer tikka', 'tandoori', 'naan', 'kulcha', 'mughlai']
  },
  chinese: {
    categories: ['chinese', 'asian', 'noodles', 'ramen', 'dimsums'],
    keywords: ['noodles', 'hakka noodles', 'dimsum', 'dimsums', 'momos', 'fried rice', 'manchurian', 'ramen', 'kung pao', 'schezwan', 'gyoza']
  },
  rolls: {
    categories: ['rolls', 'rolls & wraps', 'wraps'],
    keywords: ['kathi roll', 'frankie', 'shawarma', 'wrap', 'kebab roll', 'tikka roll']
  },
  'rolls & wraps': {
    categories: ['rolls', 'rolls & wraps', 'wraps'],
    keywords: ['kathi roll', 'frankie', 'shawarma', 'wrap', 'kebab roll', 'tikka roll']
  },
  desserts: {
    categories: ['desserts', 'dessert', 'bakery', 'sweets'],
    keywords: ['tiramisu', 'cheesecake', 'brownie', 'sundae', 'gulab jamun', 'waffle', 'ice cream', 'pastry', 'rabdi']
  },
  healthy: {
    categories: ['healthy', 'healthy bowls', 'salads'],
    keywords: ['quinoa', 'power bowl', 'salad bowl', 'protein bowl', 'detox juice', 'green glow', 'healthy bowl', 'hummus bowl']
  },
  'healthy bowls': {
    categories: ['healthy', 'healthy bowls', 'salads'],
    keywords: ['quinoa', 'power bowl', 'salad bowl', 'protein bowl', 'detox juice', 'green glow', 'healthy bowl', 'hummus bowl']
  },
  beverages: {
    categories: ['beverages', 'beverage', 'shakes', 'chai', 'coffee'],
    keywords: ['chai', 'masala chai', 'milkshake', 'thickshake', 'frappe', 'filter kaapi', 'smoothie', 'bun maska']
  },
  'shakes & chai': {
    categories: ['beverages', 'beverage', 'shakes', 'chai', 'coffee'],
    keywords: ['chai', 'masala chai', 'milkshake', 'thickshake', 'frappe', 'filter kaapi', 'smoothie', 'bun maska']
  }
};

function normalizeSearchTokens(search) {
  if (!search || typeof search !== 'string') return { query: '', tokens: [] };
  const query = search
    .toLowerCase()
    .trim()
    .replace(/\bnon[\s-]+veg\b/g, 'non-veg')
    .replace(/\bnonveg\b/g, 'non-veg')
    .replace(/\s+/g, ' ');
  if (!query) return { query: '', tokens: [] };
  return { query, tokens: query.split(' ').filter(Boolean) };
}

function tokenMatchesItem(token, fields, dietary = null) {
  const text = fields.filter(Boolean).join(' ').toLowerCase();
  if (token === 'veg' || token === 'veggie' || token === 'vegetarian') {
    const cleaned = text.replace(/\bnon[\s-]*veg\b/g, ' ');
    return (
      dietary === 'veg' ||
      dietary === 'vegan' ||
      /(^|[^a-z])(veg|veggie|vegetarian)\b/.test(cleaned)
    );
  }
  if (token === 'non-veg') {
    return dietary === 'non-veg' || /\bnon[\s-]*veg\b/.test(text);
  }
  return text.includes(token);
}

function scoreRestaurantSearch(restaurant, restMenu, query, tokens) {
  const nameLower = (restaurant.name || '').toLowerCase();
  const cuisineLower = (restaurant.cuisine || '').toLowerCase();
  const descLower = (restaurant.description || '').toLowerCase();
  const addrLower = (restaurant.address || '').toLowerCase();

  let score = 0;
  if (nameLower === query) score += 150;
  else if (nameLower.startsWith(query)) score += 100;
  else if (nameLower.includes(query)) score += 75;

  if (cuisineLower.includes(query)) score += 50;

  for (const t of tokens) {
    if (nameLower.includes(t)) score += 25;
    if (cuisineLower.includes(t)) score += 18;
    if (addrLower.includes(t)) score += 10;
    if (descLower.includes(t)) score += 6;
  }

  let matchingDishCount = 0;
  let exactDishNameHit = false;
  for (const m of restMenu) {
    const dishName = (m.name || '').toLowerCase();
    if (dishName.includes(query)) exactDishNameHit = true;
    const fields = [m.name, m.description, m.category, restaurant.name, restaurant.cuisine, restaurant.address];
    if (tokens.every(t => tokenMatchesItem(t, fields, m.dietary))) {
      matchingDishCount += 1;
    }
  }

  if (exactDishNameHit) score += 30;
  score += Math.min(matchingDishCount, 5) * 10;
  if (restaurant.is_open) score += 2;

  return score;
}

function scoreDishSearch(dish, restaurant, query, tokens) {
  const nameLower = (dish.name || '').toLowerCase();
  const catLower = (dish.category || '').toLowerCase();
  const descLower = (dish.description || '').toLowerCase();
  const restNameLower = (restaurant?.name || '').toLowerCase();

  let score = 0;
  if (nameLower === query) score += 120;
  else if (nameLower.startsWith(query)) score += 80;
  else if (nameLower.includes(query)) score += 60;

  for (const t of tokens) {
    if (nameLower.includes(t)) score += 20;
    if (catLower.includes(t)) score += 12;
    if (descLower.includes(t)) score += 6;
    if (restNameLower.includes(t)) score += 8;
  }

  if (restaurant?.is_open) score += 2;
  return score;
}

class DataStore {
  constructor() {
    this.reset();
  }

  reset() {
    this.users = JSON.parse(JSON.stringify(initialUsers));
    this.restaurants = JSON.parse(JSON.stringify(initialRestaurants));
    this.menuItems = JSON.parse(JSON.stringify(initialMenuItems));
    this.orders = JSON.parse(JSON.stringify(initialOrders));
    this.drivers = JSON.parse(JSON.stringify(initialDrivers));
    this.payments = this.orders.map(o => o.payment).filter(Boolean);
  }

  // --- Users ---
  findUserById(id) {
    return this.users.find(u => u.id === id) || null;
  }

  findUserByEmail(email) {
    return this.users.find(u => u.email.toLowerCase() === email.toLowerCase()) || null;
  }

  createUser(userData) {
    const newUser = {
      id: `user_${uuidv4().slice(0, 8)}`,
      name: userData.name,
      email: userData.email.toLowerCase().trim(),
      password_hash: userData.password_hash,
      role: userData.role || 'customer',
      phone: userData.phone || '',
      address: userData.address || '',
      avatar_url: userData.avatar_url || `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80`,
      created_at: new Date().toISOString()
    };
    this.users.push(newUser);

    // If driver role, also register an isolated driver record
    if (newUser.role === 'driver') {
      this.drivers.push({
        id: newUser.id,
        name: newUser.name,
        phone: newUser.phone,
        address: newUser.address || 'Assigned Delivery Zone',
        vehicle_type: userData.vehicle_type || 'Two-Wheeler',
        is_online: false,
        is_approved: userData.is_approved !== undefined ? Boolean(userData.is_approved) : false,
        rating: userData.rating !== undefined ? userData.rating : null,
        current_lat: 12.9345,
        current_lng: 77.6205,
        total_deliveries: 0,
        today_earnings: 0,
        cod_cash_in_hand: 0
      });
    }

    return newUser;
  }

  registerRestaurantPartner({
    ownerName,
    email,
    passwordHash,
    phone,
    restaurantName,
    cuisine,
    address,
    description,
    deliveryFee = 29,
    deliveryTimeMins = 30,
    managerPin
  }) {
    const ownerId = `user_rest_${uuidv4().slice(0, 8)}`;
    const restId = `rest_${uuidv4().slice(0, 8)}`;
    const now = new Date().toISOString();

    const newUser = {
      id: ownerId,
      name: ownerName,
      email: email.toLowerCase().trim(),
      password_hash: passwordHash,
      role: 'restaurant',
      phone: phone || '',
      address: address || '',
      restaurant_id: restId,
      avatar_url: 'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?w=150&auto=format&fit=crop&q=80',
      created_at: now
    };

    const newRestaurant = {
      id: restId,
      owner_id: ownerId,
      manager_pin: managerPin || String(Math.floor(1000 + Math.random() * 9000)),
      name: restaurantName,
      description: description || '',
      cuisine: cuisine || 'Multi-Cuisine',
      image_url: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&auto=format&fit=crop&q=80',
      address,
      phone: phone || '',
      rating: 5.0,
      delivery_time_mins: Number(deliveryTimeMins) || 30,
      delivery_fee: Number.isFinite(Number(deliveryFee)) ? Number(deliveryFee) : 29,
      min_order: 149,
      is_open: false,
      is_approved: false,
      lat: 12.9716,
      lng: 77.5946,
      created_at: now
    };

    this.users.push(newUser);
    this.restaurants.push(newRestaurant);

    return { user: newUser, restaurant: newRestaurant };
  }

  registerDriverPartner({
    name,
    email,
    passwordHash,
    phone,
    vehicleType,
    address
  }) {
    const driverId = `user_driver_${uuidv4().slice(0, 8)}`;
    const now = new Date().toISOString();

    const newUser = {
      id: driverId,
      name,
      email: email.toLowerCase().trim(),
      password_hash: passwordHash,
      role: 'driver',
      phone: phone || '',
      address: address || 'Assigned Delivery Zone',
      vehicle_type: vehicleType || 'Two-Wheeler',
      avatar_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
      created_at: now
    };

    const newDriver = {
      id: driverId,
      name,
      phone: phone || '',
      address: address || 'Assigned Delivery Zone',
      vehicle_type: vehicleType || 'Two-Wheeler',
      is_online: false,
      is_approved: false,
      rating: null,
      current_lat: 12.9345,
      current_lng: 77.6205,
      total_deliveries: 0,
      today_earnings: 0,
      cod_cash_in_hand: 0,
      created_at: now
    };

    this.users.push(newUser);
    this.drivers.push(newDriver);

    return { user: newUser, driver: newDriver };
  }

  getAllUsers() {
    return this.users.map(({ password_hash, ...u }) => u);
  }

  updateUser(id, updates) {
    const idx = this.users.findIndex(u => u.id === id);
    if (idx === -1) return null;
    
    // Don't accidentally overwrite id or password_hash via general profile update
    const { id: _, password_hash: __, ...safeUpdates } = updates;
    this.users[idx] = { ...this.users[idx], ...safeUpdates };

    // If driver, sync driver profile as well
    const drvIdx = this.drivers.findIndex(d => d.id === id);
    if (drvIdx !== -1) {
      if (safeUpdates.name) this.drivers[drvIdx].name = safeUpdates.name;
      if (safeUpdates.phone !== undefined) this.drivers[drvIdx].phone = safeUpdates.phone;
      if (safeUpdates.vehicle_type) this.drivers[drvIdx].vehicle_type = safeUpdates.vehicle_type;
      if (safeUpdates.address !== undefined) this.drivers[drvIdx].address = safeUpdates.address;
    }

    const { password_hash, ...safeUser } = this.users[idx];
    return safeUser;
  }

  // --- Restaurants ---
  getRestaurants({ cuisine, search, onlyOpen = false, onlyVeg = false } = {}) {
    let list = this.restaurants.filter(r => r.is_approved);

    if (cuisine && cuisine !== 'All') {
      const qLower = cuisine.toLowerCase().trim();
      const rule = CATEGORY_KEYWORD_MAP[qLower] || {
        categories: [qLower],
        keywords: [qLower]
      };

      list = list.filter(r => {
        const restCuisine = (r.cuisine || '').toLowerCase();
        const restName = (r.name || '').toLowerCase();

        // 1. Check restaurant cuisine or name
        if (restCuisine.includes(qLower) || restName.includes(qLower)) return true;
        if (rule.categories && rule.categories.some(c => restCuisine.includes(c))) return true;
        if (rule.keywords && rule.keywords.some(kw => {
          const regex = new RegExp(`(^|[^a-zA-Z0-9])${kw}([^a-zA-Z0-9]|$)`, 'i');
          return regex.test(restCuisine) || regex.test(restName);
        })) return true;

        // 2. Check menu items
        const restMenu = this.menuItems.filter(m => m.restaurant_id === r.id);
        return restMenu.some(m => {
          const itemCat = (m.category || '').toLowerCase().trim();
          if (itemCat === qLower) return true;
          if (rule.categories && rule.categories.some(c => itemCat === c || itemCat.includes(c))) return true;
          if (rule.keywords) {
            const itemName = (m.name || '').toLowerCase();
            const itemDesc = (m.description || '').toLowerCase();
            return rule.keywords.some(kw => {
              const regex = new RegExp(`(^|[^a-zA-Z0-9])${kw}([^a-zA-Z0-9]|$)`, 'i');
              return regex.test(itemName) || regex.test(itemDesc);
            });
          }
          return false;
        });
      });
    }

    if (onlyVeg) {
      list = list.filter(r => {
        const restMenu = this.menuItems.filter(m => m.restaurant_id === r.id);
        return restMenu.length > 0 && restMenu.every(m => m.dietary === 'veg' || m.dietary === 'vegan');
      });
    }

    if (onlyOpen) {
      list = list.filter(r => r.is_open);
    }

    const { query, tokens } = normalizeSearchTokens(search);
    if (tokens.length > 0) {
      list = list
        .filter(r => {
          const restFields = [r.name, r.cuisine, r.description, r.address];
          const restMenu = this.menuItems.filter(m => m.restaurant_id === r.id);
          const restIsPureVeg = restMenu.length > 0 && restMenu.every(m => m.dietary === 'veg' || m.dietary === 'vegan');
          if (tokens.every(t => tokenMatchesItem(t, restFields, restIsPureVeg ? 'veg' : null))) {
            return true;
          }
          return restMenu.some(m => {
            const dishFields = [m.name, m.description, m.category, r.name, r.cuisine, r.address];
            return tokens.every(t => tokenMatchesItem(t, dishFields, m.dietary));
          });
        })
        .sort((a, b) => {
          const menuA = this.menuItems.filter(m => m.restaurant_id === a.id);
          const menuB = this.menuItems.filter(m => m.restaurant_id === b.id);
          return scoreRestaurantSearch(b, menuB, query, tokens) - scoreRestaurantSearch(a, menuA, query, tokens);
        });
    }

    return list;
  }

  getDishes({ category, cuisine, search, onlyVeg = false, onlyOpen = false } = {}) {
    const targetCat = category || cuisine;
    let list = this.menuItems.filter(m => {
      const rest = this.getRestaurantById(m.restaurant_id);
      return rest && rest.is_approved;
    });

    if (targetCat && targetCat !== 'All') {
      const qLower = targetCat.toLowerCase().trim();
      const rule = CATEGORY_KEYWORD_MAP[qLower] || {
        categories: [qLower],
        keywords: [qLower]
      };

      list = list.filter(m => {
        const itemCat = (m.category || '').toLowerCase().trim();
        if (itemCat === qLower) return true;
        if (rule.categories && rule.categories.some(c => itemCat === c || itemCat.includes(c))) return true;
        if (rule.keywords) {
          const itemName = (m.name || '').toLowerCase();
          const itemDesc = (m.description || '').toLowerCase();
          return rule.keywords.some(kw => {
            const regex = new RegExp(`(^|[^a-zA-Z0-9])${kw}([^a-zA-Z0-9]|$)`, 'i');
            return regex.test(itemName) || regex.test(itemDesc);
          });
        }
        return false;
      });
    }

    if (onlyVeg) {
      list = list.filter(m => m.dietary === 'veg' || m.dietary === 'vegan');
    }

    if (onlyOpen) {
      list = list.filter(m => {
        const rest = this.getRestaurantById(m.restaurant_id);
        return rest ? rest.is_open : false;
      });
    }

    const { query, tokens } = normalizeSearchTokens(search);
    if (tokens.length > 0) {
      list = list
        .filter(m => {
          const rest = this.getRestaurantById(m.restaurant_id);
          const fields = [m.name, m.description, m.category, rest?.name, rest?.cuisine, rest?.address];
          return tokens.every(t => tokenMatchesItem(t, fields, m.dietary));
        })
        .sort((a, b) => {
          const restA = this.getRestaurantById(a.restaurant_id);
          const restB = this.getRestaurantById(b.restaurant_id);
          return scoreDishSearch(b, restB, query, tokens) - scoreDishSearch(a, restA, query, tokens);
        });
    }

    return list.map(m => {
      const rest = this.getRestaurantById(m.restaurant_id);
      return {
        ...m,
        restaurant_name: rest ? rest.name : 'Verified Kitchen',
        restaurant_rating: rest ? rest.rating : 4.5,
        delivery_time_mins: rest ? rest.delivery_time_mins : 25,
        delivery_fee: rest ? rest.delivery_fee : 29,
        restaurant_is_open: rest ? rest.is_open : true
      };
    });
  }

  getRestaurantById(id) {
    return this.restaurants.find(r => r.id === id) || null;
  }

  getRestaurantByOwnerId(ownerId) {
    return this.restaurants.find(r => r.owner_id === ownerId) || null;
  }

  isRestaurantOwnedBy(restaurantId, user) {
    if (!restaurantId || !user) return false;
    const rest = this.getRestaurantById(restaurantId);
    if (!rest) return false;
    return rest.owner_id === user.id || user.restaurant_id === rest.id;
  }

  getRestaurantForUser(user, requestedRestaurantId = null) {
    if (!user) return { forbidden: true, restaurant: null };
    if (user.role === 'admin') {
      const rest = requestedRestaurantId
        ? this.getRestaurantById(requestedRestaurantId)
        : (this.restaurants[0] || null);
      return { forbidden: false, restaurant: rest };
    }
    if (user.role !== 'restaurant') {
      return { forbidden: true, restaurant: null };
    }

    const ownRest =
      (user.restaurant_id ? this.getRestaurantById(user.restaurant_id) : null) ||
      this.getRestaurantByOwnerId(user.id);

    if (!ownRest) {
      return { forbidden: false, restaurant: null };
    }
    if (requestedRestaurantId && requestedRestaurantId !== ownRest.id) {
      return { forbidden: true, restaurant: null };
    }
    return { forbidden: false, restaurant: ownRest };
  }

  canUserAccessOrder(orderId, user) {
    const order = this.getOrderById(orderId);
    if (!order || !user) return false;
    if (user.role === 'admin') return true;
    if (user.role === 'customer') return order.customer_id === user.id;
    if (user.role === 'restaurant') return this.isRestaurantOwnedBy(order.restaurant_id, user);
    if (user.role === 'driver') return order.driver_id === user.id;
    return false;
  }

  approveRestaurant(restaurantId, isApproved) {
    const idx = this.restaurants.findIndex(r => r.id === restaurantId);
    if (idx === -1) return null;
    const approved = Boolean(isApproved);
    this.restaurants[idx] = {
      ...this.restaurants[idx],
      is_approved: approved,
      is_open: approved ? this.restaurants[idx].is_open : false
    };
    return this.restaurants[idx];
  }

  getAllRestaurantsAdmin() {
    return this.restaurants.map((r) => {
      const owner = this.findUserById(r.owner_id);
      const orderCount = this.orders.filter(o => o.restaurant_id === r.id).length;
      const menuCount = this.menuItems.filter(m => m.restaurant_id === r.id).length;
      return {
        id: r.id,
        name: r.name,
        cuisine: r.cuisine,
        address: r.address,
        phone: r.phone,
        rating: r.rating,
        is_open: r.is_open,
        is_approved: Boolean(r.is_approved),
        owner_id: r.owner_id,
        owner_name: owner?.name || 'Partner Manager',
        owner_email: owner?.email || '',
        menu_count: menuCount,
        order_count: orderCount,
        created_at: r.created_at || null
      };
    });
  }

  createRestaurant(data) {
    const newRest = {
      id: `rest_${uuidv4().slice(0, 8)}`,
      owner_id: data.owner_id,
      name: data.name,
      description: data.description || '',
      cuisine: data.cuisine || 'Multi-Cuisine',
      image_url: data.image_url || 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&auto=format&fit=crop&q=80',
      address: data.address,
      phone: data.phone || '',
      rating: 5.0,
      delivery_time_mins: data.delivery_time_mins || 30,
      delivery_fee: Number(data.delivery_fee) || 2.99,
      min_order: Number(data.min_order) || 10.00,
      is_open: true,
      is_approved: data.is_approved !== undefined ? data.is_approved : true,
      lat: data.lat || 40.7128,
      lng: data.lng || -74.0060,
      created_at: new Date().toISOString()
    };
    this.restaurants.push(newRest);
    return newRest;
  }

  updateRestaurant(id, updates) {
    const idx = this.restaurants.findIndex(r => r.id === id);
    if (idx === -1) return null;
    this.restaurants[idx] = { ...this.restaurants[idx], ...updates };
    return this.restaurants[idx];
  }

  deleteRestaurant(id) {
    const idx = this.restaurants.findIndex(r => r.id === id);
    if (idx === -1) return false;
    this.restaurants.splice(idx, 1);
    this.menuItems = this.menuItems.filter(m => m.restaurant_id !== id);
    return true;
  }

  // --- Menu Items ---
  getMenuByRestaurantId(restaurantId, onlyAvailable = false) {
    let items = this.menuItems.filter(m => m.restaurant_id === restaurantId);
    if (onlyAvailable) {
      items = items.filter(m => m.is_available);
    }
    return items;
  }

  getMenuItemById(itemId) {
    return this.menuItems.find(m => m.id === itemId) || null;
  }

  createMenuItem(restaurantId, data) {
    const newItem = {
      id: `menu_${uuidv4().slice(0, 8)}`,
      restaurant_id: restaurantId,
      name: data.name,
      description: data.description || '',
      price: Number(data.price),
      category: data.category || 'Main Course',
      image_url: data.image_url || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&auto=format&fit=crop&q=80',
      is_available: data.is_available !== undefined ? data.is_available : true,
      dietary: data.dietary || 'non-veg',
      preparation_time_mins: data.preparation_time_mins || 15,
      created_at: new Date().toISOString()
    };
    this.menuItems.push(newItem);
    return newItem;
  }

  updateMenuItem(itemId, updates) {
    const idx = this.menuItems.findIndex(m => m.id === itemId);
    if (idx === -1) return null;
    this.menuItems[idx] = { ...this.menuItems[idx], ...updates };
    return this.menuItems[idx];
  }

  deleteMenuItem(itemId) {
    const idx = this.menuItems.findIndex(m => m.id === itemId);
    if (idx === -1) return false;
    this.menuItems.splice(idx, 1);
    return true;
  }

  // --- Orders ---
  createOrder({ customer, restaurant, items, subtotal, deliveryFee, tax, discount, total, deliveryAddress, customerPhone, specialInstructions, paymentInfo }) {
    const orderId = `ord_${uuidv4().slice(0, 8)}`;
    const now = new Date().toISOString();

    const newPayment = {
      id: `pay_${uuidv4().slice(0, 8)}`,
      order_id: orderId,
      transaction_id: `TXN_MOCK_${Math.floor(10000000 + Math.random() * 90000000)}`,
      payment_method: paymentInfo?.method || 'card',
      payment_status: paymentInfo?.method === 'cod' ? 'pending' : 'paid',
      amount: total,
      card_last4: paymentInfo?.cardLast4 || (paymentInfo?.method === 'card' ? '4242' : null),
      upi_id: paymentInfo?.upiId || null,
      paid_at: paymentInfo?.method === 'cod' ? null : now
    };

    const newOrder = {
      id: orderId,
      customer_id: customer.id,
      customer_name: customer.name,
      customer_phone: customerPhone || customer.phone || '',
      restaurant_id: restaurant.id,
      restaurant_name: restaurant.name,
      restaurant_address: restaurant.address,
      status: 'placed',
      subtotal: Number(subtotal),
      delivery_fee: Number(deliveryFee),
      tax: Number(tax),
      discount: Number(discount || 0),
      total: Number(total),
      delivery_address: deliveryAddress,
      special_instructions: specialInstructions || '',
      driver_id: null,
      driver_name: null,
      items: items.map(item => ({
        id: `item_${uuidv4().slice(0, 6)}`,
        menu_item_id: item.menu_item_id || item.id,
        name: item.name,
        price: Number(item.price),
        quantity: Number(item.quantity),
        special_notes: item.special_notes || ''
      })),
      payment: newPayment,
      delivery: null,
      placed_at: now,
      confirmed_at: null,
      preparing_at: null,
      ready_at: null,
      out_for_delivery_at: null,
      delivered_at: null,
      cancelled_at: null
    };

    this.orders.unshift(newOrder);
    this.payments.push(newPayment);
    return newOrder;
  }

  getOrderById(id) {
    return this.orders.find(o => o.id === id) || null;
  }

  getOrders({ customerId, restaurantId, driverId, status } = {}) {
    let list = [...this.orders];
    if (customerId) list = list.filter(o => o.customer_id === customerId);
    if (restaurantId) list = list.filter(o => o.restaurant_id === restaurantId);
    if (driverId) list = list.filter(o => o.driver_id === driverId);
    if (status) list = list.filter(o => o.status === status);
    return list;
  }

  updateOrderStatus(orderId, status) {
    const order = this.getOrderById(orderId);
    if (!order) return null;

    const now = new Date().toISOString();
    order.status = status;

    if (status === 'confirmed') order.confirmed_at = now;
    if (status === 'preparing') order.preparing_at = now;
    if (status === 'ready_for_pickup') {
      order.ready_at = now;
    }
    if (status === 'out_for_delivery') {
      order.out_for_delivery_at = now;
      if (order.delivery) {
        order.delivery.delivery_status = 'on_the_way';
      }
    }
    if (status === 'delivered') {
      order.delivered_at = now;
      if (order.payment && order.payment.payment_method === 'cod') {
        order.payment.payment_status = 'paid';
        order.payment.paid_at = now;
      }
      if (order.delivery) {
        order.delivery.delivery_status = 'delivered';
        order.delivery.delivered_at = now;
      }
      // Update driver completed deliveries, earnings, and COD cash tracking
      if (order.driver_id) {
        const drv = this.drivers.find(d => d.id === order.driver_id);
        if (drv) {
          drv.total_deliveries = (drv.total_deliveries || 0) + 1;
          drv.today_earnings = Number(((drv.today_earnings || 0) + (Number(order.delivery_fee) || 0)).toFixed(2));
          if (order.payment && order.payment.payment_method === 'cod') {
            drv.cod_cash_in_hand = Number(((drv.cod_cash_in_hand || 0) + (Number(order.total) || 0)).toFixed(2));
          }
        }
      }
    }
    if (status === 'cancelled') order.cancelled_at = now;

    return order;
  }

  addOrderFeedback(orderId, { rating, comment }) {
    const order = this.getOrderById(orderId);
    if (!order) return null;

    order.feedback = {
      rating: Number(rating) || 5,
      comment: comment || '',
      created_at: new Date().toISOString()
    };

    // Recalculate restaurant average rating
    const rest = this.getRestaurantById(order.restaurant_id);
    if (rest) {
      const ratedOrders = this.orders.filter(o => o.restaurant_id === rest.id && o.feedback?.rating);
      if (ratedOrders.length > 0) {
        const avg = ratedOrders.reduce((sum, o) => sum + o.feedback.rating, 0) / ratedOrders.length;
        rest.rating = Number(avg.toFixed(1));
      }
    }

    return order;
  }

  // --- Deliveries ---
  getAvailableDeliveryOrders() {
    return this.orders.filter(o => o.status === 'ready_for_pickup' && !o.driver_id);
  }

  assignDriverToOrder(orderId, driverId) {
    const order = this.getOrderById(orderId);
    if (!order) return { error: 'Order not found.', status: 404 };
    if (order.status !== 'ready_for_pickup') {
      return { error: 'Order is not ready for pickup.', status: 400 };
    }
    if (order.driver_id) {
      return { error: 'Order has already been accepted by another driver.', status: 409 };
    }

    const driver = this.drivers.find(d => d.id === driverId);
    if (!driver) return { error: 'Driver profile not found.', status: 404 };
    if (!driver.is_approved) {
      return { error: 'Your delivery partner account is pending admin approval.', status: 403 };
    }
    if (!driver.is_online) {
      return { error: 'Go On Duty before accepting delivery tasks.', status: 400 };
    }

    order.driver_id = driver.id;
    order.driver_name = driver.name;

    const rest = this.getRestaurantById(order.restaurant_id);

    order.delivery = {
      id: `del_${uuidv4().slice(0, 8)}`,
      order_id: order.id,
      driver_id: driver.id,
      driver_name: driver.name,
      driver_phone: driver.phone,
      delivery_status: 'accepted',
      pickup_address: rest?.address || order.restaurant_address || 'Restaurant',
      dropoff_address: order.delivery_address,
      current_lat: driver.current_lat || 12.9345,
      current_lng: driver.current_lng || 77.6205,
      estimated_arrival_mins: 15,
      assigned_at: new Date().toISOString()
    };

    return { order };
  }

  updateDeliveryLocation(orderId, lat, lng) {
    const order = this.getOrderById(orderId);
    if (!order || !order.delivery) return null;

    order.delivery.current_lat = lat;
    order.delivery.current_lng = lng;

    const drv = this.drivers.find(d => d.id === order.driver_id);
    if (drv) {
      drv.current_lat = lat;
      drv.current_lng = lng;
    }

    return order.delivery;
  }

  // --- Drivers ---
  getDriverById(driverId) {
    return this.drivers.find(d => d.id === driverId) || null;
  }

  getAllDrivers() {
    return this.drivers;
  }

  toggleDriverOnline(driverId, isOnline) {
    const drv = this.drivers.find(d => d.id === driverId);
    if (!drv) return null;
    if (!drv.is_approved && isOnline) {
      return { error: 'Cannot go On Duty while account is pending admin approval.' };
    }
    drv.is_online = isOnline !== undefined ? Boolean(isOnline) : !drv.is_online;
    return { driver: drv };
  }

  approveDriver(driverId, isApproved) {
    const drv = this.drivers.find(d => d.id === driverId);
    if (!drv) return null;
    const approved = Boolean(isApproved);
    drv.is_approved = approved;
    if (!approved) {
      drv.is_online = false;
    }
    return drv;
  }

  // --- Admin Analytics & Stats ---
  getAdminStats() {
    const totalOrders = this.orders.length;
    const completedOrders = this.orders.filter(o => o.status === 'delivered');
    const activeOrders = this.orders.filter(o => !['delivered', 'cancelled'].includes(o.status));
    const grossMerchandiseValue = this.orders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
    const platformRevenue = grossMerchandiseValue * 0.15; // 15% commission
    const totalCustomers = this.users.filter(u => u.role === 'customer').length;
    const totalRestaurants = this.restaurants.length;
    const activeDrivers = this.drivers.filter(d => d.is_online).length;

    const ordersByStatus = {
      placed: this.orders.filter(o => o.status === 'placed').length,
      confirmed: this.orders.filter(o => o.status === 'confirmed').length,
      preparing: this.orders.filter(o => o.status === 'preparing').length,
      ready_for_pickup: this.orders.filter(o => o.status === 'ready_for_pickup').length,
      out_for_delivery: this.orders.filter(o => o.status === 'out_for_delivery').length,
      delivered: completedOrders.length,
      cancelled: this.orders.filter(o => o.status === 'cancelled').length
    };

    return {
      totalOrders,
      activeOrders: activeOrders.length,
      completedOrders: completedOrders.length,
      grossMerchandiseValue: Number(grossMerchandiseValue.toFixed(2)),
      platformRevenue: Number(platformRevenue.toFixed(2)),
      totalCustomers,
      totalRestaurants,
      activeDrivers,
      ordersByStatus,
      recentOrders: this.orders.slice(0, 8)
    };
  }

  // --- Restaurant PIN / Password Authentication ---
  findRestaurantByPinOrPassword(restaurantId, pinOrPassword) {
    if (!restaurantId || !pinOrPassword) return null;
    const rest = this.getRestaurantById(restaurantId);
    if (!rest) return null;

    const owner = this.findUserById(rest.owner_id);
    const inputPin = String(pinOrPassword).trim();
    const pinMatches = rest.manager_pin && String(rest.manager_pin).trim() === inputPin;
    const passMatches = rest.manager_password && String(rest.manager_password).trim() === inputPin;
    const ownerPassMatches = owner?.password_hash ? bcrypt.compareSync(inputPin, owner.password_hash) : false;

    if (pinMatches || passMatches || ownerPassMatches) {
      if (!owner) return null;
      return { restaurant: rest, owner };
    }
    return null;
  }

  // --- Customer Governance for Admin ---
  getCustomers() {
    return this.users
      .filter(u => u.role === 'customer')
      .map(u => ({
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone || '',
        address: u.address || '',
        avatar_url: u.avatar_url,
        is_restricted: !!u.is_restricted,
        created_at: u.created_at || new Date().toISOString()
      }));
  }

  toggleCustomerRestriction(customerId) {
    const user = this.users.find(u => u.id === customerId);
    if (!user) return null;
    user.is_restricted = !user.is_restricted;
    const { password_hash, ...safeUser } = user;
    return safeUser;
  }

  // --- Driver Management for Admin ---
  addDriver({ name, email, password, phone, vehicle_type }) {
    if (!name || !email || !password) {
      throw new Error('Name, email, and password are required for new delivery partner.');
    }

    const existing = this.findUserByEmail(email);
    if (existing) {
      throw new Error('A user with this email address already exists.');
    }

    const salt = bcrypt.genSaltSync(10);
    const password_hash = bcrypt.hashSync(password, salt);

    const newDriverUser = {
      id: `user_driver_${uuidv4().slice(0, 6)}`,
      name,
      email: email.toLowerCase().trim(),
      password_hash,
      role: 'driver',
      phone: phone || '',
      address: 'Assigned Fleet Hub',
      vehicle_type: vehicle_type || 'Motorcycle',
      avatar_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
      created_at: new Date().toISOString()
    };

    const newDriverRecord = {
      id: newDriverUser.id,
      name: newDriverUser.name,
      phone: newDriverUser.phone,
      vehicle_type: newDriverUser.vehicle_type,
      is_online: true,
      is_approved: true,
      rating: 5.0,
      current_lat: 12.9345,
      current_lng: 77.6205,
      total_deliveries: 0,
      today_earnings: 0
    };

    this.users.push(newDriverUser);
    this.drivers.push(newDriverRecord);

    const { password_hash: _, ...safeUser } = newDriverUser;
    return { user: safeUser, driver: newDriverRecord };
  }

  deleteDriver(driverId) {
    const driverIdx = this.drivers.findIndex(d => d.id === driverId);
    const userIdx = this.users.findIndex(u => u.id === driverId);

    if (driverIdx === -1 && userIdx === -1) {
      return false;
    }

    if (driverIdx !== -1) {
      this.drivers.splice(driverIdx, 1);
    }
    if (userIdx !== -1) {
      this.users.splice(userIdx, 1);
    }
    return true;
  }
}

export const store = new DataStore();
