import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';

test('health reports OK after a successful database check', async () => {
  let checked = false;
  const app = createApp({ checkDatabase: async () => { checked = true; } });
  const response = await request(app).get('/health');
  assert.equal(checked, true);
  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { status: 'ok', database: 'connected' });
});

test('health returns 503 when the database check fails', async () => {
  const app = createApp({ checkDatabase: async () => { throw new Error('Private connection details'); } });
  const response = await request(app).get('/health');
  assert.equal(response.status, 503);
  assert.deepEqual(response.body, { status: 'error', database: 'unavailable' });
});

test('health returns 503 without a database connection', async () => {
  const response = await request(createApp()).get('/health');
  assert.equal(response.status, 503);
});
