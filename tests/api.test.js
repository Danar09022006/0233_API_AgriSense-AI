import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import env from '../src/config/env.js';
import app from '../src/app.js';
import { isValidUuid, isValidEmail, parseBase64Image } from '../src/utils/validators.js';

let server;
let baseUrl;

test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('validators: UUID, email, and base64 image parsing', () => {
  assert.equal(isValidUuid('550e8400-e29b-41d4-a716-446655440000'), true);
  assert.equal(isValidUuid('not-a-uuid'), false);

  assert.equal(isValidEmail('danar.petani@gmail.com'), true);
  assert.equal(isValidEmail('invalid-email'), false);

  const raw = parseBase64Image('AQIDBA==');
  assert.deepEqual(raw, { mimeType: 'image/jpeg', data: 'AQIDBA==' });

  const dataUri = parseBase64Image('data:image/png;base64,AQIDBA==');
  assert.deepEqual(dataUri, { mimeType: 'image/png', data: 'AQIDBA==' });
});

test('GET / returns service metadata', async () => {
  const res = await fetch(`${baseUrl}/`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.success, true);
  assert.equal(body.health, '/api/health');
});

test('Protected routes return 401 when Authorization header is missing', async () => {
  for (const endpoint of ['/api/plants', '/api/diagnoses', '/api/schedules', '/api/catalog']) {
    const res = await fetch(`${baseUrl}${endpoint}`);
    assert.equal(res.status, 401, `Expected 401 on ${endpoint}`);
  }
});

test('RBAC: user role receives 403 on admin-only endpoints', async () => {
  const userToken = jwt.sign(
    { sub: '550e8400-e29b-41d4-a716-446655440000', email: 'danar.petani@gmail.com', role: 'user' },
    env.jwt.accessSecret,
    { expiresIn: '5m' }
  );

  const catalogRes = await fetch(`${baseUrl}/api/catalog`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${userToken}`,
    },
    body: JSON.stringify({
      disease_name: 'Test',
      host_plant: 'Cabai',
      symptoms: 'Bercak',
      treatment_guide: 'Fungisida',
    }),
  });
  assert.equal(catalogRes.status, 403);

  const verifyRes = await fetch(
    `${baseUrl}/api/diagnoses/f47ac10b-58cc-4372-a567-0e02b2c3d479/verify`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userToken}`,
      },
      body: JSON.stringify({ is_verified_by_expert: true }),
    }
  );
  assert.equal(verifyRes.status, 403);
});

test('POST /api/auth/register validates input before hitting database', async () => {
  const res = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Test', email: 'bad-email', password: '123' }),
  });
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.equal(body.success, false);
});

test('Unknown route returns 404 JSON', async () => {
  const res = await fetch(`${baseUrl}/api/does-not-exist`);
  assert.equal(res.status, 404);
  const body = await res.json();
  assert.equal(body.success, false);
});
