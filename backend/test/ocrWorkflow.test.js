import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { signAccessToken } from '../src/config/jwt.js';
import User from '../src/models/User.js';
import PurchaseOrder from '../src/models/PurchaseOrder.js';
import PdfUpload from '../src/models/PdfUpload.js';
import { uploadPurchaseOrderPdf } from '../src/services/pdfUploadService.js';
import { createPurchaseOrder } from '../src/services/purchaseOrderService.js';
import { normalizeOcrOutput } from '../src/services/geminiOcrService.js';

const originalPdf = { bucket: 'test-private-pos', path: 'test.pdf', filename: 'test.pdf' };
const fields = () => ({
  poNumber: 'PO-OCR-004', poDate: '2026-11-21', vendorName: 'Printed Vendor',
  lineItems: [{ sku: 'MC-001', description: 'Printed Item', quantity: 2, unitPricePaise: 10000, lineTotalPaise: 20000 }],
  documentTotalPaise: 20000,
});
const user = () => new User({ username: 'creator1', passwordHash: 'test-only', roles: ['CREATOR'] });

function env(t, name, value) {
  const previous = process.env[name];
  process.env[name] = value;
  t.after(() => { if (previous === undefined) delete process.env[name]; else process.env[name] = previous; });
}

function auth(t, actor) {
  env(t, 'JWT_SECRET', 'test-only-secret-at-least-32-bytes-long');
  env(t, 'NODE_ENV', 'test');
  env(t, 'AUTH_COOKIE_SAME_SITE', 'lax');
  t.mock.method(User, 'findById', async () => actor);
  return {
    cookie: `po.access=${signAccessToken(actor)}`,
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  };
}

test('OCR upload and digital upload receive identical validation and warnings', async (t) => {
  env(t, 'SUPABASE_STORAGE_BUCKET', originalPdf.bucket);
  t.mock.method(PurchaseOrder, 'exists', async () => null);
  t.mock.method(PdfUpload, 'create', async (input) => {
    const upload = new PdfUpload(input);
    await upload.validate();
    return upload;
  });
  const extracted = fields();
  extracted.lineItems[0].lineTotalPaise = 25000;
  const bucket = { upload: async () => ({ error: null }), remove: async () => ({ error: null }) };
  const results = [];
  for (const extractionMethod of ['text_layer', 'ocr']) {
    results.push(await uploadPurchaseOrderPdf({ buffer: Buffer.from('unused'), originalname: 'source.pdf' }, user(), {
      readPdf: async () => ({ fields: extracted, extractionMethod, warnings: [] }),
      getBucket: () => bucket,
    }));
  }
  assert.deepEqual(results[0].validation, results[1].validation);
  assert.ok(results[1].validation.errors['lineItems.0.lineTotalPaise']);
  assert.ok(results[1].validation.errors.documentTotalPaise);
});

test('DRAFT provenance comes from the OCR upload rather than client input', async (t) => {
  const actor = user();
  const upload = new PdfUpload({ owner: actor._id, originalPdf, extractionMethod: 'ocr' });
  await upload.validate();
  t.mock.method(PdfUpload, 'findOne', async (filter) => {
    assert.equal(String(filter.owner), String(actor._id));
    return upload;
  });
  t.mock.method(PurchaseOrder, 'create', async (input) => {
    const doc = new PurchaseOrder(input);
    await doc.validate();
    return doc;
  });
  const draft = await createPurchaseOrder({ ...fields(), uploadId: upload._id }, actor);
  assert.equal(draft.status, 'DRAFT');
  assert.equal(draft.extractionMethod, 'ocr');
  await assert.rejects(createPurchaseOrder({ ...fields(), uploadId: upload._id, extractionMethod: 'manual' }, actor), { status: 400 });
});

test('server blocks all OCR arithmetic errors and returns fields for red highlights', async (t) => {
  const actor = user();
  const { cookie, origin } = auth(t, actor);
  const data = fields();
  data.lineItems[0].lineTotalPaise = 25000;
  data.lineItems.push({ ...data.lineItems[0], sku: 'MC-002', lineTotalPaise: 26000 });
  const draft = new PurchaseOrder({ ...data, creator: actor._id, originalPdf, extractionMethod: 'ocr', __v: 0 });
  t.mock.method(PurchaseOrder, 'findOne', async () => draft);
  const update = t.mock.method(PurchaseOrder, 'findOneAndUpdate', async () => { throw new Error('Invalid PO must never be submitted'); });
  const response = await request(createApp()).post(`/api/purchase-orders/${draft._id}/submit`)
    .set('Origin', origin).set('Cookie', cookie).send({ totalsMatch: true });
  assert.equal(response.status, 400);
  for (const field of ['lineItems.0.lineTotalPaise', 'lineItems.1.lineTotalPaise', 'documentTotalPaise']) {
    assert.ok(response.body.errors[field]);
    assert.ok(response.body.fields.includes(field));
  }
  assert.equal(update.mock.callCount(), 0);
});

test('manual entry without line items submits with the explicit warning', async (t) => {
  const actor = user();
  const { cookie, origin } = auth(t, actor);
  const draft = new PurchaseOrder({ ...fields(), lineItems: [], creator: actor._id, originalPdf, extractionMethod: 'manual', __v: 0 });
  t.mock.method(PurchaseOrder, 'findOne', async () => draft);
  t.mock.method(PurchaseOrder, 'findOneAndUpdate', async (filter, update) => {
    assert.equal(filter.status, 'DRAFT');
    assert.equal(update.$set.status, 'SUBMITTED');
    assert.equal(update.$push.actionHistory.action, 'SUBMIT');
    return new PurchaseOrder({ ...draft.toObject(), status: 'SUBMITTED' });
  });
  const response = await request(createApp()).post(`/api/purchase-orders/${draft._id}/submit`)
    .set('Origin', origin).set('Cookie', cookie);
  assert.equal(response.status, 200);
  assert.equal(response.body.purchaseOrder.status, 'SUBMITTED');
  assert.deepEqual(response.body.warnings, ['Line items not checked']);
});

test('incomplete OCR values cannot submit even when the client claims checks passed', async (t) => {
  const actor = user();
  const { cookie, origin } = auth(t, actor);
  const data = normalizeOcrOutput({
    po_number: null, po_date: '2026-02-30', vendor_name: null, document_total: null,
    line_items: [{ sku: null, description: null, quantity: 0, unit_price: -10, line_total: null }],
  });
  const draft = new PurchaseOrder({ ...data, creator: actor._id, originalPdf, extractionMethod: 'ocr', __v: 0 });
  t.mock.method(PurchaseOrder, 'findOne', async () => draft);
  const update = t.mock.method(PurchaseOrder, 'findOneAndUpdate', async () => null);
  const response = await request(createApp()).post(`/api/purchase-orders/${draft._id}/submit`)
    .set('Origin', origin).set('Cookie', cookie).send({ valid: true, errors: {} });
  assert.equal(response.status, 400);
  for (const field of ['poNumber', 'poDate', 'vendorName', 'documentTotalPaise', 'lineItems.0.quantity', 'lineItems.0.unitPricePaise']) {
    assert.ok(response.body.errors[field]);
  }
  assert.equal(update.mock.callCount(), 0);
});

test('PO-number uniqueness remains global and OCR duplicate writes return only a safe 409', async (t) => {
  const uniqueIndex = PurchaseOrder.schema.indexes().find(([index, options]) => index.poNumber === 1 && options.unique);
  assert.ok(uniqueIndex);
  assert.deepEqual(uniqueIndex[0], { poNumber: 1 });
  const actor = user();
  const { cookie, origin } = auth(t, actor);
  const upload = new PdfUpload({ owner: actor._id, originalPdf, extractionMethod: 'ocr' });
  t.mock.method(PdfUpload, 'findOne', async () => upload);
  t.mock.method(PurchaseOrder, 'create', async () => {
    throw Object.assign(new Error('Private owner and supplier details'), {
      code: 11000, keyPattern: { poNumber: 1 }, keyValue: { poNumber: 'SECRET-PO' },
    });
  });
  const response = await request(createApp()).post('/api/purchase-orders')
    .set('Origin', origin).set('Cookie', cookie).send({ ...fields(), uploadId: upload._id });
  assert.equal(response.status, 409);
  assert.deepEqual(response.body, { message: 'PO number already exists' });
});

test('OCR duplicate detection before upload does not leak or write a cloud object', async (t) => {
  t.mock.method(PurchaseOrder, 'exists', async (filter) => {
    assert.deepEqual(filter, { poNumber: fields().poNumber });
    return { _id: new mongoose.Types.ObjectId() };
  });
  let accessedStorage = false;
  await assert.rejects(uploadPurchaseOrderPdf({ buffer: Buffer.from('unused') }, user(), {
    readPdf: async () => ({ fields: fields(), extractionMethod: 'ocr', warnings: [] }),
    getBucket: () => { accessedStorage = true; },
  }), (error) => error.status === 409 && error.message === 'PO number already exists');
  assert.equal(accessedStorage, false);
});
