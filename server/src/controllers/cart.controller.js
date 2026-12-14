import mongoose from 'mongoose';
import { Cart } from '../models/Cart.model.js';
import { Product } from '../models/Product.model.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const formatCartResponse = (cartDoc) => {
  if (!cartDoc) {
    return { items: [], subtotal: 0, itemCount: 0 };
  }

  const validItems = (cartDoc.items || [])
    .filter((item) => item.product && item.product.isActive !== false)
    .map((item) => {
      const product = item.product;
      return {
        productId: product._id,
        slug: product.slug,
        name: product.name,
        price: product.price,
        oldPrice: product.oldPrice,
        discount: product.discount,
        image: product.image,
        stock: product.stock,
        category: product.category,
        categoryName: product.categoryName,
        quantity: item.quantity,
        lineTotal: product.price * item.quantity,
      };
    });

  const subtotal = validItems.reduce((sum, item) => sum + item.lineTotal, 0);
  const itemCount = validItems.reduce((sum, item) => sum + item.quantity, 0);

  return { items: validItems, subtotal, itemCount };
};

const getPopulatedCart = async (userId) => {
  const cart = await Cart.findOne({ userId }).populate(
    'items.product',
    'name slug price oldPrice discount image stock category categoryName isActive'
  );
  return formatCartResponse(cart);
};

export const getCart = asyncHandler(async (req, res) => {
  const cartData = await getPopulatedCart(req.user._id);
  return res
    .status(200)
    .json(new ApiResponse(200, cartData, 'Cart fetched successfully'));
});

export const addToCart = asyncHandler(async (req, res) => {
  const { productId, quantity = 1 } = req.body;

  if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
    throw new ApiError(400, 'Valid productId is required');
  }

  const qty = Number(quantity);
  if (!Number.isInteger(qty) || qty < 1) {
    throw new ApiError(400, 'Quantity must be a positive integer');
  }

  const product = await Product.findOne({ _id: productId, isActive: true });
  if (!product) {
    throw new ApiError(404, 'Product not found or unavailable');
  }

  if (product.stock < qty) {
    throw new ApiError(400, `Only ${product.stock} item(s) available in stock`);
  }

  let cart = await Cart.findOne({ userId: req.user._id });
  if (!cart) {
    cart = new Cart({ userId: req.user._id, items: [] });
  }

  const existingIndex = cart.items.findIndex(
    (item) => item.product.toString() === productId
  );

  if (existingIndex >= 0) {
    const newQuantity = cart.items[existingIndex].quantity + qty;
    if (product.stock < newQuantity) {
      throw new ApiError(
        400,
        `Cannot add more. Only ${product.stock} item(s) available in stock`
      );
    }
    cart.items[existingIndex].quantity = newQuantity;
  } else {
    cart.items.push({ product: product._id, quantity: qty });
  }

  await cart.save();
  const cartData = await getPopulatedCart(req.user._id);

  return res
    .status(200)
    .json(new ApiResponse(200, cartData, 'Item added to cart'));
});

export const updateCartItem = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const { quantity } = req.body;

  if (!mongoose.Types.ObjectId.isValid(productId)) {
    throw new ApiError(400, 'Invalid productId');
  }

  const qty = Number(quantity);
  if (!Number.isInteger(qty)) {
    throw new ApiError(400, 'Quantity must be an integer');
  }

  const cart = await Cart.findOne({ userId: req.user._id });
  if (!cart) {
    throw new ApiError(404, 'Cart not found');
  }

  const itemIndex = cart.items.findIndex(
    (item) => item.product.toString() === productId
  );

  if (itemIndex === -1) {
    throw new ApiError(404, 'Item not found in cart');
  }

  if (qty <= 0) {
    cart.items.splice(itemIndex, 1);
  } else {
    const product = await Product.findOne({ _id: productId, isActive: true });
    if (!product) {
      throw new ApiError(404, 'Product not found or unavailable');
    }
    if (product.stock < qty) {
      throw new ApiError(400, `Only ${product.stock} item(s) available in stock`);
    }
    cart.items[itemIndex].quantity = qty;
  }

  await cart.save();
  const cartData = await getPopulatedCart(req.user._id);

  return res
    .status(200)
    .json(new ApiResponse(200, cartData, 'Cart updated successfully'));
});

export const removeFromCart = asyncHandler(async (req, res) => {
  const { productId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(productId)) {
    throw new ApiError(400, 'Invalid productId');
  }

  const cart = await Cart.findOne({ userId: req.user._id });
  if (cart) {
    cart.items = cart.items.filter(
      (item) => item.product.toString() !== productId
    );
    await cart.save();
  }

  const cartData = await getPopulatedCart(req.user._id);

  return res
    .status(200)
    .json(new ApiResponse(200, cartData, 'Item removed from cart'));
});

export const clearCart = asyncHandler(async (req, res) => {
  await Cart.findOneAndUpdate(
    { userId: req.user._id },
    { $set: { items: [] } }
  );

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { items: [], subtotal: 0, itemCount: 0 },
        'Cart cleared successfully'
      )
    );
});
