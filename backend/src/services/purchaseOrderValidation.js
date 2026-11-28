const MAX_PAISE = BigInt(Number.MAX_SAFE_INTEGER);
const TOLERANCE_PAISE = 100n;

export function isIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

const hasText = (value) => typeof value === 'string' && value.trim().length > 0;
const validMoney = (value) => Number.isSafeInteger(value) && value >= 0;
const abs = (value) => value < 0n ? -value : value;

// Represent decimal quantities exactly, including scientific notation. Currency
// stays in integer paise; arithmetic never rounds a document's printed amounts.
function quantityRatio(quantity) {
  const [coefficient, exponent = '0'] = quantity.toString().toLowerCase().split('e');
  const [whole, fraction = ''] = coefficient.split('.');
  const numerator = BigInt(whole + fraction);
  const scale = fraction.length - Number(exponent);
  return scale >= 0
    ? { numerator, denominator: 10n ** BigInt(scale) }
    : { numerator: numerator * 10n ** BigInt(-scale), denominator: 1n };
}

export function validatePurchaseOrder(po) {
  const errors = {};
  const warnings = [];
  if (!hasText(po?.poNumber)) errors.poNumber = 'PO number is required.';
  if (!isIsoDate(po?.poDate)) errors.poDate = 'Enter a valid YYYY-MM-DD date.';
  if (!hasText(po?.vendorName)) errors.vendorName = 'Vendor name is required.';
  if (!validMoney(po?.documentTotalPaise)) {
    errors.documentTotalPaise = 'Enter a non-negative total in whole paise.';
  }

  const items = Array.isArray(po?.lineItems) ? po.lineItems : [];
  if (!Array.isArray(po?.lineItems)) errors.lineItems = 'Line items must be an array.';
  else if (!items.length) warnings.push('Line items not checked');

  let sum = 0n;
  let allAmountsValid = true;
  let lineItemsChecked = items.length > 0;
  items.forEach((item, index) => {
    const prefix = `lineItems.${index}`;
    if (!hasText(item?.sku)) errors[`${prefix}.sku`] = 'SKU is required.';
    if (!hasText(item?.description)) errors[`${prefix}.description`] = 'Description is required.';
    const quantityValid = typeof item?.quantity === 'number' &&
      Number.isFinite(item.quantity) && item.quantity > 0;
    const priceValid = validMoney(item?.unitPricePaise) && item.unitPricePaise > 0;
    const amountValid = validMoney(item?.lineTotalPaise);
    if (!quantityValid) errors[`${prefix}.quantity`] = 'Quantity must be a positive number.';
    if (!priceValid) errors[`${prefix}.unitPricePaise`] = 'Unit price must be positive and in whole paise.';
    if (!amountValid) {
      errors[`${prefix}.lineTotalPaise`] = 'Enter a non-negative line amount in whole paise.';
      allAmountsValid = false;
    } else {
      sum += BigInt(item.lineTotalPaise);
    }

    if (quantityValid && priceValid && amountValid) {
      const { numerator, denominator } = quantityRatio(item.quantity);
      const calculated = numerator * BigInt(item.unitPricePaise);
      if (calculated > MAX_PAISE * denominator) {
        errors[`${prefix}.lineTotalPaise`] = 'The calculated line amount exceeds the supported range.';
        lineItemsChecked = false;
      } else if (abs(calculated - BigInt(item.lineTotalPaise) * denominator) > TOLERANCE_PAISE * denominator) {
        errors[`${prefix}.lineTotalPaise`] = 'Quantity × unit price must match the line amount within ₹1.';
        lineItemsChecked = false;
      }
    } else {
      lineItemsChecked = false;
    }
  });

  let calculatedTotalPaise = null;
  let totalsMatch = null;
  if (items.length && allAmountsValid) {
    if (sum > MAX_PAISE) {
      errors.documentTotalPaise = 'The sum of line amounts exceeds the supported range.';
      totalsMatch = false;
    } else {
      calculatedTotalPaise = Number(sum);
      if (validMoney(po?.documentTotalPaise)) {
        totalsMatch = abs(sum - BigInt(po.documentTotalPaise)) <= TOLERANCE_PAISE;
        if (!totalsMatch) {
          errors.documentTotalPaise = 'Line totals do not match the purchase order total within ₹1.';
        }
      }
    }
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors, warnings, lineItemsChecked, calculatedTotalPaise, totalsMatch,
  };
}

export function assertPurchaseOrderValid(po) {
  const result = validatePurchaseOrder(po);
  if (!result.valid) {
    const error = new Error('Please correct the highlighted purchase order fields before submitting.');
    error.status = 400;
    error.expose = true;
    error.fields = Object.keys(result.errors);
    error.fieldErrors = result.errors;
    throw error;
  }
  return result;
}
