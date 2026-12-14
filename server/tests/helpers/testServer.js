import mongoose from 'mongoose';
import { User } from '../../src/models/User.model.js';
import { Category } from '../../src/models/Category.model.js';
import { Product } from '../../src/models/Product.model.js';
import { Cart } from '../../src/models/Cart.model.js';
import { Wishlist } from '../../src/models/Wishlist.model.js';
import { Order } from '../../src/models/Order.model.js';

let httpServer;
let baseUrl;

const stores = {
  User: [],
  Category: [],
  Product: [],
  Cart: [],
  Wishlist: [],
  Order: [],
};

function cloneValue(val) {
  if (val instanceof mongoose.Types.ObjectId) return val;
  if (val instanceof Date) return new Date(val);
  if (Array.isArray(val)) return val.map(cloneValue);
  if (val && typeof val === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      out[k] = cloneValue(v);
    }
    return out;
  }
  return val;
}

function matchesCondition(docVal, cond) {
  if (cond && typeof cond === 'object' && !(cond instanceof RegExp) && !(cond instanceof mongoose.Types.ObjectId)) {
    if ('$ne' in cond) return String(docVal) !== String(cond.$ne);
    if ('$gte' in cond) return Number(docVal) >= Number(cond.$gte);
    if ('$in' in cond) return cond.$in.some((v) => String(v) === String(docVal));
  }
  if (cond instanceof RegExp) {
    if (Array.isArray(docVal)) return docVal.some((v) => cond.test(String(v)));
    return cond.test(String(docVal ?? ''));
  }
  if (Array.isArray(docVal)) {
    return docVal.some((v) => String(v) === String(cond));
  }
  if (docVal instanceof mongoose.Types.ObjectId || cond instanceof mongoose.Types.ObjectId) {
    return String(docVal) === String(cond);
  }
  return docVal === cond;
}

function matchesFilter(doc, filter = {}) {
  for (const [key, val] of Object.entries(filter)) {
    if (key === '$or') {
      if (!val.some((sub) => matchesFilter(doc, sub))) return false;
      continue;
    }
    if (!matchesCondition(doc[key], val)) return false;
  }
  return true;
}

function makeQuery(items, isSingle = false, modelName = '') {
  let result = items;
  let selectStr = '';
  let sortObj = null;
  let skipNum = 0;
  let limitNum = null;
  let populateField = null;

  const exec = async () => {
    let data = [...result];

    if (sortObj) {
      const entries = Object.entries(sortObj);
      data.sort((a, b) => {
        for (const [k, dir] of entries) {
          const av = a[k] ?? 0;
          const bv = b[k] ?? 0;
          if (av < bv) return -1 * dir;
          if (av > bv) return 1 * dir;
        }
        return 0;
      });
    }

    if (skipNum) data = data.slice(skipNum);
    if (limitNum !== null) data = data.slice(0, limitNum);

    const applyPopulate = (doc) => {
      if (!doc || !populateField) return doc;
      const cloned = new (doc.constructor)(doc.toObject());
      cloned._id = doc._id;
      cloned.isNew = false;
      if (modelName === 'Cart' && populateField === 'items.product') {
        cloned.items = (doc.items || []).map((item) => {
          const prod = stores.Product.find((p) => String(p._id) === String(item.product));
          return { ...item.toObject(), product: prod || null };
        });
      } else if (modelName === 'Wishlist' && populateField === 'products') {
        cloned.products = (doc.products || [])
          .map((pid) => stores.Product.find((p) => String(p._id) === String(pid)) || null)
          .filter(Boolean);
      } else if (modelName === 'Order' && populateField === 'userId') {
        const user = stores.User.find((u) => String(u._id) === String(doc.userId));
        if (user) {
          cloned.set('userId', { _id: user._id, name: user.name, email: user.email, phone: user.phone }, { strict: false });
        }
      }
      return cloned;
    };

    const applySelect = (doc) => {
      if (!doc) return null;
      if (!selectStr) return doc;
      // Only handle +password / +refreshToken or -field
      if (selectStr.includes('+password') || selectStr.includes('+refreshToken')) {
        return doc;
      }
      return doc;
    };

    if (isSingle) {
      const first = data[0] || null;
      return applySelect(applyPopulate(first));
    }
    return data.map((d) => applySelect(applyPopulate(d)));
  };

  const query = {
    select(s) {
      selectStr = s;
      return query;
    },
    sort(s) {
      sortObj = s;
      return query;
    },
    skip(n) {
      skipNum = n;
      return query;
    },
    limit(n) {
      limitNum = n;
      return query;
    },
    populate(field) {
      populateField = field;
      return query;
    },
    then(resolve, reject) {
      return exec().then(resolve, reject);
    },
  };
  return query;
}

function patchModel(Model, name) {
  const store = stores[name];

  Model.prototype.save = async function () {
    // Run pre-save password hash for User
    if (name === 'User' && this.isModified('password')) {
      const bcryptjs = (await import('bcryptjs')).default;
      if (!String(this.password).startsWith('$2')) {
        this.password = await bcryptjs.hash(this.password, 10);
      }
    }
    const idx = store.findIndex((d) => String(d._id) === String(this._id));
    if (idx >= 0) {
      store[idx] = this;
    } else {
      store.push(this);
    }
    return this;
  };

  Model.create = async (data) => {
    const doc = new Model(data);
    await doc.save();
    return doc;
  };

  Model.insertMany = async (arr) => {
    const docs = [];
    for (const item of arr) {
      docs.push(await Model.create(item));
    }
    return docs;
  };

  Model.find = (filter = {}) => {
    const matched = store.filter((d) => matchesFilter(d, filter));
    return makeQuery(matched, false, name);
  };

  Model.findOne = (filter = {}) => {
    const matched = store.filter((d) => matchesFilter(d, filter));
    return makeQuery(matched, true, name);
  };

  Model.findById = (id) => {
    const matched = store.filter((d) => String(d._id) === String(id));
    return makeQuery(matched, true, name);
  };

  Model.countDocuments = async (filter = {}) => {
    return store.filter((d) => matchesFilter(d, filter)).length;
  };

  Model.findByIdAndUpdate = async (id, update = {}, opts = {}) => {
    const doc = store.find((d) => String(d._id) === String(id));
    if (!doc) return null;
    applyUpdate(doc, update);
    await doc.save();
    return doc;
  };

  Model.findOneAndUpdate = async (filter = {}, update = {}, opts = {}) => {
    let doc = store.find((d) => matchesFilter(d, filter));
    if (!doc) {
      if (opts.upsert) {
        doc = new Model({ ...filter });
      } else {
        return null;
      }
    }
    applyUpdate(doc, update);
    await doc.save();
    return doc;
  };
}

function applyUpdate(doc, update) {
  for (const [k, v] of Object.entries(update)) {
    if (!k.startsWith('$')) {
      doc[k] = cloneValue(v);
    }
  }
  if (update.$set) {
    for (const [k, v] of Object.entries(update.$set)) {
      doc[k] = cloneValue(v);
    }
  }
  if (update.$unset) {
    for (const k of Object.keys(update.$unset)) {
      doc[k] = undefined;
    }
  }
  if (update.$inc) {
    for (const [k, v] of Object.entries(update.$inc)) {
      doc[k] = (doc[k] || 0) + v;
    }
  }
  if (update.$addToSet) {
    for (const [k, v] of Object.entries(update.$addToSet)) {
      if (!Array.isArray(doc[k])) doc[k] = [];
      if (!doc[k].some((item) => String(item) === String(v))) {
        doc[k].push(v);
      }
    }
  }
  if (update.$pull) {
    for (const [k, v] of Object.entries(update.$pull)) {
      if (Array.isArray(doc[k])) {
        doc[k] = doc[k].filter((item) => String(item) !== String(v));
      }
    }
  }
}

export async function startTestServer() {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET =
    process.env.JWT_SECRET || 'test-jwt-secret-key-for-rosenlilly-tests';
  process.env.REFRESH_TOKEN_SECRET =
    process.env.REFRESH_TOKEN_SECRET || 'test-refresh-secret-key-for-rosenlilly-tests';

  patchModel(User, 'User');
  patchModel(Category, 'Category');
  patchModel(Product, 'Product');
  patchModel(Cart, 'Cart');
  patchModel(Wishlist, 'Wishlist');
  patchModel(Order, 'Order');

  const { default: app } = await import('../../src/app.js');

  await new Promise((resolve) => {
    httpServer = app.listen(0, '127.0.0.1', () => {
      const address = httpServer.address();
      baseUrl = `http://127.0.0.1:${address.port}`;
      resolve();
    });
  });

  return { baseUrl, mongoose };
}

export async function clearDatabase() {
  for (const key of Object.keys(stores)) {
    stores[key].length = 0;
  }
}

export async function stopTestServer() {
  if (httpServer) {
    await new Promise((resolve) => httpServer.close(resolve));
  }
}

export function extractCookies(response) {
  const setCookieHeaders = response.headers.getSetCookie
    ? response.headers.getSetCookie()
    : [];
  const cookies = {};
  for (const header of setCookieHeaders) {
    const [pair] = header.split(';');
    const eqIndex = pair.indexOf('=');
    if (eqIndex > 0) {
      const name = pair.slice(0, eqIndex).trim();
      const value = pair.slice(eqIndex + 1).trim();
      cookies[name] = value;
    }
  }
  return cookies;
}

export function formatCookieHeader(cookies) {
  return Object.entries(cookies)
    .filter(([, value]) => value !== '')
    .map(([key, value]) => `${key}=${value}`)
    .join('; ');
}
