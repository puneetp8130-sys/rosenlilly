import { Router } from 'express';
import {
  getProducts,
  getProductByIdOrSlug,
} from '../controllers/product.controller.js';

const router = Router();

router.get('/', getProducts);
router.get('/:idOrSlug', getProductByIdOrSlug);

export default router;
