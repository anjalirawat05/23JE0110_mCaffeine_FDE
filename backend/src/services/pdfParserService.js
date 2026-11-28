import { PDFParse } from 'pdf-parse';
import { extractWithGemini, manualExtraction } from './geminiOcrService.js';

export function parseMoney(value) {
  const match = String(value).trim().match(
    /^(?:₹|Rs\.?|INR)?\s*([\d,]+)(?:\.(\d{1,2}))?$/i,
  );
  if (!match) return null;
  const whole = match[1].replaceAll(',', '');
  const fraction = (match[2] || '').padEnd(2, '0');
  const paise = BigInt(whole) * 100n + BigInt(fraction);
  if (paise > BigInt(Number.MAX_SAFE_INTEGER)) return null;
  return Number(paise);
}

export function parseDate(value) {
  if (!value) return '';
  const months = {
    jan: 1, feb: 2, mar: 3, apr: 4,
    may: 5, jun: 6, jul: 7, aug: 8,
    sep: 9, oct: 10, nov: 11, dec: 12,
  };
  let day;
  let month;
  let year;
  const numeric = value.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  const named = value.match(/^(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})$/);
  if (numeric) {
    [, day, month, year] = numeric;
  } else if (named) {
    day = named[1];
    month = months[named[2].slice(0, 3).toLowerCase()];
    year = named[3];
  } else {
    return '';
  }
  if (!month) return '';
  const iso = [
    year,
    String(month).padStart(2, '0'),
    String(day).padStart(2, '0'),
  ].join('-');
  const date = new Date(`${iso}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === iso ? iso : '';
}

const amount = String.raw`(?:₹\s*|Rs\.?\s*|INR\s*)?\d[\d,]*(?:\.\d{1,2})?`;
const rowPattern = new RegExp(
  String.raw`^(?:\d+\.?\s+)?([A-Z0-9]+[-/][A-Z0-9/-]+)\s+(.+?)\s+(\d[\d,]*(?:\.\d+)?)\s+(${amount})\s+(${amount})$`,
  'i',
);

export function textLayerNeedsOcr(rawText) {
  // Ignore pdf-parse's page markers: an image-only page can otherwise appear to
  // contain readable text. Template/field recognition is deliberately separate.
  const text = rawText.replace(/--\s*\d+\s+of\s+\d+\s*--/gi, '').replace(/\s/g, '');
  if (!text.length) return true;
  const readable = (text.match(/[A-Za-z0-9.,:/#()₹-]/g) || []).length;
  const corrupt = (text.match(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffd]/g) || []).length;
  return readable / text.length < 0.6 || corrupt / text.length > 0.05;
}

export function parsePurchaseOrderText(rawText) {
  const text = rawText.replaceAll('\r', '').replaceAll('\u00a0', ' ');
  const poMatch = text.match(
    /(?:Purchase\s+Order\s+No\.?|PO\s+Number|Order\s+No\.?|P\.?\s*O\.?\s*#)\s*:?\s*([A-Z0-9][A-Z0-9/-]*)/i,
  );
  const dateMatch = text.match(
    /(?:PO\s+Date|Order\s+Date)\s*:?\s*(\d{1,2}[-/.]\d{1,2}[-/.]\d{4}|\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4})/i,
  );
  const vendorMatch = text.match(/(?:Vendor(?:\s+Name)?)\s*:\s*([^\n]+)/i);
  const totalMatch = text.match(new RegExp(
    String.raw`(?:PO\s+TOTAL|Grand\s+Total)\s*:?\s*(${amount})`, 'i',
  ));
  const labelCount = [poMatch, dateMatch, vendorMatch, totalMatch].filter(Boolean).length;
  const nonWhitespace = text.replace(/\s/g, '');
  const readableCharacters = (nonWhitespace.match(/[A-Za-z0-9.,:/#()₹-]/g) || []).length;
  const readableRatio = nonWhitespace.length ? readableCharacters / nonWhitespace.length : 0;
  if (labelCount < 2 || readableRatio < 0.6) {
    return manualExtraction();
  }
  const lineItems = [];
  let inTable = false;
  for (const rawLine of text.split('\n')) {
    const line = rawLine.replace(/\s+/g, ' ').trim();
    if (!line) continue;
    if (/\bSKU\b.*\bDescription\b/i.test(line)) {
      inTable = true;
      continue;
    }
    if (/^(?:PO\s+TOTAL|Grand\s+Total|Terms:|Authorised)/i.test(line)) {
      inTable = false;
      continue;
    }
    if (!inTable || /^--\s*\d/.test(line)) continue;
    const row = line.match(rowPattern);
    if (row) {
      lineItems.push({
        sku: row[1], description: row[2],
        quantity: Number(row[3].replaceAll(',', '')),
        unitPricePaise: parseMoney(row[4]),
        lineTotalPaise: parseMoney(row[5]),
      });
    } else if (lineItems.length && !/^[\s_=|-]+$/.test(line)) {
      lineItems.at(-1).description += ` ${line}`;
    }
  }
  return {
    fields: {
      poNumber: poMatch?.[1]?.toUpperCase() || '',
      poDate: parseDate(dateMatch?.[1]),
      vendorName: vendorMatch?.[1]?.trim() || '',
      lineItems,
      documentTotalPaise: totalMatch ? parseMoney(totalMatch[1]) : null,
    },
    extractionMethod: 'text_layer',
    warnings: lineItems.length ? [] : ['Line items not checked'],
  };
}

export async function readPurchaseOrderPdf(buffer, { ocr = extractWithGemini } = {}) {
  if (buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
    const error = new Error('The uploaded file is not a valid PDF.');
    error.status = 400;
    error.expose = true;
    throw error;
  }
  const parser = new PDFParse({ data: new Uint8Array(buffer), isEvalSupported: false });
  let text;
  try {
    const result = await parser.getText();
    text = result.text;
  } catch {
    const error = new Error('The PDF could not be opened. Check that it is valid and not password-protected.');
    error.status = 400;
    error.expose = true;
    throw error;
  } finally {
    await parser.destroy();
  }
  // Never use OCR to repair a missing field, a math mismatch, an unfamiliar
  // readable template or a duplicate. Only unusable text layers reach Gemini.
  return textLayerNeedsOcr(text) ? ocr(buffer) : parsePurchaseOrderText(text);
}
