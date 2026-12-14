import { setAccessToken } from "../services/api";

// ==========================================
// AUTH / CURRENT USER (Sanitized session cache — no passwords)
// ==========================================

export const getCurrentUser = () => {
  try {
    const user = JSON.parse(localStorage.getItem("currentUser"));
    if (!user) return null;
    return {
      ...user,
      id: user.id || user._id,
    };
  } catch (error) {
    console.error("Error reading currentUser:", error);
    return null;
  }
};

export const setCurrentUser = (user) => {
  try {
    if (!user) {
      localStorage.removeItem("currentUser");
    } else {
      const sanitized = {
        id: user.id || user._id,
        _id: user._id || user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role || "customer",
      };
      localStorage.setItem("currentUser", JSON.stringify(sanitized));
    }

    window.dispatchEvent(new Event("authChange"));
    window.dispatchEvent(new Event("userChange"));

    return true;
  } catch (error) {
    console.error("Error saving currentUser:", error);
    return false;
  }
};

// ==========================================
// USER KEY
// ==========================================

const getUserKey = () => {
  const user = getCurrentUser();
  if (!user?.id) return null;
  return user.id;
};

// ==========================================
// CART (Local cache synced with backend)
// ==========================================

export const mapServerCartToLocal = (cartData) => {
  const items = cartData?.items || [];
  return items.map((item) => ({
    id: item.productId,
    productId: item.productId,
    slug: item.slug,
    name: item.name,
    price: item.price,
    oldPrice: item.oldPrice,
    discount: item.discount,
    image: item.image,
    stock: item.stock,
    category: item.category,
    categoryName: item.categoryName,
    quantity: item.quantity,
  }));
};

export const getCartKey = (customUserId) => {
  const userId = customUserId || getUserKey();
  return userId ? `cart_${userId}` : null;
};

export const getUserCart = () => {
  const key = getCartKey();
  if (!key) return [];

  try {
    const cart = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(cart) ? cart : [];
  } catch (error) {
    console.error("Error reading cart:", error);
    return [];
  }
};

export const saveUserCart = (cart) => {
  const key = getCartKey();
  if (!key) return false;

  localStorage.setItem(key, JSON.stringify(cart));
  window.dispatchEvent(new Event("cartChange"));
  return true;
};

export const clearUserCart = () => {
  const key = getCartKey();
  if (!key) return false;

  localStorage.removeItem(key);
  window.dispatchEvent(new Event("cartChange"));
  return true;
};

// ==========================================
// WISHLIST (Local cache synced with backend)
// ==========================================

export const getWishlistKey = (customUserId) => {
  const userId = customUserId || getUserKey();
  return userId ? `wishlist_${userId}` : null;
};

export const getUserWishlist = () => {
  const key = getWishlistKey();
  if (!key) return [];

  try {
    const wishlist = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(wishlist) ? wishlist : [];
  } catch (error) {
    console.error("Error reading wishlist:", error);
    return [];
  }
};

export const saveUserWishlist = (wishlist) => {
  const key = getWishlistKey();
  if (!key) return false;

  localStorage.setItem(key, JSON.stringify(wishlist));
  window.dispatchEvent(new Event("wishlistChange"));
  return true;
};

// ==========================================
// ORDERS (Local cache synced with backend)
// ==========================================

export const getOrders = () => {
  try {
    const orders = JSON.parse(localStorage.getItem("orders") || "[]");
    return Array.isArray(orders) ? orders : [];
  } catch (error) {
    console.error("Error reading orders:", error);
    return [];
  }
};

export const saveOrders = (orders) => {
  try {
    localStorage.setItem("orders", JSON.stringify(orders));
    window.dispatchEvent(new Event("ordersChange"));
    return true;
  } catch (error) {
    console.error("Error saving orders:", error);
    return false;
  }
};

export const getUserOrders = (userId) => {
  const targetUserId = userId ?? getCurrentUser()?.id;
  if (!targetUserId) return [];

  const orders = getOrders();
  return orders.filter(
    (order) => String(order.userId) === String(targetUserId)
  );
};

// ==========================================
// LOGOUT
// ==========================================

export const logoutUser = () => {
  localStorage.removeItem("currentUser");
  setAccessToken(null);

  window.dispatchEvent(new Event("authChange"));
  window.dispatchEvent(new Event("cartChange"));
  window.dispatchEvent(new Event("wishlistChange"));
};
