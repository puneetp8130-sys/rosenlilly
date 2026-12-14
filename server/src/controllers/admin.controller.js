import mongoose from 'mongoose';
import { Category } from '../models/Category.model.js';
import { Order } from '../models/Order.model.js';
import { Product } from '../models/Product.model.js';
import { User } from '../models/User.model.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const createProduct = asyncHandler(async (req, res) => {
  const {
    name,
    slug,
    description = '',
    category,
    categoryName = '',
    occasions = [],
    offer = false,
    price,
    oldPrice,
    discount = 0,
    image,
    images = [],
    stock = 0,
    isFeatured = false,
    tags = [],
  } = req.body;

  if (!name || !slug || !category || price === undefined || !image) {
    throw new ApiError(400, 'Name, slug, category, price, and image are required');
  }

  const product = await Product.create({
    name: String(name).trim(),
    slug: String(slug).trim().toLowerCase(),
    description,
    category: String(category).trim().toLowerCase(),
    categoryName,
    occasions,
    offer: Boolean(offer),
    price: Number(price),
    oldPrice: oldPrice !== undefined ? Number(oldPrice) : undefined,
    discount: Number(discount),
    image,
    images: images.length > 0 ? images : [image],
    stock: Number(stock),
    isFeatured: Boolean(isFeatured),
    tags,
  });

  return res
    .status(201)
    .json(new ApiResponse(201, { product }, 'Product created successfully'));
});

export const updateProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid product ID');
  }

  const product = await Product.findByIdAndUpdate(
    id,
    { $set: req.body },
    { new: true, runValidators: true }
  );

  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  return res
    .status(200)
    .json(new ApiResponse(200, { product }, 'Product updated successfully'));
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid product ID');
  }

  const product = await Product.findByIdAndUpdate(
    id,
    { $set: { isActive: false } },
    { new: true }
  );

  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  return res
    .status(200)
    .json(new ApiResponse(200, { product }, 'Product deactivated successfully'));
});

export const createCategory = asyncHandler(async (req, res) => {
  const { name, slug, description = '', image = '' } = req.body;
  if (!name || !slug) {
    throw new ApiError(400, 'Name and slug are required');
  }

  const category = await Category.create({
    name: String(name).trim(),
    slug: String(slug).trim().toLowerCase(),
    description,
    image,
  });

  return res
    .status(201)
    .json(new ApiResponse(201, { category }, 'Category created successfully'));
});

export const getAllOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({})
    .populate('userId', 'name email phone')
    .sort({ createdAt: -1 });

  return res
    .status(200)
    .json(new ApiResponse(200, { orders }, 'All orders fetched successfully'));
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { orderId } = req.params;
  const { status, note = '' } = req.body;

  const allowed = ['Placed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
  if (!allowed.includes(status)) {
    throw new ApiError(400, 'Invalid order status');
  }

  const query = mongoose.Types.ObjectId.isValid(orderId)
    ? { $or: [{ _id: orderId }, { orderId }] }
    : { orderId };

  const order = await Order.findOne(query);
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  if (order.status === 'Cancelled' && status !== 'Cancelled') {
    throw new ApiError(400, 'Cannot reactivate a cancelled order');
  }

  if (status === 'Cancelled' && order.status !== 'Cancelled') {
    for (const item of order.items) {
      await Product.findByIdAndUpdate(item.productId, {
        $inc: { stock: item.quantity },
      });
    }
  }

  order.status = status;
  order.statusHistory.push({
    status,
    note: note || `Status updated to ${status}`,
  });
  await order.save();

  return res
    .status(200)
    .json(new ApiResponse(200, { order }, 'Order status updated successfully'));
});

export const getAllUsers = asyncHandler(async (req, res) => {
  const users = await User.find({}).sort({ createdAt: -1 });
  return res
    .status(200)
    .json(new ApiResponse(200, { users }, 'Users fetched successfully'));
});
