import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { extractWithGemini, normalizeOcrOutput, manualExtraction, responseSchema } from '../src/services/geminiOcrService.js';
import { readPurchaseOrderPdf, textLayerNeedsOcr } from '../src/services/pdfParserService.js';
import { validatePurchaseOrder } from '../src/services/purchaseOrderValidation.js';

const sample = (name) => readFile(new URL(`./fixtures/${name}`, import.meta.url));
const fakeKey = 'test-key-never-sent-to-google';
const quiet = () => {};
function printedPo(overrides = {}) {
  return {
    po_number: 'PO-OCR-004', po_date: '2026-11-21', vendor_name: 'Printed Vendor',
    line_items: [{ sku: 'MC-001', description: 'Printed item', quantity: 2, unit_price: 245.50, line_total: 491 }],
    document_total: 491, ...overrides,
  };
}
const generate = (output) => async () => ({ text: JSON.stringify(output) });

// Tiny valid PDFs let empty/unfamiliar text-layer cases run without an external
// generator. The four supplied original PDFs are also committed as fixtures.
function makePdf(lines = []) {
  const commands = lines.map((line) => `(${line.replace(/[\\()]/g, '\\$&')}) Tj 0 -18 Td`).join('\n');
  const stream = `BT /F1 12 Tf 50 750 Td\n${commands}\nET`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`,
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((body, index) => {
    offsets.push(Buffer.byteLength(pdf));
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.slice(1).map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('');
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(pdf);
}

const expectedItems = [
  { sku: 'MC-001', description: 'Body Wash 200ml', quantity: 500, unitPricePaise: 12000, lineTotalPaise: 6000000 },
  { sku: 'MC-014', description: 'Coffee Face Scrub 100g', quantity: 300, unitPricePaise: 9500, lineTotalPaise: 2850000 },
  { sku: 'HY-203', description: 'Sunscreen SPF50 50ml', quantity: 200, unitPricePaise: 18000, lineTotalPaise: 3600000 },
  { sku: 'MC-027', description: 'Coffee Body Scrub with Arabica Extract and Walnut Shell 250g', quantity: 150, unitPricePaise: 21000, lineTotalPaise: 3150000 },
  { sku: 'HY-118', description: 'Vitamin C Face Serum 30ml', quantity: 400, unitPricePaise: 24550, lineTotalPaise: 9820000 },
];

for (const [name, poNumber, poDate, vendorName, items, total] of [
  ['sample_1_digital.pdf', 'PO-2026-001', '2026-11-15', 'ABC Industries', expectedItems, 25420000],
  ['sample_2_mismatch.pdf', 'PO-2026-003', '2026-11-20', 'XYZ Cosmetics LLP', expectedItems.slice(0, 3), 14250000],
  ['sample_3_resent.pdf', 'PO-2026-001', '2026-11-15', 'ABC Industries', expectedItems, 25420000],
]) {
  test(`${name}: original digital output is unchanged and OCR is never invoked`, async () => {
    let calls = 0;
    const result = await readPurchaseOrderPdf(await sample(name), { ocr: async () => { calls++; throw new Error('Must not use OCR'); } });
    assert.equal(calls, 0);
    assert.deepEqual(result, {
      fields: { poNumber, poDate, vendorName, lineItems: items, documentTotalPaise: total },
      extractionMethod: 'text_layer', warnings: [],
    });
    const validation = validatePurchaseOrder(result.fields);
    assert.equal(validation.valid, name !== 'sample_2_mismatch.pdf');
    if (name === 'sample_2_mismatch.pdf') assert.ok(validation.errors.documentTotalPaise);
  });
}

test('sample 4 invokes Gemini once with its original PDF, strict nullable schema and requested configuration', async () => {
  const bytes = await sample('sample_4_garbled.pdf');
  let calls = 0;
  const result = await readPurchaseOrderPdf(bytes, { ocr: (buffer) => extractWithGemini(buffer, {
    apiKey: fakeKey, log: quiet,
    generateContent: async (params) => {
      calls++;
      assert.equal(params.model, 'gemini-3.8-flash');
      assert.equal(params.config.temperature, 0);
      assert.equal(params.config.responseMimeType, 'application/json');
      assert.deepEqual(params.config.responseSchema, responseSchema);
      assert.ok(params.config.abortSignal instanceof AbortSignal);
      assert.equal(params.config.httpOptions.retryOptions.attempts, 1);
      const inline = params.contents[0].parts[0].inlineData;
      assert.equal(inline.mimeType, 'application/pdf');
      assert.deepEqual(Buffer.from(inline.data, 'base64'), bytes);
      for (const phrase of ['Never calculate', 'Purchase Order No.', 'Order Date', 'Sr.', 'Rs.', 'Grand Total', 'null', 'untrusted']) {
        assert.ok(params.config.systemInstruction.includes(phrase));
      }
      assert.deepEqual(responseSchema.required.sort(), Object.keys(responseSchema.properties).sort());
      for (const schema of Object.values(responseSchema.properties)) assert.equal(schema.nullable, true);
      assert.deepEqual(responseSchema.properties.line_items.items.required.sort(), ['description', 'line_total', 'quantity', 'sku', 'unit_price']);
      return { text: JSON.stringify(printedPo()) };
    },
  }) });
  assert.equal(calls, 1);
  assert.equal(result.extractionMethod, 'ocr');
  assert.equal(result.fields.lineItems[0].unitPricePaise, 24550);
  assert.equal(result.fields.documentTotalPaise, 49100);
  assert.equal(validatePurchaseOrder(result.fields).valid, true);
});

test('empty PDF text invokes OCR; readable unfamiliar templates do not', async () => {
  let calls = 0;
  const ocr = async () => { calls++; return manualExtraction(); };
  await readPurchaseOrderPdf(makePdf(), { ocr });
  assert.equal(calls, 1);
  await readPurchaseOrderPdf(makePdf(['Unfamiliar readable supplier document', 'No recognized purchase labels here']), { ocr });
  assert.equal(calls, 1);
  assert.equal(textLayerNeedsOcr(' -- 1 of 1 -- '), true);
  assert.equal(textLayerNeedsOcr('Readable document without recognized labels'), false);
});

test('invalid file is refused without invoking OCR', async () => {
  let calls = 0;
  await assert.rejects(readPurchaseOrderPdf(Buffer.from('not a PDF'), { ocr: async () => { calls++; } }), { status: 400 });
  assert.equal(calls, 0);
});

test('missing API key returns the empty manual form without invoking Gemini', async () => {
  let calls = 0;
  const result = await extractWithGemini(Buffer.from('unused'), { apiKey: '', generateContent: async () => { calls++; }, log: quiet });
  assert.equal(calls, 0);
  assert.deepEqual(result, manualExtraction());
});

test('sample 4 with no key still offers empty manual entry', async () => {
  const result = await readPurchaseOrderPdf(await sample('sample_4_garbled.pdf'), {
    ocr: (buffer) => extractWithGemini(buffer, { apiKey: '', log: quiet }),
  });
  assert.deepEqual(result, manualExtraction());
});

for (const [name, operation] of [
  ['API failure', async () => { throw new Error('private API key or document content'); }],
  ['invalid JSON', async () => ({ text: '```json invalid```' })],
  ['additional property', generate({ ...printedPo(), status: 'APPROVED' })],
  ['missing required key', generate({ po_number: 'PO-1' })],
  ['numeric string', generate(printedPo({ document_total: '491' }))],
  ['non-finite number', async () => ({ text: JSON.stringify(printedPo()).replace('491}', '1e999}') })],
  ['blocked response', async () => ({ text: JSON.stringify(printedPo()), candidates: [{ finishReason: 'SAFETY' }] })],
]) {
  test(`${name} cleanly returns manual entry without leaking error details`, async () => {
    const logs = [];
    const result = await extractWithGemini(Buffer.from('unused'), { apiKey: fakeKey, generateContent: operation, log: (entry) => logs.push(entry) });
    assert.deepEqual(result, manualExtraction());
    assert.equal(logs.length, 1);
    assert.ok(!JSON.stringify(logs).includes('private API key'));
    assert.ok(!JSON.stringify(logs).includes(fakeKey));
  });
}

test('timeout returns manual entry and aborts the SDK request', async () => {
  let signal;
  const result = await extractWithGemini(Buffer.from('unused'), {
    apiKey: fakeKey, timeoutMs: 5, log: quiet,
    generateContent: async (params) => { signal = params.config.abortSignal; return new Promise(() => {}); },
  });
  assert.deepEqual(result, manualExtraction());
  assert.equal(signal.aborted, true);
});

test('model-specific 404 retries exactly once on gemini-flash-latest with identical configuration', async () => {
  const calls = [];
  const result = await extractWithGemini(Buffer.from('PDF bytes'), {
    apiKey: fakeKey, log: quiet,
    generateContent: async (params) => {
      calls.push(params);
      if (calls.length === 1) throw Object.assign(new Error('models/gemini-3.8-flash is not found'), { status: 404 });
      return { text: JSON.stringify(printedPo()) };
    },
  });
  assert.deepEqual(calls.map((params) => params.model), ['gemini-3.8-flash', 'gemini-flash-latest']);
  assert.deepEqual(calls[0].contents, calls[1].contents);
  assert.strictEqual(calls[0].config, calls[1].config);
  assert.equal(result.extractionMethod, 'ocr');
  assert.equal(validatePurchaseOrder(result.fields).valid, true);
});

for (const [name, status, message] of [
  ['non-model 404', 404, 'The requested file was not found'],
  ['permission failure', 403, 'Model permission denied'],
  ['server error', 500, 'Model server failed'],
]) {
  test(`${name} does not trigger an alternate-model retry`, async () => {
    let calls = 0;
    const result = await extractWithGemini(Buffer.from('unused'), {
      apiKey: fakeKey, log: quiet,
      generateContent: async () => { calls++; throw Object.assign(new Error(message), { status }); },
    });
    assert.equal(calls, 1);
    assert.deepEqual(result, manualExtraction());
  });
}

test('alternate-model failure returns manual entry without a third attempt', async () => {
  const models = [];
  const result = await extractWithGemini(Buffer.from('unused'), {
    apiKey: fakeKey, log: quiet,
    generateContent: async (params) => {
      models.push(params.model);
      throw Object.assign(new Error('Requested model is unavailable'), { status: 404 });
    },
  });
  assert.deepEqual(models, ['gemini-3.8-flash', 'gemini-flash-latest']);
  assert.deepEqual(result, manualExtraction());
});

for (const status of [429, 503]) {
  test(`${status} waits two seconds and retries once on gemini-3.1-flash-lite`, async () => {
    const calls = [];
    const result = await extractWithGemini(Buffer.from('PDF bytes'), {
      apiKey: fakeKey, log: quiet,
      generateContent: async (params) => {
        calls.push({ params, at: performance.now() });
        if (calls.length === 1) throw Object.assign(new Error('Transient model error'), { status });
        return { text: JSON.stringify(printedPo()) };
      },
    });
    assert.deepEqual(calls.map(({ params }) => params.model), ['gemini-3.8-flash', 'gemini-3.1-flash-lite']);
    assert.ok(calls[1].at - calls[0].at >= 1950, 'Retry must wait two seconds');
    assert.strictEqual(calls[0].params.config, calls[1].params.config);
    assert.deepEqual(calls[0].params.contents, calls[1].params.contents);
    assert.equal(result.extractionMethod, 'ocr');
    assert.equal(validatePurchaseOrder(result.fields).valid, true);
  });
}

test('failed transient retry falls back to manual entry without further retries', async () => {
  const models = [];
  const result = await extractWithGemini(Buffer.from('unused'), {
    apiKey: fakeKey, log: quiet,
    generateContent: async (params) => {
      models.push(params.model);
      throw Object.assign(new Error('Transient model error'), { status: 503 });
    },
  });
  assert.deepEqual(models, ['gemini-3.8-flash', 'gemini-3.1-flash-lite']);
  assert.deepEqual(result, manualExtraction());
});

test('overall timeout cancels the two-second wait before a transient retry starts', async () => {
  let calls = 0;
  const result = await extractWithGemini(Buffer.from('unused'), {
    apiKey: fakeKey, timeoutMs: 5, log: quiet,
    generateContent: async () => {
      calls++;
      throw Object.assign(new Error('Transient model error'), { status: 503 });
    },
  });
  assert.equal(calls, 1);
  assert.deepEqual(result, manualExtraction());
});

test('a delayed 404 after the deadline cannot start an alternate-model request', async () => {
  let rejectPrimary;
  let calls = 0;
  const result = await extractWithGemini(Buffer.from('unused'), {
    apiKey: fakeKey, timeoutMs: 5, log: quiet,
    generateContent: async () => {
      calls++;
      return new Promise((_, reject) => { rejectPrimary = reject; });
    },
  });
  rejectPrimary(Object.assign(new Error('Requested model is unavailable'), { status: 404 }));
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(calls, 1);
  assert.deepEqual(result, manualExtraction());
});

test('nulls and incomplete rows are preserved; missing numbers are never calculated', async () => {
  const output = printedPo({
    po_number: null, po_date: null, vendor_name: null, document_total: null,
    line_items: [{ sku: null, description: null, quantity: 2, unit_price: 10, line_total: null }],
  });
  const result = await extractWithGemini(Buffer.from('unused'), { apiKey: fakeKey, generateContent: generate(output), log: quiet });
  assert.equal(result.extractionMethod, 'ocr');
  assert.equal(result.fields.poNumber, '');
  assert.equal(result.fields.lineItems.length, 1);
  assert.equal(result.fields.lineItems[0].lineTotalPaise, null);
  assert.equal(result.fields.documentTotalPaise, null);
  const validation = validatePurchaseOrder(result.fields);
  for (const field of ['poNumber', 'poDate', 'vendorName', 'documentTotalPaise', 'lineItems.0.sku', 'lineItems.0.description', 'lineItems.0.lineTotalPaise']) {
    assert.ok(validation.errors[field], field);
  }
});

test('normalization preserves printed negative numbers and refuses rounding or extra row keys', () => {
  const negative = normalizeOcrOutput(printedPo({ document_total: -10.25 }));
  assert.equal(negative.documentTotalPaise, -1025);
  assert.equal(validatePurchaseOrder(negative).valid, false);
  assert.equal(normalizeOcrOutput(printedPo({ document_total: 1.001 })).documentTotalPaise, null);
  assert.equal(normalizeOcrOutput(printedPo({ document_total: 1e20 })).documentTotalPaise, null);
  assert.throws(() => normalizeOcrOutput(printedPo({ line_items: [{ ...printedPo().line_items[0], approved: true }] })));
});
