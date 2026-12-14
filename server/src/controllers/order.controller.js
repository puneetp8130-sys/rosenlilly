import crypto from 'crypto';
import mongoose from 'mongoose';
import { Cart } from '../models/Cart.model.js';
import { Order } from '../models/Order.model.js';
import { Product } from '../models/Product.model.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const generateOrderId = () => {
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `RL-${Date.now()}-${randomPart}`;
};

const calculatePricing = (items, deliveryMethod) => {
  const subtotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const discount = subtotal >= 2000 ? Math.round(subtotal * 0.1) : 0;
  const deliveryCharge =
    deliveryMethod === 'express' ? 99 : subtotal >= 999 ? 0 : 49;
  const total = Math.max(0, subtotal - discount + deliveryCharge);

  return { subtotal, discount, deliveryCharge, total };
};

const validateCustomer = (customer) => {
  if (!customer || typeof customer !== 'object') {
    throw new ApiError(400, 'Customer delivery details are required');
  }

  const requiredFields = [
    'firstName',
    'lastName',
    'email',
    'phone',
    'address',
    'city',
    'state',
    'pincode',
  ];

  const sanitized = {};
  for (const field of requiredFields) {
    const val = typeof customer[field] === 'string' ? customer[field].trim() : '';
    if (!val) {
      throw new ApiError(400, `Customer ${field} is required`);
    }
    sanitized[field] = val;
  }

  if (!EMAIL_REGEX.test(sanitized.email)) {
    throw new ApiError(400, 'Invalid customer email');
  }
  if (!/^\d{10,15}$/.test(sanitized.phone.replace(/[\s+-]/g, ''))) {
    throw new ApiError(400, 'Invalid customer phone number');
  }
  if (!/^\d{6}$/.test(sanitized.pincode)) {
    throw new ApiError(400, 'Pincode must be 6 digits');
  }

  return sanitized;
};

export const createOrder = asyncHandler(async (req, res) => {
  const customer = validateCustomer(req.body.customer);

  const deliveryMethod = req.body.delivery?.method || 'standard';
  if (!['standard', 'express'].includes(deliveryMethod)) {
    throw new ApiError(400, 'Invalid delivery method');
  }

  const paymentMethod = req.body.payment?.method || 'cod';
  if (!['cod', 'card', 'upi'].includes(paymentMethod)) {
    throw new ApiError(400, 'Invalid payment method');
  }

  // Use authenticated user's cart on the server as source of truth,
  // or allow explicit productId+quantity pairs if cart is empty (still verified against DB).
  const cart = await Cart.findOne({ userId: req.user._id });
  let requestedItems = [];

  if (cart && cart.items.length > 0) {
    requestedItems = cart.items.map((item) => ({
      productId: item.product.toString(),
      quantity: item.quantity,
    }));
  } else if (Array.isArray(req.body.items) && req.body.items.length > 0) {
    requestedItems = req.body.items.map((item) => ({
      productId: String(item.productId || ''),
      quantity: Number(item.quantity),
    }));
  }

  if (requestedItems.length === 0) {
    throw new ApiError(400, 'Your cart is empty');
  }

  // Validate and reserve stock atomically per item with rollback on failure
  const reservedItems = [];
  const orderItems = [];

  try {
    for (const reqItem of requestedItems) {
      if (!mongoose.Types.ObjectId.isValid(reqItem.productId)) {
        throw new ApiError(400, 'Invalid product in order');
      }
      if (!Number.isInteger(reqItem.quantity) || reqItem.quantity < 1) {
        throw new ApiError(400, 'Invalid item quantity');
      }

      const updatedProduct = await Product.findOneAndUpdate(
        {
          _id: reqItem.productId,
          isActive: true,
          stock: { $gte: reqItem.quantity },
        },
        { $inc: { stock: -reqItem.quantity } },
        { new: true }
      );

      if (!updatedProduct) {
        const existing = await Product.findById(reqItem.productId);
        if (!existing || !existing.isActive) {
          throw new ApiError(404, 'One or more products are no longer available');
        }
        throw new ApiError(
          400,
          `Insufficient stock for ${existing.name}. Available: ${existing.stock}`
        );
      }

      reservedItems.push({
        productId: updatedProduct._id,
        quantity: reqItem.quantity,
      });

      orderItems.push({
        productId: updatedProduct._id,
        name: updatedProduct.name,
        price: updatedProduct.price,
        quantity: reqItem.quantity,
        image: updatedProduct.image,
      });
    }

    const pricing = calculatePricing(orderItems, deliveryMethod);

    const order = await Order.create({
      orderId: generateOrderId(),
      userId: req.user._id,
      items: orderItems,
      customer,
      delivery: {
        method: deliveryMethod,
        charge: pricing.deliveryCharge,
      },
      pricing,
      payment: {
        method: paymentMethod,
        status: paymentMethod === 'cod' ? 'pending' : 'completed',
      },
      status: 'Placed',
      statusHistory: [
        {
          status: 'Placed',
          note: 'Order placed successfully',
        },
      ],
    });

    if (cart && cart.items.length > 0) {
      cart.items = [];
      await cart.save();
    }

    return res
      .status(201)
      .json(new ApiResponse(201, { order }, 'Order placed successfully'));
  } catch (error) {
    // Rollback any reserved stock
    for (const item of reservedItems) {
      await Product.findByIdAndUpdate(item.productId, {
        $inc: { stock: item.quantity },
      });
    }
    throw error;
  }
});

export const getUserOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ userId: req.user._id }).sort({
    createdAt: -1,
  });

  return res
    .status(200)
    .json(new ApiResponse(200, { orders }, 'Orders fetched successfully'));
});

export const getOrderById = asyncHandler(async (req, res) => {
  const { orderId } = req.params;

  const query = mongoose.Types.ObjectId.isValid(orderId)
    ? { $or: [{ _id: orderId }, { orderId }] }
    : { orderId };

  const order = await Order.findOne(query);

  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  if (
    order.userId.toString() !== req.user._id.toString() &&
    req.user.role !== 'admin'
  ) {
    throw new ApiError(403, 'You do not have permission to view this order');
  }

  return res
    .status(200)
    .json(new ApiResponse(200, { order }, 'Order fetched successfully'));
});

export const cancelOrder = asyncHandler(async (req, res) => {
  const { orderId } = req.params;

  const query = mongoose.Types.ObjectId.isValid(orderId)
    ? { $or: [{ _id: orderId }, { orderId }] }
    : { orderId };

  const order = await Order.findOne(query);

  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  if (
    order.userId.toString() !== req.user._id.toString() &&
    req.user.role !== 'admin'
  ) {
    throw new ApiError(403, 'You do not have permission to cancel this order');
  }

  if (!['Placed', 'Processing'].includes(order.status)) {
    throw new ApiError(
      400,
      `Order cannot be cancelled once it is ${order.status}`
    );
  }

  // Restore stock
  for (const item of order.items) {
    await Product.findByIdAndUpdate(item.productId, {
      $inc: { stock: item.quantity },
    });
  }

  order.status = 'Cancelled';
  order.statusHistory.push({
    status: 'Cancelled',
    note: 'Order cancelled by user',
  });
  await order.save();

  return res
    .status(200)
    .json(new ApiResponse(200, { order }, 'Order cancelled successfully'));
});
