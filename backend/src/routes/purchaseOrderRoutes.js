import { Router } from 'express';
import { requireRole } from '../middleware/authMiddleware.js';
import { getPurchaseOrderPdf } from '../controllers/pdfUploadController.js';
import {
  listPurchaseOrders, getPurchaseOrder, createPurchaseOrder,
  editPurchaseOrder, submitPurchaseOrder, approvePurchaseOrder,
  rejectPurchaseOrder,
} from '../controllers/purchaseOrderController.js';

const router = Router();

router.get('/', listPurchaseOrders);
router.get('/:id', getPurchaseOrder);
router.get('/:id/pdf', getPurchaseOrderPdf);
router.post('/', requireRole('CREATOR'), createPurchaseOrder);
router.patch('/:id', requireRole('CREATOR'), editPurchaseOrder);
router.post('/:id/submit', requireRole('CREATOR'), submitPurchaseOrder);
router.post('/:id/approve', requireRole('APPROVER'), approvePurchaseOrder);
router.post('/:id/reject', requireRole('APPROVER'), rejectPurchaseOrder);

export default router;
