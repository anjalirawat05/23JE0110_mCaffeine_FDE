import { Router } from 'express';
import { requireRole } from '../middleware/authMiddleware.js';
import { uploadPdf } from '../middleware/uploadMiddleware.js';
import { uploadPdf as uploadPdfController, getUploadPdf } from '../controllers/pdfUploadController.js';

const router = Router();
router.use(requireRole('CREATOR'));
router.post('/', uploadPdf, uploadPdfController);
router.get('/:id/pdf', getUploadPdf);

export default router;
