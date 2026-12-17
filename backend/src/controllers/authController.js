import bcrypt from 'bcryptjs';
import { config } from '../config/config.js';
import { store } from '../data/store.js';
import { generateToken } from '../middleware/authMiddleware.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validatePassword(password) {
  if (typeof password !== 'string' || password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  return null;
}

export const register = (req, res) => {
  try {
    const { name, email, password, role, phone, address } = req.body;

    // Public registration only creates customer accounts
    if (role && role !== 'customer') {
      return res.status(403).json({
        success: false,
        message: 'Public registration is restricted to customer accounts. Use partner onboarding for restaurant or delivery accounts.'
      });
    }

    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required.' });
    }

    if (!EMAIL_REGEX.test(email.trim())) {
      return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
    }

    const passwordErr = validatePassword(password);
    if (passwordErr) {
      return res.status(400).json({ success: false, message: passwordErr });
    }

    const existingUser = store.findUserByEmail(email.trim());
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Email is already registered.' });
    }

    const salt = bcrypt.genSaltSync(10);
    const password_hash = bcrypt.hashSync(password, salt);

    const user = store.createUser({
      name: name.trim(),
      email: email.trim(),
      password_hash,
      role: 'customer',
      phone: phone?.trim() || '',
      address: address?.trim() || ''
    });

    const token = generateToken(user);
    const { password_hash: _, ...safeUser } = user;

    res.status(201).json({
      success: true,
      message: 'Customer account created successfully.',
      token,
      user: safeUser
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const registerRestaurant = (req, res) => {
  try {
    const {
      name,
      email,
      password,
      phone,
      restaurantName,
      cuisine,
      address,
      description,
      deliveryFee,
      deliveryTimeMins,
      managerPin
    } = req.body;

    if (!name?.trim() || !email?.trim() || !password || !restaurantName?.trim() || !address?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Owner name, email, password, restaurant name, and kitchen address are required.'
      });
    }

    if (!EMAIL_REGEX.test(email.trim())) {
      return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
    }

    const passwordErr = validatePassword(password);
    if (passwordErr) {
      return res.status(400).json({ success: false, message: passwordErr });
    }

    if (store.findUserByEmail(email.trim())) {
      return res.status(400).json({ success: false, message: 'Email is already registered.' });
    }

    const salt = bcrypt.genSaltSync(10);
    const passwordHash = bcrypt.hashSync(password, salt);

    const { user, restaurant } = store.registerRestaurantPartner({
      ownerName: name.trim(),
      email: email.trim(),
      passwordHash,
      phone: phone?.trim() || '',
      restaurantName: restaurantName.trim(),
      cuisine: cuisine?.trim() || 'Multi-Cuisine',
      address: address.trim(),
      description: description?.trim() || '',
      deliveryFee,
      deliveryTimeMins,
      managerPin: managerPin?.trim()
    });

    const token = generateToken(user);
    const { password_hash: _, ...safeUser } = user;

    res.status(201).json({
      success: true,
      message: 'Restaurant partner account created and submitted for platform approval.',
      token,
      user: safeUser,
      restaurant
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const registerDriver = (req, res) => {
  try {
    const { name, email, password, phone, vehicle_type, address } = req.body;

    if (!name?.trim() || !email?.trim() || !password || !phone?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Full name, email, password, and phone number are required.'
      });
    }

    if (!EMAIL_REGEX.test(email.trim())) {
      return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
    }

    const passwordErr = validatePassword(password);
    if (passwordErr) {
      return res.status(400).json({ success: false, message: passwordErr });
    }

    if (store.findUserByEmail(email.trim())) {
      return res.status(400).json({ success: false, message: 'Email is already registered.' });
    }

    const salt = bcrypt.genSaltSync(10);
    const passwordHash = bcrypt.hashSync(password, salt);

    const { user, driver } = store.registerDriverPartner({
      name: name.trim(),
      email: email.trim(),
      passwordHash,
      phone: phone.trim(),
      vehicleType: vehicle_type?.trim() || 'Two-Wheeler',
      address: address?.trim() || 'Assigned Delivery Zone'
    });

    const token = generateToken(user);
    const { password_hash: _, ...safeUser } = user;

    res.status(201).json({
      success: true,
      message: 'Delivery partner account created and submitted for platform approval.',
      token,
      user: safeUser,
      driver
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const login = (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email?.trim() || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const user = store.findUserByEmail(email.trim());
    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const token = generateToken(user);
    const { password_hash: _, ...safeUser } = user;

    res.json({
      success: true,
      message: `Welcome back, ${user.name}!`,
      token,
      user: safeUser
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getMe = (req, res) => {
  const { password_hash: _, ...safeUser } = req.user;
  res.json({
    success: true,
    user: safeUser
  });
};

export const updateMe = (req, res) => {
  try {
    const userId = req.user.id;
    const { name, phone, address, avatar_url, vehicle_type } = req.body;
    const updates = {};
    if (name !== undefined && String(name).trim()) updates.name = String(name).trim();
    if (phone !== undefined) updates.phone = String(phone).trim();
    if (address !== undefined) updates.address = String(address).trim();
    if (avatar_url !== undefined) updates.avatar_url = String(avatar_url).trim();
    if (vehicle_type !== undefined) updates.vehicle_type = String(vehicle_type).trim();

    const updatedUser = store.updateUser(userId, updates);
    if (!updatedUser) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    res.json({
      success: true,
      message: 'Profile updated successfully.',
      user: updatedUser
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getDemoUsers = (req, res) => {
  if (!config.enableDemoAuth) {
    return res.status(403).json({
      success: false,
      message: 'Demo accounts are disabled outside explicit local development mode.'
    });
  }

  const demoUsers = store.users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    restaurant_id: u.restaurant_id || null,
    avatar_url: u.avatar_url,
    token: generateToken(u)
  }));

  res.json({
    success: true,
    demoUsers
  });
};

export const restaurantLogin = (req, res) => {
  try {
    const { restaurantId, pin } = req.body;
    if (!restaurantId || !pin) {
      return res.status(400).json({ success: false, message: 'Restaurant ID and owner PIN or password are required.' });
    }

    const authResult = store.findRestaurantByPinOrPassword(restaurantId, pin);
    if (!authResult) {
      return res.status(401).json({ success: false, message: 'Invalid owner/manager PIN or password for this restaurant.' });
    }

    const { restaurant, owner } = authResult;
    const sessionUser = {
      ...owner,
      role: 'restaurant',
      restaurant_id: restaurant.id,
      restaurant_name: restaurant.name
    };

    const token = generateToken(sessionUser);
    const { password_hash: _, ...safeUser } = sessionUser;

    res.json({
      success: true,
      message: `Authenticated as ${restaurant.name} Partner`,
      token,
      user: safeUser,
      restaurant: {
        id: restaurant.id,
        name: restaurant.name,
        cuisine: restaurant.cuisine,
        image_url: restaurant.image_url,
        address: restaurant.address,
        is_approved: Boolean(restaurant.is_approved)
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
