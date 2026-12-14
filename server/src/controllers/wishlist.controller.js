import mongoose from 'mongoose';
import { Product } from '../models/Product.model.js';
import { Wishlist } from '../models/Wishlist.model.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const getPopulatedWishlist = async (userId) => {
  const wishlist = await Wishlist.findOne({ userId }).populate(
    'products',
    'name slug price oldPrice discount rating reviewsCount image category categoryName occasions offer stock isActive'
  );
  const products = (wishlist?.products || []).filter(
    (p) => p && p.isActive !== false
  );
  return { products };
};

export const getWishlist = asyncHandler(async (req, res) => {
  const data = await getPopulatedWishlist(req.user._id);
  return res
    .status(200)
    .json(new ApiResponse(200, data, 'Wishlist fetched successfully'));
});

export const addToWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(productId)) {
    throw new ApiError(400, 'Invalid productId');
  }

  const product = await Product.findOne({ _id: productId, isActive: true });
  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  await Wishlist.findOneAndUpdate(
    { userId: req.user._id },
    { $addToSet: { products: product._id } },
    { upsert: true, new: true }
  );

  const data = await getPopulatedWishlist(req.user._id);
  return res
    .status(200)
    .json(new ApiResponse(200, data, 'Added to wishlist'));
});

export const removeFromWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(productId)) {
    throw new ApiError(400, 'Invalid productId');
  }

  await Wishlist.findOneAndUpdate(
    { userId: req.user._id },
    { $pull: { products: productId } }
  );

  const data = await getPopulatedWishlist(req.user._id);
  return res
    .status(200)
    .json(new ApiResponse(200, data, 'Removed from wishlist'));
});

export const toggleWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(productId)) {
    throw new ApiError(400, 'Invalid productId');
  }

  const product = await Product.findOne({ _id: productId, isActive: true });
  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  let wishlist = await Wishlist.findOne({ userId: req.user._id });
  if (!wishlist) {
    wishlist = new Wishlist({ userId: req.user._id, products: [] });
  }

  const exists = wishlist.products.some((id) => id.toString() === productId);
  if (exists) {
    wishlist.products = wishlist.products.filter(
      (id) => id.toString() !== productId
    );
  } else {
    wishlist.products.push(product._id);
  }

  await wishlist.save();
  const data = await getPopulatedWishlist(req.user._id);

  return res.status(200).json(
    new ApiResponse(
      200,
      { ...data, added: !exists },
      exists ? 'Removed from wishlist' : 'Added to wishlist'
    )
  );
});
