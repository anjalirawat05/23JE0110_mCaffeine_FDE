import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import PdfUpload from '../models/PdfUpload.js';
import PurchaseOrder from '../models/PurchaseOrder.js';
import { getPdfBucket } from '../config/storage.js';
import { readPurchaseOrderPdf } from './pdfParserService.js';
import { getPurchaseOrder } from './purchaseOrderService.js';
import { validatePurchaseOrder } from './purchaseOrderValidation.js';

function fail(status, message) {
  const error = new Error(message);
  error.status = status;
  error.expose = true;
  throw error;
}

export async function uploadPurchaseOrderPdf(file, user, {
  readPdf = readPurchaseOrderPdf,
  getBucket = getPdfBucket,
} = {}) {
  if (!file) fail(400, 'Please select one PDF file.');
  const extraction = await readPdf(file.buffer);
  if (extraction.fields.poNumber && await PurchaseOrder.exists({ poNumber: extraction.fields.poNumber })) {
    fail(409, 'PO number already exists');
  }
  const bucketName = process.env.SUPABASE_STORAGE_BUCKET;
  const bucket = getBucket();
  const path = `${user._id}/${randomUUID()}.pdf`;
  const filename = file.originalname.replace(/[/\\\u0000-\u001f]/g, '_').slice(-180);
  const originalPdf = { bucket: bucketName, path, filename };
  // Validate extracted fields without saving an incomplete PO.
  const draft = new PurchaseOrder({
    ...extraction.fields,
    creator: user._id,
    extractionMethod: extraction.extractionMethod,
    originalPdf,
  });
  const errors = {};
  try {
    await draft.validate();
  } catch (error) {
    if (error.name !== 'ValidationError') throw error;
    for (const [field, issue] of Object.entries(error.errors)) {
      errors[field] = issue.message;
    }
  }
  const validation = validatePurchaseOrder(extraction.fields);
  Object.assign(errors, validation.errors);
  const { error: uploadError } = await bucket.upload(path, file.buffer, {
    contentType: 'application/pdf', upsert: false,
  });
  if (uploadError) fail(503, 'PDF storage is unavailable. Please try again.');
  let upload;
  try {
    upload = await PdfUpload.create({
      owner: user._id, originalPdf,
      extractionMethod: extraction.extractionMethod,
    });
  } catch (error) {
    try {
      const { error: cleanupError } = await bucket.remove([path]);
      if (cleanupError) throw cleanupError;
    } catch {
      console.error(JSON.stringify({
        timestamp: new Date().toISOString(),
        message: 'Could not clean up an unsuccessful PDF upload.',
      }));
    }
    throw error;
  }
  return {
    uploadId: String(upload._id),
    ...extraction,
    warnings: [...new Set([...extraction.warnings, ...validation.warnings])],
    validation: { ...validation, valid: Object.keys(errors).length === 0, errors },
  };
}

async function signedUrl(originalPdf) {
  if (originalPdf.bucket !== process.env.SUPABASE_STORAGE_BUCKET) {
    fail(503, 'PDF storage configuration has changed.');
  }
  const { data, error } = await getPdfBucket().createSignedUrl(originalPdf.path, 60);
  if (error) fail(503, 'The original PDF is unavailable. Please try again.');
  return { url: data.signedUrl, expiresIn: 60 };
}

export async function getUploadedPdfUrl(id, user) {
  if (!mongoose.isObjectIdOrHexString(id)) fail(404, 'Upload not found.');
  const upload = await PdfUpload.findOne({ _id: id, owner: user._id });
  if (!upload) fail(404, 'Upload not found.');
  return signedUrl(upload.originalPdf);
}

export async function getPurchaseOrderPdfUrl(id, user) {
  const po = await getPurchaseOrder(id, user);
  return signedUrl(po.originalPdf);
}
