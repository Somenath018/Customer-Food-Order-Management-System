process.env.NODE_ENV = 'test';
const { httpServer } = await import('../src/server.js');
import { io as Client } from 'socket.io-client';

const TEST_PORT = 5055;
let baseUrl = `http://localhost:${TEST_PORT}`;

const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  reset: '\x1b[0m'
};

const pass = (title) => console.log(`  ${colors.green}✔ PASS:${colors.reset} ${title}`);
const fail = (title, err) => {
  console.error(`  ${colors.red}✖ FAIL:${colors.reset} ${title}`);
  if (err) console.error(`    ${colors.red}${err.message || err}${colors.reset}`);
};

const request = async (path, options = {}) => {
  const url = `${baseUrl}${path}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  const res = await fetch(url, {
    method: options.method || 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined
  });

  const data = await res.json();
  return { status: res.status, data };
};

async function runTests() {
  console.log(`\n======================================================`);
  console.log(`${colors.cyan}🧪 Starting Central Backend Automated Test Suite...${colors.reset}`);
  console.log(`======================================================\n`);

  await new Promise((resolve) => httpServer.listen(TEST_PORT, resolve));

  let passed = 0;
  let failed = 0;

  const test = async (title, fn) => {
    try {
      await fn();
      pass(title);
      passed++;
    } catch (err) {
      fail(title, err);
      failed++;
    }
  };

  let customerToken = '';
  let restaurantToken = '';
  let driverToken = '';
  let adminToken = '';
  let createdOrderId = '';

  // 1. Health check test
  await test('GET /api/health - Server health check & status', async () => {
    const res = await request('/api/health');
    if (res.status !== 200 || res.data.status !== 'healthy') {
      throw new Error(`Expected status 200 & healthy, got ${res.status}`);
    }
  });

  // 2. Auth & Demo Users test
  await test('GET /api/auth/demo-users - Retrieve 4-role demo users', async () => {
    const res = await request('/api/auth/demo-users');
    if (res.status !== 200 || !res.data.demoUsers || res.data.demoUsers.length < 4) {
      throw new Error('Failed to retrieve demo users for 4 roles');
    }

    const customer = res.data.demoUsers.find(u => u.role === 'customer');
    const restaurant = res.data.demoUsers.find(u => u.email === 'restaurant@foodsystem.com') || res.data.demoUsers.find(u => u.role === 'restaurant');
    const driver = res.data.demoUsers.find(u => u.role === 'driver');
    const admin = res.data.demoUsers.find(u => u.role === 'admin');

    customerToken = customer.token;
    restaurantToken = restaurant.token;
    driverToken = driver.token;
    adminToken = admin.token;
  });

  // 3. User Login test
  await test('POST /api/auth/login - Authenticate registered user', async () => {
    const res = await request('/api/auth/login', {
      method: 'POST',
      body: {
        email: 'customer@foodsystem.com',
        password: 'password123'
      }
    });
    if (res.status !== 200 || !res.data.token) {
      throw new Error(`Login failed with status ${res.status}: ${res.data.message}`);
    }
  });

  // 4. Restaurant Listing test
  await test('GET /api/restaurants - Fetch restaurants list with menus', async () => {
    const res = await request('/api/restaurants');
    if (res.status !== 200 || !res.data.restaurants || res.data.restaurants.length === 0) {
      throw new Error('Failed to fetch restaurants');
    }
  });

  // 4b. Search & Filter API tests (multi-word, address, dietary, dishes, ranking)
  await test('GET /api/restaurants & /dishes - Multi-word search, address, dietary, and relevance', async () => {
    // Multi-word dish search on restaurants & dishes
    const chickenBiryaniRests = await request('/api/restaurants?search=chicken%20biryani');
    const chickenBiryaniDishes = await request('/api/restaurants/dishes?search=chicken%20biryani');
    if (
      chickenBiryaniRests.status !== 200 ||
      !chickenBiryaniRests.data.restaurants.some(r => r.id === 'rest_biryani_01') ||
      chickenBiryaniDishes.status !== 200 ||
      !chickenBiryaniDishes.data.dishes.some(d => d.id === 'menu_biryani_01')
    ) {
      throw new Error('Multi-word search "chicken biryani" failed to match expected restaurant/dish');
    }

    // Location/address search
    const indiranagarRests = await request('/api/restaurants?search=Indiranagar');
    if (
      indiranagarRests.status !== 200 ||
      !indiranagarRests.data.restaurants.some(r => r.id === 'rest_biryani_01')
    ) {
      throw new Error('Address search "Indiranagar" failed');
    }

    // Veg dietary search must not match non-veg items
    const vegPizzaDishes = await request('/api/restaurants/dishes?search=veg%20pizza');
    if (
      vegPizzaDishes.status !== 200 ||
      vegPizzaDishes.data.dishes.length === 0 ||
      vegPizzaDishes.data.dishes.some(d => d.dietary === 'non-veg')
    ) {
      throw new Error('Dietary search "veg pizza" failed or included non-veg items');
    }

    // Pure Veg restaurant filter
    const pureVegRests = await request('/api/restaurants?onlyVeg=true');
    if (
      pureVegRests.status !== 200 ||
      pureVegRests.data.restaurants.length === 0 ||
      pureVegRests.data.restaurants.some(r => r.id === 'rest_biryani_01')
    ) {
      throw new Error('onlyVeg filter failed on restaurants endpoint');
    }

    // Search relevance ordering: Royal Biryani Darbar should rank first for "biryani"
    const biryaniRests = await request('/api/restaurants?search=biryani');
    if (biryaniRests.data.restaurants[0]?.id !== 'rest_biryani_01') {
      throw new Error('Search relevance ranking failed for "biryani"');
    }
  });

  // 5. Menu Items by Restaurant test
  await test('GET /api/menu/:restaurantId - Fetch menu for Bella Italia', async () => {
    const res = await request('/api/menu/rest_01');
    if (res.status !== 200 || !res.data.menu || res.data.menu.length === 0) {
      throw new Error('Failed to fetch restaurant menu');
    }
  });

  // 6. Restaurant Owner - Add Menu Item test
  await test('POST /api/menu/:restaurantId - Restaurant Owner adds dish', async () => {
    const res = await request('/api/menu/rest_01', {
      method: 'POST',
      headers: { Authorization: `Bearer ${restaurantToken}` },
      body: {
        name: 'Chef Special Bruschetta',
        price: 8.99,
        category: 'Appetizers',
        description: 'Toasted ciabatta with heirloom tomatoes and balsamic glaze',
        dietary: 'veg'
      }
    });
    if (res.status !== 201 || !res.data.item) {
      throw new Error(`Failed to add dish: ${res.data.message}`);
    }
  });

  // 7. Customer - Place Order with Mock Payment test
  await test('POST /api/orders - Customer places order with Mock Card payment', async () => {
    const res = await request('/api/orders', {
      method: 'POST',
      headers: { Authorization: `Bearer ${customerToken}` },
      body: {
        restaurant_id: 'rest_01',
        items: [
          { id: 'menu_01_01', quantity: 2, special_notes: 'Extra crispy' },
          { id: 'menu_01_04', quantity: 1 }
        ],
        delivery_address: '123 Test Avenue, Suite 10, New York, NY',
        customer_phone: '+1 (555) 123-4567',
        payment_method: 'card',
        card_number: '4111222233334242'
      }
    });

    if (res.status !== 201 || !res.data.order) {
      throw new Error(`Order placement failed: ${res.data.message}`);
    }

    createdOrderId = res.data.order.id;
    if (res.data.order.payment.payment_status !== 'paid') {
      throw new Error('Mock payment should be automatically marked as paid');
    }
  });

  // 8. Mock Payment Processor endpoint test
  await test('POST /api/payments/mock-process - Process mock UPI payment', async () => {
    const res = await request('/api/payments/mock-process', {
      method: 'POST',
      headers: { Authorization: `Bearer ${customerToken}` },
      body: {
        payment_method: 'upi',
        upi_id: 'sarah@okaxis',
        amount: 32.50
      }
    });
    if (res.status !== 200 || !res.data.payment || !res.data.payment.transaction_id) {
      throw new Error('Mock UPI payment failed');
    }
  });

  // 9. Restaurant - Advance Order Status (placed -> confirmed -> preparing -> ready_for_pickup)
  await test('PATCH /api/orders/:id/status - Restaurant confirms, prepares, and marks ready (rejects invalid jump)', async () => {
    // Reject invalid state jump placed -> preparing
    const invalidJump = await request(`/api/orders/${createdOrderId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${restaurantToken}` },
      body: { status: 'preparing' }
    });
    if (invalidJump.status !== 400) {
      throw new Error(`Expected 400 for invalid jump placed -> preparing, got ${invalidJump.status}`);
    }

    // Confirmed
    const confRes = await request(`/api/orders/${createdOrderId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${restaurantToken}` },
      body: { status: 'confirmed' }
    });
    if (confRes.status !== 200 || confRes.data.order.status !== 'confirmed') {
      throw new Error('Failed to transition to confirmed');
    }

    // Preparing
    const prepRes = await request(`/api/orders/${createdOrderId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${restaurantToken}` },
      body: { status: 'preparing' }
    });
    if (prepRes.status !== 200 || prepRes.data.order.status !== 'preparing') {
      throw new Error('Failed to transition to preparing');
    }

    // Ready for pickup
    const readyRes = await request(`/api/orders/${createdOrderId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${restaurantToken}` },
      body: { status: 'ready_for_pickup' }
    });
    if (readyRes.status !== 200 || readyRes.data.order.status !== 'ready_for_pickup') {
      throw new Error('Failed to transition to ready_for_pickup');
    }
  });

  // 10. Delivery Driver - View Available Tasks & Accept
  await test('GET /api/deliveries/available & POST /api/deliveries/accept/:id - Driver accepts dispatch', async () => {
    const availRes = await request('/api/deliveries/available', {
      headers: { Authorization: `Bearer ${driverToken}` }
    });
    if (availRes.status !== 200 || availRes.data.orders.length === 0) {
      throw new Error('Driver could not see ready orders');
    }

    const acceptRes = await request(`/api/deliveries/accept/${createdOrderId}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${driverToken}` }
    });
    if (acceptRes.status !== 200 || acceptRes.data.order.driver_id !== 'user_driver_01') {
      throw new Error('Driver failed to accept delivery task');
    }
  });

  // 11. Delivery Driver - Update live GPS coordinates & finish delivery
  await test('POST /api/deliveries/location & PATCH /api/deliveries/stage/:id - Live GPS & Delivered', async () => {
    const locRes = await request('/api/deliveries/location', {
      method: 'POST',
      headers: { Authorization: `Bearer ${driverToken}` },
      body: {
        orderId: createdOrderId,
        lat: 40.7205,
        lng: -73.9930
      }
    });
    if (locRes.status !== 200) {
      throw new Error('Failed to update driver live GPS location');
    }

    const stageRes = await request(`/api/deliveries/stage/${createdOrderId}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${driverToken}` },
      body: { status: 'delivered' }
    });
    if (stageRes.status !== 200 || stageRes.data.order.status !== 'delivered') {
      throw new Error('Failed to mark delivery as completed');
    }
  });

  // 12. Admin - KPI Stats Overview
  await test('GET /api/admin/stats - Admin platform overview & metrics', async () => {
    const res = await request('/api/admin/stats', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    if (res.status !== 200 || !res.data.stats || res.data.stats.totalOrders === undefined) {
      throw new Error('Admin stats retrieval failed');
    }
    if (res.data.stats.grossMerchandiseValue <= 0) {
      throw new Error('GMV calculation is non-positive');
    }
  });

  // 13. Admin - List All Users & Drivers
  await test('GET /api/admin/users & GET /api/admin/drivers - Admin user governance', async () => {
    const usersRes = await request('/api/admin/users', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const driversRes = await request('/api/admin/drivers', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    if (usersRes.status !== 200 || driversRes.status !== 200) {
      throw new Error('Admin failed to query user/driver directories');
    }
  });

  // 14. Socket.io Authenticated Real-Time Connection & Room Authorization test
  await test('Socket.io - Authenticated connection, authorized room join, and unauthorized room block', async () => {
    // 14a. Unauthenticated connection must be rejected
    await new Promise((resolve, reject) => {
      const unauthSocket = Client(baseUrl, { transports: ['websocket', 'polling'] });
      unauthSocket.on('connect', () => {
        unauthSocket.disconnect();
        reject(new Error('Unauthenticated socket connection should have been rejected'));
      });
      unauthSocket.on('connect_error', () => {
        unauthSocket.disconnect();
        resolve();
      });
      setTimeout(() => {
        unauthSocket.disconnect();
        reject(new Error('Unauth socket check timed out'));
      }, 4000);
    });

    // 14b. Authenticated customer can join own room, blocked from admin_room
    await new Promise((resolve, reject) => {
      const socket = Client(baseUrl, {
        auth: { token: customerToken },
        transports: ['websocket', 'polling']
      });
      let joinedOwn = false;
      let blockedAdmin = false;

      socket.on('connect', () => {
        socket.emit('join', 'customer_user_customer_01');
        socket.emit('join', 'admin_room');
      });
      socket.on('joined', (data) => {
        if (data.room === 'customer_user_customer_01') joinedOwn = true;
        if (joinedOwn && blockedAdmin) {
          socket.disconnect();
          resolve();
        }
      });
      socket.on('room_error', (data) => {
        if (data.room === 'admin_room') blockedAdmin = true;
        if (joinedOwn && blockedAdmin) {
          socket.disconnect();
          resolve();
        }
      });
      socket.on('connect_error', (err) => reject(err));
      setTimeout(() => {
        socket.disconnect();
        reject(new Error('Socket.io room authorization test timed out'));
      }, 4000);
    });
  });

  // 15. Security: Public registration role restriction & password rules
  await test('POST /api/auth/register - Rejects privileged roles and weak passwords', async () => {
    const adminAttempt = await request('/api/auth/register', {
      method: 'POST',
      body: { name: 'Attacker', email: 'attacker@example.com', password: 'password123', role: 'admin' }
    });
    if (adminAttempt.status !== 403) {
      throw new Error(`Expected 403 for role=admin registration, got ${adminAttempt.status}`);
    }

    const weakPass = await request('/api/auth/register', {
      method: 'POST',
      body: { name: 'Weak User', email: 'weak@example.com', password: '123' }
    });
    if (weakPass.status !== 400) {
      throw new Error(`Expected 400 for short password, got ${weakPass.status}`);
    }
  });

  // 16. Restaurant Partner Onboarding, Isolation & Pending Approval Enforcement
  await test('Restaurant Onboarding - Isolated kitchen, pending approval enforcement, cross-tenant block', async () => {
    const onboardRes = await request('/api/auth/register-restaurant', {
      method: 'POST',
      body: {
        name: 'Chef Priya Nair',
        email: 'priya.kitchen@example.com',
        password: 'password123',
        phone: '+91 98000 11122',
        restaurantName: 'Malabar Spice Kitchen',
        cuisine: 'South Indian',
        address: '44 12th Main, Indiranagar, Bengaluru'
      }
    });
    if (onboardRes.status !== 201 || !onboardRes.data.restaurant || onboardRes.data.restaurant.is_approved !== false) {
      throw new Error('New restaurant should be created as pending approval');
    }

    const newRestToken = onboardRes.data.token;
    const newRestId = onboardRes.data.restaurant.id;

    // Partner sees only their own empty restaurant, NOT rest_01
    const myRestRes = await request('/api/restaurants/my-restaurant', {
      headers: { Authorization: `Bearer ${newRestToken}` }
    });
    if (myRestRes.status !== 200 || myRestRes.data.restaurant.id !== newRestId || myRestRes.data.restaurant.menu.length !== 0) {
      throw new Error('New restaurant partner did not receive isolated empty kitchen');
    }

    // Cannot access another restaurant via query param or mutate its menu
    const hijackQuery = await request('/api/restaurants/my-restaurant?restaurantId=rest_01', {
      headers: { Authorization: `Bearer ${newRestToken}` }
    });
    const hijackMenu = await request('/api/menu/rest_01', {
      method: 'POST',
      headers: { Authorization: `Bearer ${newRestToken}` },
      body: { name: 'Hijack Dish', price: 100 }
    });
    if (hijackQuery.status !== 403 || hijackMenu.status !== 403) {
      throw new Error('Cross-restaurant access was not blocked');
    }

    // Pending restaurant cannot toggle open
    const togglePending = await request(`/api/restaurants/${newRestId}/toggle-open`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${newRestToken}` }
    });
    if (togglePending.status !== 403) {
      throw new Error('Pending restaurant should not be allowed to open');
    }

    // Admin approves new restaurant
    const approveRes = await request(`/api/admin/restaurants/${newRestId}/approval`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { is_approved: true }
    });
    if (approveRes.status !== 200 || !approveRes.data.restaurant.is_approved) {
      throw new Error('Admin failed to approve new restaurant');
    }
  });

  // 17. Delivery Partner Onboarding, Isolation & Task Ownership Enforcement
  await test('Driver Onboarding - Isolated profile, zero metrics, pending approval & cross-driver block', async () => {
    const drvOnboard = await request('/api/auth/register-driver', {
      method: 'POST',
      body: {
        name: 'Rohan Mehta',
        email: 'rohan.driver@example.com',
        password: 'password123',
        phone: '+91 98111 22233',
        vehicle_type: 'Ather 450X',
        address: 'Indiranagar Hub'
      }
    });
    if (drvOnboard.status !== 201 || drvOnboard.data.driver.is_approved !== false || drvOnboard.data.driver.total_deliveries !== 0) {
      throw new Error('New driver should start pending with 0 deliveries');
    }

    const newDriverToken = drvOnboard.data.token;
    const newDriverId = drvOnboard.data.driver.id;

    const dashRes = await request('/api/deliveries/dashboard', {
      headers: { Authorization: `Bearer ${newDriverToken}` }
    });
    if (
      dashRes.status !== 200 ||
      dashRes.data.driver.id !== newDriverId ||
      dashRes.data.driver.today_earnings !== 0 ||
      dashRes.data.completedDeliveries.length !== 0 ||
      dashRes.data.availableOrders.length !== 0
    ) {
      throw new Error('New driver dashboard is not isolated or shows non-zero metrics');
    }

    // Pending driver cannot go online or update another driver's order
    const goOnlineRes = await request('/api/deliveries/toggle-status', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${newDriverToken}` },
      body: { is_online: true }
    });
    const hijackStageRes = await request(`/api/deliveries/stage/${createdOrderId}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${newDriverToken}` },
      body: { status: 'delivered' }
    });
    if (goOnlineRes.status !== 403 || hijackStageRes.status !== 403) {
      throw new Error('Pending/unassigned driver action was not blocked');
    }

    // Approve and go online
    const drvApprove = await request(`/api/admin/drivers/${newDriverId}/approval`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { is_approved: true }
    });
    if (drvApprove.status !== 200 || !drvApprove.data.driver.is_approved) {
      throw new Error('Admin failed to approve new driver');
    }
  });

  // 18. Server-Side Order Pricing, Ownership & Payment Integrity
  await test('Orders & Payments - Server pricing ignores client price, blocks wrong-restaurant & cross-user access', async () => {
    // Attempt tampered price (client sends price: 1 for menu_01_01 which costs 349)
    const tamperedOrder = await request('/api/orders', {
      method: 'POST',
      headers: { Authorization: `Bearer ${customerToken}` },
      body: {
        restaurant_id: 'rest_01',
        items: [{ menu_item_id: 'menu_01_01', price: 1, quantity: 1 }],
        delivery_address: 'Koramangala, Bengaluru',
        payment_method: 'card'
      }
    });
    if (tamperedOrder.status !== 201 || tamperedOrder.data.order.subtotal !== 349) {
      throw new Error(`Server did not enforce menu price; got subtotal=${tamperedOrder.data.order?.subtotal}`);
    }

    // Reject item from another restaurant
    const crossItem = await request('/api/orders', {
      method: 'POST',
      headers: { Authorization: `Bearer ${customerToken}` },
      body: {
        restaurant_id: 'rest_01',
        items: [{ menu_item_id: 'menu_biryani_01', quantity: 1 }],
        delivery_address: 'Koramangala, Bengaluru',
        payment_method: 'card'
      }
    });
    if (crossItem.status !== 400) {
      throw new Error('Expected 400 for wrong-restaurant menu item');
    }

    // Second customer cannot view first customer's order or receipt or pay for it
    const secondCust = await request('/api/auth/register', {
      method: 'POST',
      body: { name: 'Second Customer', email: 'second.cust@example.com', password: 'password123' }
    });
    const secondToken = secondCust.data.token;

    const viewOrderRes = await request(`/api/orders/${tamperedOrder.data.order.id}`, {
      headers: { Authorization: `Bearer ${secondToken}` }
    });
    const viewReceiptRes = await request(`/api/payments/receipt/${tamperedOrder.data.order.id}`, {
      headers: { Authorization: `Bearer ${secondToken}` }
    });
    const payOtherRes = await request('/api/payments/mock-process', {
      method: 'POST',
      headers: { Authorization: `Bearer ${secondToken}` },
      body: { order_id: tamperedOrder.data.order.id, payment_method: 'card' }
    });
    if (viewOrderRes.status !== 403 || viewReceiptRes.status !== 403 || payOtherRes.status !== 403) {
      throw new Error('Cross-customer order/receipt/payment access was not blocked');
    }
  });

  console.log(`\n======================================================`);
  console.log(`${colors.cyan}Test Results:${colors.reset} ${passed} passed, ${failed} failed (${passed + failed} total)`);
  console.log(`======================================================\n`);

  httpServer.close();
  process.exit(failed > 0 ? 1 : 0);
}

runTests().catch((err) => {
  console.error('Fatal test error:', err);
  httpServer.close();
  process.exit(1);
});
