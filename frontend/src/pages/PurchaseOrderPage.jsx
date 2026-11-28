import { useState } from 'react';
import { usePurchaseOrder } from '../hooks/usePurchaseOrder.js';
import { emptyLine, formatMoney, validateForm } from '../utils/purchaseOrderForm.js';

function Field({ label, error, ...props }) {
  return <label className="field"><span>{label}</span><input {...props} aria-invalid={Boolean(error)} />
    {error && <small className="field-error">{error}</small>}</label>;
}
export default function PurchaseOrderPage({ id, upload, user, onCreated }) {
  const review = usePurchaseOrder(id, upload, onCreated);
  const [remark, setRemark] = useState('');
  if (review.loading) return <main className="workspace" role="status">Loading purchase order…</main>;
  if (!review.form || !review.record) return <main className="workspace"><a href="#/">← Dashboard</a>
    <p className="alert error" role="alert">{review.error}</p><button onClick={review.refresh}>Try again</button></main>;
  const { record, form } = review;
  const validation = validateForm(form);
  const errors = { ...validation.errors, ...review.serverErrors };
  const isOwner = record._id ? String(record.creator) === user.id : true;
  const editable = user.roles.includes('CREATOR') && isOwner && ['DRAFT', 'REJECTED'].includes(record.status);
  const canDecide = user.roles.includes('APPROVER') && !isOwner && record.status === 'SUBMITTED';
  const disabled = !editable || review.busy;
  function update(field, value) { review.change({ ...form, [field]: value }); }
  function updateLine(index, field, value) {
    update('lineItems', form.lineItems.map((item, position) => position === index ? { ...item, [field]: value } : item));
  }
  const columns = [
    ['sku', 'SKU', 'text', 'sku'], ['description', 'Description', 'text', 'description'],
    ['quantity', 'Quantity', 'number', 'quantity'], ['unitPrice', 'Unit price (₹)', 'text', 'unitPricePaise'],
    ['lineTotal', 'Amount (₹)', 'text', 'lineTotalPaise'],
  ];
  return <main className="workspace purchase-order-workspace">
    <a className="back-link" href="#/">← Dashboard</a>
    <header className="page-heading"><div><span className="eyebrow">PURCHASE ORDER REVIEW</span>
      <h1>{record.poNumber || 'Review your purchase order'}</h1>
      <p className="muted">Extraction: {record.extractionMethod === 'ocr' ? 'OCR'
        : record.extractionMethod === 'manual' ? 'Manual entry' : 'Digital PDF text'}
        {review.dirty ? ' · Unsaved changes' : ''}</p></div>
      <span className={`status ${record.status.toLowerCase()}`}>{record.status}</span></header>
    {id === 'new' && upload?.warnings.map((warning) => <p className="alert warning" key={warning}>{warning}</p>)}
    {!editable && <p className="alert">This purchase order is read-only.{record.status === 'APPROVED' ? ' Approval is final.' : ''}</p>}
    {review.error && <p className="alert error" role="alert">{review.error}</p>}
    {review.message && <p className="alert success" role="status">{review.message}</p>}
    {errors.totals && <p className="alert error" role="alert">{errors.totals}</p>}
    <div className={`review-layout ${review.pdfVisible ? 'with-pdf' : ''}`}>
    <div className="review-form">
    <section className="panel section"><div className="section-heading"><h2>Order details</h2>
      <button type="button" className="secondary" onClick={review.togglePdf}
        disabled={review.busy} aria-expanded={review.pdfVisible} aria-controls="original-pdf-panel">
        {review.pdfVisible ? 'Hide original PDF' : 'Show original PDF'}
      </button></div>
      <div className="field-grid">
        <Field label="PO number" value={form.poNumber} error={errors.poNumber} disabled={disabled}
          onChange={(event) => update('poNumber', event.target.value)} />
        <Field label="PO date (DD-MM-YYYY)" value={form.poDate} placeholder="15-11-2026" error={errors.poDate} disabled={disabled}
          onChange={(event) => update('poDate', event.target.value)} />
        <Field label="Vendor name" value={form.vendorName} error={errors.vendorName} disabled={disabled}
          onChange={(event) => update('vendorName', event.target.value)} />
      </div></section>
    <section className="panel section"><div className="section-heading"><div><h2>Line items</h2>
      <p className="muted">Check quantities, prices, and amounts against the PDF.</p></div>
      {editable && <button className="secondary" disabled={review.busy}
        onClick={() => update('lineItems', [...form.lineItems, emptyLine()])}>+ Add item</button>}</div>
      {!form.lineItems.length ? <p className="alert warning">Line items not checked</p> : <div className="table-scroll">
        <table className="item-table"><thead><tr>{columns.map(([, label]) => <th key={label}>{label}</th>)}
          {editable && <th>Action</th>}</tr></thead><tbody>{form.lineItems.map((item, index) => <tr key={index}>
            {columns.map(([field, label, type, errorField]) => {
              const error = errors[`lineItems.${index}.${errorField}`];
              return <td key={field}><input aria-label={`Item ${index + 1}: ${label}`} type={type}
                step={type === 'number' ? 'any' : undefined}
                inputMode={['quantity', 'unitPrice', 'lineTotal'].includes(field) ? 'decimal' : undefined}
                value={item[field]} disabled={disabled} aria-invalid={Boolean(error)}
                onChange={(event) => updateLine(index, field, event.target.value)} />
                {error && <small className="field-error">{error}</small>}</td>;
            })}
            {editable && <td><button className="text-button" disabled={review.busy} aria-label={`Remove item ${index + 1}`}
              onClick={() => update('lineItems', form.lineItems.filter((_, position) => position !== index))}>Remove</button></td>}
          </tr>)}</tbody></table></div>}
      <div className="totals"><p className="muted">Sum of line amounts: <strong>{formatMoney(validation.calculatedTotal)}</strong></p>
        <Field label="PO total (₹)" value={form.documentTotal} error={errors.documentTotalPaise} disabled={disabled}
          inputMode="decimal" onChange={(event) => update('documentTotal', event.target.value)} /></div>
      {editable && <div className="actions">
        <button className="secondary" onClick={review.save} disabled={review.busy || !review.dirty || !validation.canSave}>
          {review.busy ? 'Working…' : 'Save draft'}</button>
        <button onClick={review.submit} disabled={review.busy || review.dirty || !record._id || !validation.valid}>
          {record.status === 'REJECTED' ? 'Resubmit for approval' : 'Submit for approval'}</button>
        {review.dirty && <span className="muted">Save changes before submitting.</span>}</div>}
    </section>
    {canDecide && <section className="panel section"><h2>Finance decision</h2>
      <label className="field"><span>Remark / rejection reason</span><textarea value={remark} disabled={review.busy}
        onChange={(event) => setRemark(event.target.value)} placeholder="A reason is required when rejecting." /></label>
      <div className="actions"><button disabled={review.busy} onClick={() => review.decide('approve', remark.trim())}>Approve</button>
        <button className="danger" disabled={review.busy || !remark.trim()}
          onClick={() => review.decide('reject', remark.trim())}>Reject</button></div></section>}
    <section className="panel section"><h2>Action history</h2>
      {!record.actionHistory.length ? <p className="muted">No workflow actions yet.</p> : <ol className="history">
        {record.actionHistory.map((entry, index) => {
          const actorId = String(entry.actor?._id || entry.actor);
          return <li key={entry._id || index}><strong>{entry.action}</strong>
            <p className="muted">{entry.actor?.username || (actorId === user.id ? user.username : actorId)}{' · '}
              {new Date(entry.at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST</p>
            {entry.remark && <p>{entry.remark}</p>}</li>;
        })}</ol>}
    </section>
    </div>
    {review.pdfVisible && (
      <aside id="original-pdf-panel" className="panel pdf-panel"
        aria-labelledby="original-pdf-title" aria-busy={review.pdfLoading}>
        <h2 id="original-pdf-title">Original PDF</h2>
        {review.pdfLoading && <p className="muted" role="status">Loading original PDF…</p>}
        {review.pdfError && (
          <div>
            <p className="alert error" role="alert">{review.pdfError}</p>
            <button type="button" className="secondary" onClick={review.retryPdf}>Try again</button>
          </div>
        )}
        {review.pdfUrl && (
          <>
            <p className="muted pdf-fallback">
              PDF not displaying? <a href={review.pdfUrl}>Open the PDF directly</a>.
            </p>
            <iframe className="pdf-frame" src={review.pdfUrl}
              title={`Original PDF for ${record.poNumber || 'purchase order'}`}
              referrerPolicy="no-referrer" />
          </>
        )}
      </aside>
    )}
    </div>
  </main>;
}
