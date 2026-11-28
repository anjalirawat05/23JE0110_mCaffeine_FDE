import { useEffect, useRef, useState } from 'react';
import { purchaseOrderService as service } from '../services/purchaseOrderService.js';

export function useDashboard(onUpload) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const uploadLock = useRef(false);
  useEffect(() => {
    let active = true;
    setLoading(true); setError('');
    service.list()
      .then((data) => { if (active) setOrders(data.purchaseOrders); })
      .catch((failure) => { if (active) setError(failure.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [revision]);
  async function upload(file) {
    if (!file || uploadLock.current) return;
    setError('');
    if (file.size > 5 * 1024 * 1024) { setError('PDF files must be 5 MB or smaller.'); return; }
    if (!file.name.toLowerCase().endsWith('.pdf')) { setError('Please choose a PDF file.'); return; }
    uploadLock.current = true; setUploading(true);
    try { onUpload(await service.upload(file)); }
    catch (failure) { setError(failure.message); }
    finally { uploadLock.current = false; setUploading(false); }
  }
  return { orders, loading, uploading, error, upload, refresh: () => setRevision((value) => value + 1) };
}
