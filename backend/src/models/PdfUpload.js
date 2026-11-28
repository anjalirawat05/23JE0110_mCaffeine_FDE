import mongoose from 'mongoose';

const pdfUploadSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User', required: true, immutable: true, index: true,
    },
    originalPdf: {
      bucket: { type: String, required: true },
      path: { type: String, required: true },
      filename: { type: String, required: true },
    },
    extractionMethod: {
      type: String, enum: ['text_layer', 'manual', 'ocr'], required: true,
    },
  },
  { timestamps: true },
);

export default mongoose.model('PdfUpload', pdfUploadSchema);
