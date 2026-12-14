import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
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
});

describe('Authentication API (/api/v1/users)', () => {
  const sampleUser = {
    name: 'Aarav Sharma',
    email: 'aarav@example.com',
    phone: '9876543210',
    password: 'password123',
  };

  it('registers a new user and does not leak password or refreshToken', async () => {
    const res = await fetch(`${baseUrl}/api/v1/users/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sampleUser),
    });

    assert.equal(res.status, 201);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.data.user.email, sampleUser.email);
    assert.equal(body.data.user.name, sampleUser.name);
    assert.equal(body.data.user.role, 'customer');
    assert.equal(body.data.user.password, undefined);
    assert.equal(body.data.user.refreshToken, undefined);
    assert.ok(body.data.accessToken);

    const cookies = extractCookies(res);
    assert.ok(cookies.accessToken);
    assert.ok(cookies.refreshToken);
  });

  it('rejects duplicate email or phone on registration', async () => {
    await fetch(`${baseUrl}/api/v1/users/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sampleUser),
    });

    const dupRes = await fetch(`${baseUrl}/api/v1/users/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sampleUser),
    });

    assert.equal(dupRes.status, 409);
    const body = await dupRes.json();
    assert.equal(body.success, false);
  });

  it('rejects invalid registration payloads', async () => {
    const res = await fetch(`${baseUrl}/api/v1/users/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'A', email: 'bad-email', phone: '123', password: '12' }),
    });

    assert.equal(res.status, 400);
  });

  it('logs in with valid credentials and rejects invalid credentials', async () => {
    await fetch(`${baseUrl}/api/v1/users/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sampleUser),
    });

    const badPass = await fetch(`${baseUrl}/api/v1/users/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: sampleUser.email, password: 'wrongpassword' }),
    });
    assert.equal(badPass.status, 401);

    const loginRes = await fetch(`${baseUrl}/api/v1/users/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: sampleUser.email, password: sampleUser.password }),
    });
    assert.equal(loginRes.status, 200);
    const body = await loginRes.json();
    assert.equal(body.success, true);
    assert.equal(body.data.user.password, undefined);
    assert.equal(body.data.user.refreshToken, undefined);

    const cookies = extractCookies(loginRes);
    assert.ok(cookies.accessToken);
    assert.ok(cookies.refreshToken);
  });

  it('accesses protected current-user endpoint via cookie and Bearer header', async () => {
    const unauthRes = await fetch(`${baseUrl}/api/v1/users/current-user`);
    assert.equal(unauthRes.status, 401);

    const regRes = await fetch(`${baseUrl}/api/v1/users/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sampleUser),
    });
    const regBody = await regRes.json();
    const cookies = extractCookies(regRes);

    const cookieRes = await fetch(`${baseUrl}/api/v1/users/current-user`, {
      headers: { Cookie: formatCookieHeader(cookies) },
    });
    assert.equal(cookieRes.status, 200);
    const cookieBody = await cookieRes.json();
    assert.equal(cookieBody.data.email, sampleUser.email);

    const bearerRes = await fetch(`${baseUrl}/api/v1/users/current-user`, {
      headers: { Authorization: `Bearer ${regBody.data.accessToken}` },
    });
    assert.equal(bearerRes.status, 200);
  });

  it('updates account details and changes password', async () => {
    const regRes = await fetch(`${baseUrl}/api/v1/users/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sampleUser),
    });
    const cookies = extractCookies(regRes);
    const cookieHeader = formatCookieHeader(cookies);

    const updateRes = await fetch(`${baseUrl}/api/v1/users/update-account`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader,
      },
      body: JSON.stringify({
        name: 'Aarav Updated',
        email: 'aarav.updated@example.com',
        phone: '9988776655',
      }),
    });
    assert.equal(updateRes.status, 200);
    const updateBody = await updateRes.json();
    assert.equal(updateBody.data.name, 'Aarav Updated');
    assert.equal(updateBody.data.email, 'aarav.updated@example.com');

    const pwRes = await fetch(`${baseUrl}/api/v1/users/change-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader,
      },
      body: JSON.stringify({
        oldPassword: sampleUser.password,
        newPassword: 'newpassword456',
      }),
    });
    assert.equal(pwRes.status, 200);

    const loginNewRes = await fetch(`${baseUrl}/api/v1/users/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'aarav.updated@example.com',
        password: 'newpassword456',
      }),
    });
    assert.equal(loginNewRes.status, 200);
  });

  it('refreshes access token and invalidates refresh token on logout', async () => {
    const regRes = await fetch(`${baseUrl}/api/v1/users/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sampleUser),
    });
    const initialCookies = extractCookies(regRes);

    const refreshRes = await fetch(`${baseUrl}/api/v1/users/refresh-token`, {
      method: 'POST',
      headers: { Cookie: formatCookieHeader(initialCookies) },
    });
    assert.equal(refreshRes.status, 200);
    const newCookies = extractCookies(refreshRes);
    assert.ok(newCookies.accessToken);
    assert.ok(newCookies.refreshToken);

    const logoutRes = await fetch(`${baseUrl}/api/v1/users/logout`, {
      method: 'POST',
      headers: { Cookie: formatCookieHeader(newCookies) },
    });
    assert.equal(logoutRes.status, 200);

    const replayRefreshRes = await fetch(`${baseUrl}/api/v1/users/refresh-token`, {
      method: 'POST',
      headers: { Cookie: formatCookieHeader(newCookies) },
    });
    assert.equal(replayRefreshRes.status, 401);
  });
});
