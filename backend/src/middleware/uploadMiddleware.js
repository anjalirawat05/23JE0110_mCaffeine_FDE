import multer from 'multer';

export const uploadPdf = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
    fields: 0,
    parts: 1,
  },
  fileFilter(_req, file, callback) {
    if (file.mimetype !== 'application/pdf') {
      const error = new Error('Please upload a PDF file.');
      error.status = 400;
      error.expose = true;
      return callback(error);
    }
    callback(null, true);
  },
}).single('file');
