export function formatMoney(paise) {
  if (!Number.isSafeInteger(paise)) return '—';
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(paise / 100);
}
export function formatDate(iso) {
  return /^\d{4}-\d{2}-\d{2}$/.test(iso || '') ? iso.split('-').reverse().join('-') : '—';
}
function moneyInput(paise) {
  return Number.isSafeInteger(paise) ? (paise / 100).toFixed(2) : '';
}
function parseMoney(value) {
  const match = String(value).trim().match(/^(?:₹|Rs\.?|INR)?\s*(\d[\d,]*)(?:\.(\d{1,2}))?$/i);
  if (!match) return null;
  const result = BigInt(match[1].replaceAll(',', '')) * 100n + BigInt((match[2] || '').padEnd(2, '0'));
  return result <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(result) : null;
}
function parseDate(value) {
  if (!/^\d{2}-\d{2}-\d{4}$/.test(value)) return '';
  const iso = value.split('-').reverse().join('-');
  const date = new Date(`${iso}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === iso ? iso : '';
}
export const emptyLine = () => ({ sku: '', description: '', quantity: '', unitPrice: '', lineTotal: '' });
export function toForm(po) {
  return {
    poNumber: po.poNumber || '', poDate: po.poDate ? formatDate(po.poDate) : '',
    vendorName: po.vendorName || '', documentTotal: moneyInput(po.documentTotalPaise),
    lineItems: (po.lineItems || []).map((item) => ({
      sku: typeof item.sku === 'string' ? item.sku : '',
      description: typeof item.description === 'string' ? item.description : '',
      quantity: String(item.quantity ?? ''),
      unitPrice: moneyInput(item.unitPricePaise), lineTotal: moneyInput(item.lineTotalPaise),
    })),
  };
}
export function validateForm(form) {
  const errors = {};
  const body = {
    poNumber: form.poNumber.trim(), poDate: parseDate(form.poDate),
    vendorName: form.vendorName.trim(), documentTotalPaise: parseMoney(form.documentTotal),
    lineItems: form.lineItems.map((item) => ({
      sku: item.sku.trim(), description: item.description.trim(), quantity: Number(item.quantity),
      unitPricePaise: parseMoney(item.unitPrice), lineTotalPaise: parseMoney(item.lineTotal),
    })),
  };
  if (!body.poNumber) errors.poNumber = 'PO number is required.';
  if (!body.poDate) errors.poDate = 'Enter a valid DD-MM-YYYY date.';
  if (!body.vendorName) errors.vendorName = 'Vendor is required.';
  if (body.documentTotalPaise === null) errors.documentTotalPaise = 'Enter a valid total.';
  body.lineItems.forEach((item, index) => {
    const prefix = `lineItems.${index}`;
    if (!item.sku) errors[`${prefix}.sku`] = 'SKU is required.';
    if (!item.description) errors[`${prefix}.description`] = 'Description is required.';
    if (!Number.isFinite(item.quantity) || item.quantity <= 0) errors[`${prefix}.quantity`] = 'Quantity must be positive.';
    if (item.unitPricePaise === null || item.unitPricePaise <= 0) errors[`${prefix}.unitPricePaise`] = 'Price must be positive.';
    if (item.lineTotalPaise === null) errors[`${prefix}.lineTotalPaise`] = 'Enter a valid amount.';
  });
  const canSave = Object.keys(errors).length === 0;
  let calculatedTotal = null;
  if (canSave && body.lineItems.length) {
    calculatedTotal = 0;
    body.lineItems.forEach((item, index) => {
      const calculated = item.quantity * item.unitPricePaise;
      if (!Number.isFinite(calculated) || calculated > Number.MAX_SAFE_INTEGER || Math.abs(calculated - item.lineTotalPaise) > 100) {
        errors[`lineItems.${index}.lineTotalPaise`] = 'Amount must match quantity × unit price within ₹1.';
      }
      calculatedTotal += item.lineTotalPaise;
    });
    if (!Number.isSafeInteger(calculatedTotal) || Math.abs(calculatedTotal - body.documentTotalPaise) > 100) {
      errors.documentTotalPaise = 'PO total must match the sum of line amounts within ₹1.';
    }
  }
  return { body, errors, canSave, valid: Object.keys(errors).length === 0, calculatedTotal,
    warnings: body.lineItems.length ? [] : ['Line items not checked'] };
}
