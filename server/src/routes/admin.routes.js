import { Router } from 'express';
import {
  createCategory,
  createProduct,
  deleteProduct,
  getAllOrders,
  getAllUsers,
  updateOrderStatus,
  updateProduct,
} from '../controllers/admin.controller.js';
import { requireRole, verifyJWT } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(verifyJWT, requireRole('admin'));

router.post('/products', createProduct);
router.patch('/products/:id', updateProduct);
router.delete('/products/:id', deleteProduct);

router.post('/categories', createCategory);

router.get('/orders', getAllOrders);
router.patch('/orders/:orderId/status', updateOrderStatus);

router.get('/users', getAllUsers);

export default router;
