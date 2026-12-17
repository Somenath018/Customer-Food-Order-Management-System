-- Reference PostgreSQL Schema for Customer Food Order Management System
-- Safe, non-destructive setup script (does not drop existing tables or data).
-- NOTE: The current backend runtime uses an in-memory datastore seeded at startup.
-- This file is preserved as a reference relational schema for future database integration.

CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(32) NOT NULL CHECK (role IN ('customer', 'restaurant', 'driver', 'admin')),
    phone VARCHAR(32),
    address TEXT,
    avatar_url TEXT,
    is_restricted BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS restaurants (
    id VARCHAR(64) PRIMARY KEY,
    owner_id VARCHAR(64) REFERENCES users(id) ON DELETE SET NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    cuisine VARCHAR(100) NOT NULL,
    image_url TEXT,
    address TEXT NOT NULL,
    phone VARCHAR(32),
    rating NUMERIC(2,1) DEFAULT 5.0,
    delivery_time_mins INT DEFAULT 30,
    delivery_fee NUMERIC(6,2) DEFAULT 29.00,
    min_order NUMERIC(6,2) DEFAULT 149.00,
    is_open BOOLEAN DEFAULT FALSE,
    is_approved BOOLEAN DEFAULT FALSE,
    lat NUMERIC(9,6) DEFAULT 12.9716,
    lng NUMERIC(9,6) DEFAULT 77.5946,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS menu_items (
    id VARCHAR(64) PRIMARY KEY,
    restaurant_id VARCHAR(64) NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price NUMERIC(8,2) NOT NULL,
    category VARCHAR(100) NOT NULL,
    image_url TEXT,
    is_available BOOLEAN DEFAULT TRUE,
    dietary VARCHAR(32) DEFAULT 'non-veg' CHECK (dietary IN ('veg', 'non-veg', 'vegan', 'gluten-free')),
    preparation_time_mins INT DEFAULT 15,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS orders (
    id VARCHAR(64) PRIMARY KEY,
    customer_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    restaurant_id VARCHAR(64) NOT NULL REFERENCES restaurants(id) ON DELETE RESTRICT,
    status VARCHAR(32) NOT NULL DEFAULT 'placed' CHECK (
        status IN ('placed', 'confirmed', 'preparing', 'ready_for_pickup', 'out_for_delivery', 'delivered', 'cancelled')
    ),
    subtotal NUMERIC(10,2) NOT NULL,
    delivery_fee NUMERIC(6,2) NOT NULL,
    tax NUMERIC(6,2) NOT NULL,
    discount NUMERIC(6,2) DEFAULT 0.00,
    total NUMERIC(10,2) NOT NULL,
    delivery_address TEXT NOT NULL,
    customer_phone VARCHAR(32),
    special_instructions TEXT,
    driver_id VARCHAR(64) REFERENCES users(id) ON DELETE SET NULL,
    placed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    confirmed_at TIMESTAMP WITH TIME ZONE,
    preparing_at TIMESTAMP WITH TIME ZONE,
    ready_at TIMESTAMP WITH TIME ZONE,
    out_for_delivery_at TIMESTAMP WITH TIME ZONE,
    delivered_at TIMESTAMP WITH TIME ZONE,
    cancelled_at TIMESTAMP WITH TIME ZONE
);

CREATE TABLE IF NOT EXISTS order_items (
    id VARCHAR(64) PRIMARY KEY,
    order_id VARCHAR(64) NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    menu_item_id VARCHAR(64) REFERENCES menu_items(id) ON DELETE SET NULL,
    name VARCHAR(255) NOT NULL,
    price NUMERIC(8,2) NOT NULL,
    quantity INT NOT NULL CHECK (quantity > 0),
    special_notes TEXT
);

CREATE TABLE IF NOT EXISTS payments (
    id VARCHAR(64) PRIMARY KEY,
    order_id VARCHAR(64) UNIQUE NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    transaction_id VARCHAR(128) UNIQUE NOT NULL,
    payment_method VARCHAR(32) NOT NULL CHECK (payment_method IN ('card', 'upi', 'netbanking', 'cod')),
    payment_status VARCHAR(32) NOT NULL DEFAULT 'paid' CHECK (payment_status IN ('paid', 'pending', 'failed', 'refunded')),
    amount NUMERIC(10,2) NOT NULL,
    card_last4 VARCHAR(4),
    upi_id VARCHAR(100),
    paid_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS deliveries (
    id VARCHAR(64) PRIMARY KEY,
    order_id VARCHAR(64) UNIQUE NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    driver_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    delivery_status VARCHAR(32) NOT NULL DEFAULT 'assigned' CHECK (
        delivery_status IN ('assigned', 'accepted', 'picked_up', 'on_the_way', 'delivered')
    ),
    pickup_address TEXT,
    dropoff_address TEXT,
    current_lat NUMERIC(9,6),
    current_lng NUMERIC(9,6),
    estimated_arrival_mins INT DEFAULT 20,
    assigned_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    picked_up_at TIMESTAMP WITH TIME ZONE,
    delivered_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_restaurants_cuisine ON restaurants(cuisine);
CREATE INDEX IF NOT EXISTS idx_menu_items_restaurant ON menu_items(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_restaurant ON orders(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_deliveries_driver ON deliveries(driver_id);
