const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

const TOKEN_STORAGE_KEY = 'rosenlilly_access_token';

export const getAccessToken = () => {
  try {
    return sessionStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
};

export const setAccessToken = (token) => {
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
};

let refreshPromise = null;

async function refreshSession() {
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE_URL}/users/refresh-token`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
    })
      .then(async (res) => {
        if (!res.ok) {
          setAccessToken(null);
          return false;
        }
        const json = await res.json();
        if (json?.data?.accessToken) {
          setAccessToken(json.data.accessToken);
        }
        return true;
      })
      .catch(() => {
        setAccessToken(null);
        return false;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

async function request(path, options = {}, retry = true) {
  const token = getAccessToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (
    response.status === 401 &&
    retry &&
    !path.includes('/users/login') &&
    !path.includes('/users/register') &&
    !path.includes('/users/refresh-token')
  ) {
    const refreshed = await refreshSession();
    if (refreshed) {
      return request(path, options, false);
    }
  }

  let data;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const error = new Error(data?.message || 'Something went wrong');
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const normalizeProduct = (product) => {
  if (!product) return null;
  return {
    ...product,
    id: product._id || product.id,
  };
};

export const normalizeUser = (user) => {
  if (!user) return null;
  return {
    id: user._id || user.id,
    _id: user._id || user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role || 'customer',
  };
};

export const authApi = {
  register: async (payload) => {
    const res = await request('/users/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (res?.data?.accessToken) {
      setAccessToken(res.data.accessToken);
    }
    return {
      user: normalizeUser(res?.data?.user),
      accessToken: res?.data?.accessToken,
    };
  },
  login: async (payload) => {
    const res = await request('/users/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (res?.data?.accessToken) {
      setAccessToken(res.data.accessToken);
    }
    return {
      user: normalizeUser(res?.data?.user),
      accessToken: res?.data?.accessToken,
    };
  },
  logout: async () => {
    try {
      await request('/users/logout', { method: 'POST' }, false);
    } finally {
      setAccessToken(null);
    }
  },
  getCurrentUser: async () => {
    const res = await request('/users/current-user');
    return normalizeUser(res?.data);
  },
  updateAccount: async (payload) => {
    const res = await request('/users/update-account', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return normalizeUser(res?.data);
  },
  changePassword: async (payload) => {
    return request('/users/change-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};

export const categoriesApi = {
  list: async () => {
    const res = await request('/categories');
    return res?.data?.categories || [];
  },
  getBySlug: async (slug) => {
    const res = await request(`/categories/${encodeURIComponent(slug)}`);
    return res?.data?.category || null;
  },
};

export const productsApi = {
  list: async (params = {}) => {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        searchParams.set(key, String(value));
      }
    });
    const qs = searchParams.toString();
    const res = await request(`/products${qs ? `?${qs}` : ''}`);
    return {
      products: (res?.data?.products || []).map(normalizeProduct),
      pagination: res?.data?.pagination || null,
    };
  },
  getByIdOrSlug: async (idOrSlug) => {
    const res = await request(`/products/${encodeURIComponent(idOrSlug)}`);
    return normalizeProduct(res?.data?.product);
  },
};

export const cartApi = {
  get: async () => {
    const res = await request('/cart');
    return res?.data || { items: [], subtotal: 0, itemCount: 0 };
  },
  addItem: async (productId, quantity = 1) => {
    const res = await request('/cart/items', {
      method: 'POST',
      body: JSON.stringify({ productId, quantity }),
    });
    return res?.data;
  },
  updateItem: async (productId, quantity) => {
    const res = await request(`/cart/items/${encodeURIComponent(productId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ quantity }),
    });
    return res?.data;
  },
  removeItem: async (productId) => {
    const res = await request(`/cart/items/${encodeURIComponent(productId)}`, {
      method: 'DELETE',
    });
    return res?.data;
  },
  clear: async () => {
    const res = await request('/cart', { method: 'DELETE' });
    return res?.data;
  },
};

export const wishlistApi = {
  get: async () => {
    const res = await request('/wishlist');
    return (res?.data?.products || []).map(normalizeProduct);
  },
  toggle: async (productId) => {
    const res = await request(`/wishlist/${encodeURIComponent(productId)}/toggle`, {
      method: 'POST',
    });
    return {
      products: (res?.data?.products || []).map(normalizeProduct),
      added: Boolean(res?.data?.added),
    };
  },
  remove: async (productId) => {
    const res = await request(`/wishlist/${encodeURIComponent(productId)}`, {
      method: 'DELETE',
    });
    return (res?.data?.products || []).map(normalizeProduct);
  },
};

export const normalizeOrder = (order) => {
  if (!order) return null;
  const paymentMethod =
    typeof order.payment === 'string'
      ? order.payment
      : order.payment?.method || 'cod';
  const deliveryMethod =
    typeof order.delivery === 'string'
      ? order.delivery
      : order.delivery?.method || 'standard';
  return {
    ...order,
    id: order.orderId || order._id || order.id,
    orderId: order.orderId || order._id || order.id,
    subtotal: order.pricing?.subtotal ?? order.subtotal ?? 0,
    discount: order.pricing?.discount ?? order.discount ?? 0,
    deliveryCharge:
      order.pricing?.deliveryCharge ??
      order.delivery?.charge ??
      order.deliveryCharge ??
      0,
    total: order.pricing?.total ?? order.total ?? 0,
    payment: paymentMethod,
    paymentMethod:
      paymentMethod === 'cod'
        ? 'Cash on Delivery'
        : paymentMethod === 'card'
          ? 'Credit / Debit Card'
          : 'UPI',
    delivery: deliveryMethod,
    deliveryMethod,
  };
};

export const ordersApi = {
  create: async (payload) => {
    const res = await request('/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return normalizeOrder(res?.data?.order);
  },
  list: async () => {
    const res = await request('/orders');
    return (res?.data?.orders || []).map(normalizeOrder);
  },
  getById: async (orderId) => {
    const res = await request(`/orders/${encodeURIComponent(orderId)}`);
    return normalizeOrder(res?.data?.order);
  },
  cancel: async (orderId) => {
    const res = await request(`/orders/${encodeURIComponent(orderId)}/cancel`, {
      method: 'POST',
    });
    return normalizeOrder(res?.data?.order);
  },
};
