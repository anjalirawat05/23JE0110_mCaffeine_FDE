import test from 'node:test';
import assert from 'node:assert/strict';
import { validatePurchaseOrder, assertPurchaseOrderValid } from '../src/services/purchaseOrderValidation.js';
import { toForm, validateForm } from '../../frontend/src/utils/purchaseOrderForm.js';

const row = () => ({ sku: 'MC-001', description: 'Printed item', quantity: 2, unitPricePaise: 10000, lineTotalPaise: 20000 });
const po = (overrides = {}) => ({ poNumber: 'PO-TEST-001', poDate: '2026-11-21', vendorName: 'Test Vendor', lineItems: [row()], documentTotalPaise: 20000, ...overrides });

test('positive total without items is a warning, not a submission block or a maths pass', () => {
  const input = po({ lineItems: [] });
  const result = assertPurchaseOrderValid(input);
  assert.equal(result.valid, true);
  assert.deepEqual(result.warnings, ['Line items not checked']);
  assert.equal(result.lineItemsChecked, false);
  assert.equal(result.totalsMatch, null);
  assert.equal(result.calculatedTotalPaise, null);
});

test('valid items and totals are checked', () => {
  const result = assertPurchaseOrderValid(po());
  assert.equal(result.lineItemsChecked, true);
  assert.equal(result.totalsMatch, true);
  assert.equal(result.calculatedTotalPaise, 20000);
  assert.deepEqual(result.warnings, []);
});

test('all mismatched rows and document total receive field-level errors', () => {
  const input = po({ lineItems: [
    { ...row(), lineTotalPaise: 25000 },
    { ...row(), sku: 'MC-002', lineTotalPaise: 26000 },
  ], documentTotalPaise: 40000 });
  const result = validatePurchaseOrder(input);
  assert.ok(result.errors['lineItems.0.lineTotalPaise']);
  assert.ok(result.errors['lineItems.1.lineTotalPaise']);
  assert.ok(result.errors.documentTotalPaise);
  assert.equal(result.valid, false);
  assert.throws(() => assertPurchaseOrderValid(input), (error) => {
    assert.equal(error.status, 400);
    assert.deepEqual(error.fieldErrors, result.errors);
    return true;
  });
});

test('one rupee tolerance is inclusive for both row and PO arithmetic', () => {
  assert.equal(validatePurchaseOrder(po({ lineItems: [{ ...row(), lineTotalPaise: 20100 }], documentTotalPaise: 20100 })).valid, true);
  assert.ok(validatePurchaseOrder(po({ lineItems: [{ ...row(), lineTotalPaise: 20101 }], documentTotalPaise: 20101 })).errors['lineItems.0.lineTotalPaise']);
  assert.equal(validatePurchaseOrder(po({ documentTotalPaise: 20100 })).valid, true);
  assert.ok(validatePurchaseOrder(po({ documentTotalPaise: 20101 })).errors.documentTotalPaise);
});

test('decimal quantities use exact paise arithmetic at the tolerance boundary', () => {
  const input = po({ lineItems: [{ ...row(), quantity: 1.001, unitPricePaise: 100000, lineTotalPaise: 100000 }], documentTotalPaise: 100000 });
  assert.equal(validatePurchaseOrder(input).valid, true);
  input.lineItems[0].quantity = 1.00101;
  assert.ok(validatePurchaseOrder(input).errors['lineItems.0.lineTotalPaise']);
  input.lineItems[0] = { ...row(), quantity: 1e-7, unitPricePaise: 10000000, lineTotalPaise: 1 };
  input.documentTotalPaise = 1;
  assert.equal(validatePurchaseOrder(input).valid, true);
});

test('missing headers and invalid dates remain hard blocks even without items', () => {
  for (const [field, value] of [
    ['poNumber', ' '], ['vendorName', null], ['poDate', '2026-02-30'],
    ['poDate', '21-11-2026'], ['documentTotalPaise', null],
    ['documentTotalPaise', -1], ['documentTotalPaise', 0.5],
  ]) {
    const input = po({ lineItems: [], [field]: value });
    assert.ok(validatePurchaseOrder(input).errors[field]);
    assert.throws(() => assertPurchaseOrderValid(input), { status: 400 });
  }
});

test('invalid quantities, prices, missing amounts and item text are hard blocks', () => {
  for (const [field, value] of [
    ['quantity', 0], ['quantity', -1], ['quantity', null], ['quantity', Infinity], ['quantity', '2'], ['quantity', true],
    ['unitPricePaise', 0], ['unitPricePaise', -1], ['unitPricePaise', null], ['unitPricePaise', 0.5],
    ['lineTotalPaise', null], ['lineTotalPaise', -1], ['lineTotalPaise', 0.1], ['sku', ''], ['description', null],
  ]) {
    const result = validatePurchaseOrder(po({ lineItems: [{ ...row(), [field]: value }] }));
    assert.ok(result.errors[`lineItems.0.${field}`], `${field}: ${value}`);
    assert.equal(result.valid, false);
  }
});

test('overflow and malformed item lists cannot pass', () => {
  assert.equal(validatePurchaseOrder(po({ lineItems: null })).valid, false);
  assert.equal(validatePurchaseOrder(po({ lineItems: [null] })).valid, false);
  assert.equal(validatePurchaseOrder(po({ lineItems: [{ ...row(), quantity: 1e308 }] })).valid, false);
  assert.equal(validatePurchaseOrder(po({ lineItems: [
    { ...row(), lineTotalPaise: Number.MAX_SAFE_INTEGER },
    { ...row(), lineTotalPaise: Number.MAX_SAFE_INTEGER },
  ] })).valid, false);
});

test('nullable OCR item fields render as blank inputs without trim errors', () => {
  const input = po({ lineItems: [{ sku: null, description: null, quantity: null, unitPricePaise: null, lineTotalPaise: null }], documentTotalPaise: null });
  const form = toForm(input);
  assert.equal(form.lineItems[0].sku, '');
  assert.equal(form.lineItems[0].description, '');
  assert.equal(form.lineItems[0].quantity, '');
  const validation = validateForm(form);
  assert.equal(validation.valid, false);
  assert.ok(validation.errors['lineItems.0.lineTotalPaise']);
});
