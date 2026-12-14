import mongoose from 'mongoose';
import { Product } from '../models/Product.model.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const getProducts = asyncHandler(async (req, res) => {
  const {
    category,
    occasion,
    offer,
    featured,
    q,
    search,
    sort = 'default',
    page = '1',
    limit = '24',
  } = req.query;

  const filter = { isActive: true };

  if (category && category !== 'all') {
    filter.category = String(category).trim().toLowerCase();
  }

  if (occasion && occasion !== 'all') {
    filter.occasions = String(occasion).trim().toLowerCase();
  }

  if (offer === 'true') {
    filter.offer = true;
  }

  if (featured === 'true') {
    filter.isFeatured = true;
  }

  const queryText = String(q ?? search ?? '').trim();
  if (queryText) {
    const regex = new RegExp(escapeRegex(queryText), 'i');
    filter.$or = [
      { name: regex },
      { description: regex },
      { categoryName: regex },
      { tags: regex },
    ];
  }

  let sortOption = { createdAt: -1 };
  switch (sort) {
    case 'price-asc':
    case 'price_asc':
    case 'low-high':
      sortOption = { price: 1 };
      break;
    case 'price-desc':
    case 'price_desc':
    case 'high-low':
      sortOption = { price: -1 };
      break;
    case 'rating':
      sortOption = { rating: -1, reviewsCount: -1 };
      break;
    case 'newest':
      sortOption = { createdAt: -1 };
      break;
    default:
      sortOption = { isFeatured: -1, createdAt: 1 };
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 24));
  const skip = (pageNum - 1) * limitNum;

  const [products, total] = await Promise.all([
    Product.find(filter).sort(sortOption).skip(skip).limit(limitNum),
    Product.countDocuments(filter),
  ]);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        products,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.max(1, Math.ceil(total / limitNum)),
        },
      },
      'Products fetched successfully'
    )
  );
});

export const getProductByIdOrSlug = asyncHandler(async (req, res) => {
  const { idOrSlug } = req.params;

  let product = null;
  if (mongoose.Types.ObjectId.isValid(idOrSlug)) {
    product = await Product.findOne({ _id: idOrSlug, isActive: true });
  }
  if (!product) {
    product = await Product.findOne({
      slug: String(idOrSlug).trim().toLowerCase(),
      isActive: true,
    });
  }

  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  return res
    .status(200)
    .json(new ApiResponse(200, { product }, 'Product fetched successfully'));
});
