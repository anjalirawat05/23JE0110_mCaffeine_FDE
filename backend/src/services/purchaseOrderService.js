import mongoose from 'mongoose';
import PurchaseOrder from '../models/PurchaseOrder.js';
import PdfUpload from '../models/PdfUpload.js';
import { assertPurchaseOrderValid } from './purchaseOrderValidation.js';

const editableFields = [
  'poNumber', 'poDate', 'vendorName', 'lineItems', 'documentTotalPaise',
];

function fail(status, message) {
  const error = new Error(message);
  error.status = status;
  error.expose = true;
  throw error;
}

async function withDuplicateHandling(operation) {
  try {
    return await operation();
  } catch (error) {
    if (error.code === 11000) {
      const pdfConflict =
        error.keyPattern?.['originalPdf.path'] ||
        error.keyValue?.['originalPdf.path'];

      fail(
        409,
        pdfConflict
          ? 'This PDF is already attached to a purchase order.'
          : 'PO number already exists',
      );
    }

    throw error;
  }
}

function hasRole(user, role) {
  return user.roles.includes(role);
}

function assertRole(user, role) {
  if (!hasRole(user, role)) fail(403, 'Permission denied.');
}

function assertId(id) {
  if (!mongoose.isObjectIdOrHexString(id)) {
    fail(404, 'Purchase order not found.');
  }
}

function assertOwner(po, user) {
  assertRole(user, 'CREATOR');
  if (String(po.creator) !== String(user._id)) {
    fail(404, 'Purchase order not found.');
  }
}

function assertEditable(po) {
  if (!['DRAFT', 'REJECTED'].includes(po.status)) {
    fail(409, 'Only draft or rejected purchase orders can be changed.');
  }
}

function assertObject(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    fail(400, 'A JSON object is required.');
  }
}

function pickFields(body, allowedFields) {
  assertObject(body);
  const unknown = Object.keys(body).filter(
    (field) => !allowedFields.includes(field),
  );
  if (unknown.length) {
    fail(400, 'The request contains unsupported fields.');
  }
  return Object.fromEntries(
    allowedFields
      .filter((field) => Object.hasOwn(body, field))
      .map((field) => [field, body[field]]),
  );
}

function cleanLineItems(items) {
  if (!Array.isArray(items)) fail(400, 'Line items must be an array.');
  return items.map((item) => pickFields(item, [
    'sku', 'description', 'quantity', 'unitPricePaise', 'lineTotalPaise',
  ]));
}

function cleanContent(body) {
  const content = pickFields(body, editableFields);
  if (Object.hasOwn(content, 'lineItems')) {
    content.lineItems = cleanLineItems(content.lineItems);
  }
  return content;
}

export function visibilityFilter(user) {
  const filters = [];
  if (hasRole(user, 'CREATOR')) filters.push({ creator: user._id });
  if (hasRole(user, 'APPROVER')) {
    filters.push(
      { status: 'SUBMITTED' },
      {
        actionHistory: {
          $elemMatch: {
            actor: user._id,
            action: { $in: ['APPROVE', 'REJECT'] },
          },
        },
      },
    );
  }
  if (!filters.length) fail(403, 'Permission denied.');
  return filters.length === 1 ? filters[0] : { $or: filters };
}

export async function listPurchaseOrders(user) {
  return PurchaseOrder.find(visibilityFilter(user)).sort({ createdAt: -1 });
}

export async function getPurchaseOrder(id, user) {
  assertId(id);
  const po = await PurchaseOrder.findOne({
    _id: id,
    ...visibilityFilter(user),
  });
  if (!po) fail(404, 'Purchase order not found.');
  return po;
}

export async function createPurchaseOrder(body, user) {
  assertRole(user, 'CREATOR');
  const input = pickFields(body, [
    ...editableFields, 'uploadId',
  ]);
  if (!mongoose.isObjectIdOrHexString(input.uploadId)) {
    fail(400, 'A valid upload ID is required.');
  }
  const upload = await PdfUpload.findOne({ _id: input.uploadId, owner: user._id });
  if (!upload) fail(404, 'Upload not found.');
  const { uploadId, ...content } = input;
  if (Object.hasOwn(content, 'lineItems')) {
    content.lineItems = cleanLineItems(content.lineItems);
  }
  return withDuplicateHandling(() => PurchaseOrder.create({
    ...content,
    creator: user._id,
    status: 'DRAFT',
    actionHistory: [],
    extractionMethod: upload.extractionMethod,
    originalPdf: {
      bucket: upload.originalPdf.bucket,
      path: upload.originalPdf.path,
      filename: upload.originalPdf.filename,
    },
  }));
}

async function getOwnedPurchaseOrder(id, user) {
  assertRole(user, 'CREATOR');
  assertId(id);
  const po = await PurchaseOrder.findOne({ _id: id, creator: user._id });
  if (!po) fail(404, 'Purchase order not found.');
  assertOwner(po, user);
  return po;
}

export async function editPurchaseOrder(id, body, user) {
  const po = await getOwnedPurchaseOrder(id, user);
  assertEditable(po);
  const content = cleanContent(body);
  if (!Object.keys(content).length) {
    fail(400, 'Provide at least one editable field.');
  }
  po.set(content);
  await po.validate();
  const validated = po.toObject();
  const changes = Object.fromEntries(
    Object.keys(content).map((field) => [field, validated[field]]),
  );
  const updated = await withDuplicateHandling(() => PurchaseOrder.findOneAndUpdate(
    { _id: po._id, creator: user._id, status: po.status, __v: po.__v },
    { $set: changes, $inc: { __v: 1 } },
    { returnDocument: 'after', runValidators: true },
  ));
  if (!updated) {
    fail(409, 'This purchase order changed. Refresh and try again.');
  }
  return updated;
}

export function checkTotals(po) {
  return assertPurchaseOrderValid(po).warnings;
}

export async function submitPurchaseOrder(id, user) {
  const po = await getOwnedPurchaseOrder(id, user);
  assertEditable(po);
  const warnings = checkTotals(po);
  await po.validate();
  const updated = await PurchaseOrder.findOneAndUpdate(
    { _id: po._id, creator: user._id, status: po.status, __v: po.__v },
    {
      $set: { status: 'SUBMITTED' },
      $push: {
        actionHistory: {
          actor: user._id,
          action: po.status === 'REJECTED' ? 'RESUBMIT' : 'SUBMIT',
          at: new Date(),
        },
      },
      $inc: { __v: 1 },
    },
    { returnDocument: 'after', runValidators: true },
  );
  if (!updated) {
    fail(409, 'This purchase order changed. Refresh and try again.');
  }
  return { purchaseOrder: updated, warnings };
}

export async function decidePurchaseOrder(id, body, user, decision) {
  assertRole(user, 'APPROVER');
  assertId(id);
  if (!['APPROVED', 'REJECTED'].includes(decision)) {
    fail(400, 'Invalid decision.');
  }
  const input = pickFields(body, ['remark']);
  let remark;
  if (Object.hasOwn(input, 'remark')) {
    if (typeof input.remark !== 'string') fail(400, 'Remark must be text.');
    remark = input.remark.trim();
  }
  if (decision === 'REJECTED' && !remark) {
    fail(400, 'A rejection reason is required.');
  }
  const po = await PurchaseOrder.findById(id);
  if (!po) fail(404, 'Purchase order not found.');
  if (String(po.creator) === String(user._id)) {
    fail(403, 'You cannot approve or reject your own purchase order.');
  }
  if (po.status !== 'SUBMITTED') {
    fail(409, 'Only submitted purchase orders can be decided.');
  }
  const updated = await PurchaseOrder.findOneAndUpdate(
    {
      _id: po._id,
      creator: { $ne: user._id },
      status: 'SUBMITTED',
      __v: po.__v,
    },
    {
      $set: { status: decision },
      $push: {
        actionHistory: {
          actor: user._id,
          action: decision === 'APPROVED' ? 'APPROVE' : 'REJECT',
          at: new Date(),
          ...(remark ? { remark } : {}),
        },
      },
      $inc: { __v: 1 },
    },
    { returnDocument: 'after', runValidators: true },
  );
  if (!updated) {
    fail(409, 'This purchase order changed. Refresh and try again.');
  }
  return updated;
}
