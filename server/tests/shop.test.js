import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import categoriesSeedData from '../src/seeds/categories.seed.js';
import productsSeedData from '../src/seeds/products.seed.js';
import { Category } from '../src/models/Category.model.js';
import { Product } from '../src/models/Product.model.js';
import { User } from '../src/models/User.model.js';
import {
  clearDatabase,
  extractCookies,
  formatCookieHeader,
  startTestServer,
  stopTestServer,
} from './helpers/testServer.js';

let baseUrl;

before(async () => {
  const ctx = await startTestServer();
  baseUrl = ctx.baseUrl;
});

after(async () => {
  await stopTestServer();
});

beforeEach(async () => {
  await clearDatabase();
  await Category.insertMany(categoriesSeedData);
  await Product.insertMany(productsSeedData);
});

async function registerAndGetCookies(userOverrides = {}) {
  const payload = {
    name: 'Test Shopper',
    email: 'shopper@example.com',
    phone: '9876543211',
    password: 'password123',
    ...userOverrides,
  };
  const res = await fetch(`${baseUrl}/api/v1/users/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const body = await res.json();
  const cookies = extractCookies(res);
  return { user: body.data.user, cookieHeader: formatCookieHeader(cookies) };
}

describe('Catalogue, Cart, Wishlist, Orders & Admin APIs', () => {
  it('lists categories and filters/searches/sorts products', async () => {
    const catRes = await fetch(`${baseUrl}/api/v1/categories`);
    assert.equal(catRes.status, 200);
    const catBody = await catRes.json();
    assert.equal(catBody.data.categories.length, 6);

    const prodRes = await fetch(`${baseUrl}/api/v1/products?category=roses&sort=price-asc`);
    assert.equal(prodRes.status, 200);
    const prodBody = await prodRes.json();
    assert.equal(prodBody.data.products.length, 2);
    assert.ok(prodBody.data.products[0].price <= prodBody.data.products[1].price);

    const searchRes = await fetch(`${baseUrl}/api/v1/products?q=orchid`);
    const searchBody = await searchRes.json();
    assert.equal(searchBody.data.products.length, 1);
    assert.equal(searchBody.data.products[0].slug, 'purple-orchid-elegance');

    const detailRes = await fetch(`${baseUrl}/api/v1/products/premium-red-roses`);
    assert.equal(detailRes.status, 200);
    const detailBody = await detailRes.json();
    assert.equal(detailBody.data.product.name, 'Premium Red Roses');
  });

  it('manages authenticated cart and wishlist with stock validation', async () => {
    const { cookieHeader } = await registerAndGetCookies();
    const product = await Product.findOne({ slug: 'premium-red-roses' });

    // Unauthenticated cart access rejected
    const unauthCart = await fetch(`${baseUrl}/api/v1/cart`);
    assert.equal(unauthCart.status, 401);

    // Add to cart
    const addRes = await fetch(`${baseUrl}/api/v1/cart/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
      body: JSON.stringify({ productId: product._id.toString(), quantity: 2 }),
    });
    assert.equal(addRes.status, 200);
    const addBody = await addRes.json();
    assert.equal(addBody.data.itemCount, 2);
    assert.equal(addBody.data.subtotal, product.price * 2);

    // Exceed stock rejected
    const overStockRes = await fetch(`${baseUrl}/api/v1/cart/items/${product._id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
      body: JSON.stringify({ quantity: 9999 }),
    });
    assert.equal(overStockRes.status, 400);

    // Toggle wishlist
    const wishRes = await fetch(`${baseUrl}/api/v1/wishlist/${product._id}/toggle`, {
      method: 'POST',
      headers: { Cookie: cookieHeader },
    });
    assert.equal(wishRes.status, 200);
    const wishBody = await wishRes.json();
    assert.equal(wishBody.data.added, true);
    assert.equal(wishBody.data.products.length, 1);
  });

  it('creates order with server-side pricing, reserves stock, enforces ownership, and cancels', async () => {
    const { cookieHeader } = await registerAndGetCookies();
    const { cookieHeader: otherCookie } = await registerAndGetCookies({
      email: 'other@example.com',
      phone: '9876543299',
    });

    const product = await Product.findOne({ slug: 'classic-red-rose-bouquet' }); // price 1099, stock 55
    const initialStock = product.stock;

    // Add 2 items (subtotal = 2198 >= 2000 -> 10% discount = 220, standard delivery = 0 -> total = 1978)
    await fetch(`${baseUrl}/api/v1/cart/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
      body: JSON.stringify({ productId: product._id.toString(), quantity: 2 }),
    });

    const orderRes = await fetch(`${baseUrl}/api/v1/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
      body: JSON.stringify({
        customer: {
          firstName: 'Test',
          lastName: 'Shopper',
          email: 'shopper@example.com',
          phone: '9876543211',
          address: '123 Rose Lane',
          city: 'Mumbai',
          state: 'Maharashtra',
          pincode: '400001',
        },
        delivery: { method: 'standard' },
        payment: { method: 'cod' },
        // Attempt to tamper with pricing on client: should be ignored
        pricing: { total: 1 },
      }),
    });

    assert.equal(orderRes.status, 201);
    const orderBody = await orderRes.json();
    const order = orderBody.data.order;
    assert.equal(order.pricing.subtotal, 2198);
    assert.equal(order.pricing.discount, 220);
    assert.equal(order.pricing.deliveryCharge, 0);
    assert.equal(order.pricing.total, 1978);

    // Stock decremented
    const updatedProduct = await Product.findById(product._id);
    assert.equal(updatedProduct.stock, initialStock - 2);

    // Cart cleared
    const cartRes = await fetch(`${baseUrl}/api/v1/cart`, {
      headers: { Cookie: cookieHeader },
    });
    const cartBody = await cartRes.json();
    assert.equal(cartBody.data.items.length, 0);

    // Other user cannot access order
    const forbiddenRes = await fetch(`${baseUrl}/api/v1/orders/${order.orderId}`, {
      headers: { Cookie: otherCookie },
    });
    assert.equal(forbiddenRes.status, 403);

    // Owner can cancel order and stock is restored
    const cancelRes = await fetch(`${baseUrl}/api/v1/orders/${order.orderId}/cancel`, {
      method: 'POST',
      headers: { Cookie: cookieHeader },
    });
    assert.equal(cancelRes.status, 200);
    const restoredProduct = await Product.findById(product._id);
    assert.equal(restoredProduct.stock, initialStock);
  });

  it('enforces admin role on admin endpoints', async () => {
    const { user, cookieHeader } = await registerAndGetCookies();

    const customerAdminRes = await fetch(`${baseUrl}/api/v1/admin/orders`, {
      headers: { Cookie: cookieHeader },
    });
    assert.equal(customerAdminRes.status, 403);

    await User.findByIdAndUpdate(user._id, { role: 'admin' });

    const adminRes = await fetch(`${baseUrl}/api/v1/admin/orders`, {
      headers: { Cookie: cookieHeader },
    });
    assert.equal(adminRes.status, 200);
  });
});
