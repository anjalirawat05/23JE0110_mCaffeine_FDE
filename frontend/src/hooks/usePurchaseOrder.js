import { useEffect, useRef, useState } from 'react';
import { purchaseOrderService as service } from '../services/purchaseOrderService.js';
import { toForm, validateForm } from '../utils/purchaseOrderForm.js';

export function usePurchaseOrder(id, upload, onCreated) {
  const [record, setRecord] = useState(null);
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState('');
  const [serverErrors, setServerErrors] = useState({});
  const [message, setMessage] = useState('');
  const [revision, setRevision] = useState(0);
  const [pdfVisible, setPdfVisible] = useState(false);
  const [pdfUrl, setPdfUrl] = useState('');
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState('');
  const pdfRequest = useRef(0);
  const lock = useRef(false);
  useEffect(() => {
    let active = true;
    pdfRequest.current += 1;
    setPdfVisible(false);
    setPdfUrl('');
    setPdfLoading(false);
    setPdfError('');
    setRecord(null); setForm(null); setError(''); setMessage(''); setServerErrors({}); setLoading(true);
    async function load() {
      try {
        if (id === 'new') {
          if (!upload) throw new Error('Upload a PDF from the dashboard to start a review.');
          if (active) {
            setRecord({ status: 'DRAFT', extractionMethod: upload.extractionMethod, actionHistory: [] });
            setForm(toForm(upload.fields));
            setServerErrors(upload.validation?.errors || {});
            setDirty(true);
          }
        } else {
          const data = await service.get(id);
          if (active) { setRecord(data.purchaseOrder); setForm(toForm(data.purchaseOrder)); setDirty(false); }
        }
      } catch (failure) { if (active) setError(failure.message); }
      finally { if (active) setLoading(false); }
    }
    load();
    return () => {
      active = false;
      pdfRequest.current += 1;
    };
  }, [id, upload, revision]);
  function change(nextForm) {
    setForm(nextForm); setDirty(true); setServerErrors({}); setError(''); setMessage('');
  }
  async function run(operation) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError(''); setMessage('');
    try { await operation(); }
    catch (failure) {
      setError(failure.message);
      const fields = {
        ...Object.fromEntries((failure.fields || []).map((field) => [field, 'Please correct this field.'])),
        ...failure.fieldErrors,
      };
      if (failure.status === 409 && /PO number/i.test(failure.message)) fields.poNumber = failure.message;
      setServerErrors(fields);
    } finally { lock.current = false; setBusy(false); }
  }
  function accept(po) { setRecord(po); setForm(toForm(po)); setDirty(false); setServerErrors({}); }
  function save() {
    return run(async () => {
      const validation = validateForm(form);
      if (!validation.canSave) throw new Error('Correct the required fields before saving.');
      const data = record._id ? await service.edit(record._id, validation.body)
        : await service.create({ ...validation.body, uploadId: upload.uploadId });
      accept(data.purchaseOrder); setMessage('Draft saved.');
      if (!record._id) onCreated(data.purchaseOrder._id);
    });
  }
  function submit() {
    return run(async () => {
      if (dirty || !record._id) throw new Error('Save your changes before submitting.');
      if (!validateForm(form).valid) throw new Error('Correct the highlighted fields before submitting.');
      const data = await service.submit(record._id);
      accept(data.purchaseOrder); setMessage('Purchase order submitted for approval.');
    });
  }
  function decide(action, remark) {
    return run(async () => {
      const data = await service.decide(record._id, action, remark);
      accept(data.purchaseOrder); setMessage(action === 'approve' ? 'Purchase order approved.' : 'Purchase order rejected.');
    });
  }
  async function loadPdf() {
    const requestId = ++pdfRequest.current;
    setPdfLoading(true);
    setPdfError('');
    setPdfUrl('');
    try {
      const data = record._id ? await service.pdf(record._id) : await service.uploadPdf(upload.uploadId);
      if (requestId === pdfRequest.current) {
        setPdfUrl(data.url);
      }
    } catch (failure) {
      if (requestId === pdfRequest.current) {
        setPdfError(failure.message);
      }
    } finally {
      if (requestId === pdfRequest.current) {
        setPdfLoading(false);
      }
    }
  }

  function togglePdf() {
    if (pdfVisible) {
      pdfRequest.current += 1;
      setPdfVisible(false);
      setPdfUrl('');
      setPdfLoading(false);
      setPdfError('');
      return;
    }
    setPdfVisible(true);
    loadPdf();
  }

  return {
    record, form, loading, busy, dirty, error, serverErrors, message,
    change, save, submit, decide,
    pdfVisible, pdfUrl, pdfLoading, pdfError,
    togglePdf,
    retryPdf: loadPdf,
    refresh: () => setRevision((value) => value + 1),
  };
}
