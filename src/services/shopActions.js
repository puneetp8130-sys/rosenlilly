import { cartApi, wishlistApi } from "./api";
import {
  clearUserCart,
  mapServerCartToLocal,
  saveUserCart,
  saveUserWishlist,
} from "../utils/storage";

export const addToCartAction = async (product, quantity = 1) => {
  const productId = product._id || product.id;
  const cartData = await cartApi.addItem(productId, quantity);
  const mapped = mapServerCartToLocal(cartData);
  saveUserCart(mapped);
  return mapped;
};

export const updateCartQuantityAction = async (productId, newQuantity) => {
  const cartData =
    newQuantity <= 0
      ? await cartApi.removeItem(productId)
      : await cartApi.updateItem(productId, newQuantity);
  const mapped = mapServerCartToLocal(cartData);
  saveUserCart(mapped);
  return mapped;
};

export const removeFromCartAction = async (productId) => {
  const cartData = await cartApi.removeItem(productId);
  const mapped = mapServerCartToLocal(cartData);
  saveUserCart(mapped);
  return mapped;
};

export const clearCartAction = async () => {
  await cartApi.clear();
  clearUserCart();
};

export const toggleWishlistAction = async (product) => {
  const productId = product._id || product.id;
  const { products, added } = await wishlistApi.toggle(productId);
  saveUserWishlist(products);
  return { products, added };
};

export const removeFromWishlistAction = async (productId) => {
  const products = await wishlistApi.remove(productId);
  saveUserWishlist(products);
  return products;
};
