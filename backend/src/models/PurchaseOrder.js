import mongoose from 'mongoose';

const { Schema } = mongoose;

const money = () => ({
  type: Number,
  required: true,
  min: 0,
  validate: {
    validator: Number.isSafeInteger,
    message: 'Money must be an integer number of paise.',
  },
});

const lineItemSchema = new Schema({
  sku: { type: String, required: true, trim: true },
  description: { type: String, required: true, trim: true },
  quantity: {
    type: Number,
    required: true,
    validate: {
      validator: (value) => Number.isFinite(value) && value > 0,
      message: 'Quantity must be positive.',
    },
  },
  unitPricePaise: {
    ...money(),
    min: 1,
  },
  lineTotalPaise: money(),
});

const actionSchema = new Schema(
  {
    actor: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    action: {
      type: String,
      enum: ['SUBMIT', 'APPROVE', 'REJECT', 'RESUBMIT'],
      required: true,
    },
    at: { type: Date, default: Date.now, required: true },
    remark: {
      type: String,
      trim: true,
      required() {
        return this.action === 'REJECT';
      },
    },
  },
  { _id: true },
);

function isIsoDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

const purchaseOrderSchema = new Schema(
  {
    poNumber: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      unique: true,
    },
    poDate: {
      type: String,
      required: true,
      validate: {
        validator: isIsoDate,
        message: 'PO date must be a valid YYYY-MM-DD date.',
      },
    },
    vendorName: { type: String, required: true, trim: true },
    creator: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      immutable: true,
    },
    status: {
      type: String,
      enum: ['DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED'],
      default: 'DRAFT',
      required: true,
    },
    lineItems: { type: [lineItemSchema], default: [] },
    documentTotalPaise: money(),
    extractionMethod: {
      type: String,
      enum: ['text_layer', 'manual', 'ocr'],
      required: true,
    },
    originalPdf: {
      bucket: { type: String, required: true, trim: true },
      path: { type: String, required: true, trim: true },
      filename: { type: String, required: true, trim: true },
    },
    actionHistory: { type: [actionSchema], default: [] },
  },
  { timestamps: true, optimisticConcurrency: true },
);

purchaseOrderSchema.index({ creator: 1, createdAt: -1 });
purchaseOrderSchema.index({ status: 1, createdAt: -1 });
purchaseOrderSchema.index(
  { 'originalPdf.bucket': 1, 'originalPdf.path': 1 },
  { unique: true },
);

export default mongoose.model('PurchaseOrder', purchaseOrderSchema);
