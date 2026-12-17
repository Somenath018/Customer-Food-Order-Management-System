import express from 'express';
import {
  getAdminOverview,
  listAllCustomers,
  toggleCustomerRestriction,
  listAllDriversAdmin,
  addDeliveryPartnerAdmin,
  approveDeliveryPartnerAdmin,
  deleteDeliveryPartnerAdmin,
  listAllRestaurantsAdmin,
  approveRestaurantAdmin
} from '../controllers/adminController.js';
import { authenticate, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(authenticate, authorize('admin'));

// Platform KPI overview
router.get('/stats', getAdminOverview);
router.get('/overview', getAdminOverview);

// Customer Governance
router.get('/customers', listAllCustomers);
router.get('/users', listAllCustomers);
router.patch('/customers/:id/toggle-restriction', toggleCustomerRestriction);

// Restaurant Governance (Approve / Suspend Partner Kitchens)
router.get('/restaurants', listAllRestaurantsAdmin);
router.patch('/restaurants/:id/approval', approveRestaurantAdmin);

// Delivery Fleet Governance
router.get('/drivers', listAllDriversAdmin);
router.post('/drivers', addDeliveryPartnerAdmin);
router.patch('/drivers/:id/approval', approveDeliveryPartnerAdmin);
router.delete('/drivers/:id', deleteDeliveryPartnerAdmin);

export default router;
