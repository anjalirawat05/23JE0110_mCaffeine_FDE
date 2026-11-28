import * as service from '../services/pdfUploadService.js';

export async function uploadPdf(req, res) {
  const result = await service.uploadPurchaseOrderPdf(req.file, req.user);
  res.status(201).json(result);
}

export async function getUploadPdf(req, res) {
  const result = await service.getUploadedPdfUrl(req.params.id, req.user);
  res.json(result);
}

export async function getPurchaseOrderPdf(req, res) {
  const result = await service.getPurchaseOrderPdfUrl(req.params.id, req.user);
  res.json(result);
}
