import { useState } from 'react';
import { useDashboard } from '../hooks/useDashboard.js';
import { formatDate, formatMoney } from '../utils/purchaseOrderForm.js';

export default function DashboardPage({ user, onUpload }) {
  const dashboard = useDashboard(onUpload);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [view, setView] = useState('all');
  const isCreator = user.roles.includes('CREATOR');
  const isApprover = user.roles.includes('APPROVER');
  const orders = dashboard.orders.filter((po) => {
    const text = `${po.poNumber} ${po.vendorName}`.toLowerCase();
    return text.includes(search.toLowerCase()) && (!status || po.status === status) &&
      (view !== 'mine' || po.creator === user.id) &&
      (view !== 'queue' || (po.status === 'SUBMITTED' && po.creator !== user.id)) &&
      (view !== 'history' || po.actionHistory.some((entry) =>
        String(entry.actor?._id || entry.actor) === user.id && ['APPROVE', 'REJECT'].includes(entry.action)));
  });
  const count = (state) => dashboard.orders.filter((po) => po.status === state).length;
  return (
    <main className="workspace">
      <header className="page-heading"><div>
        <span className="eyebrow">PURCHASE ORDERS</span><h1>Your operations, in view.</h1>
        <p className="muted">Review, track, and keep decisions moving.</p>
      </div><button className="secondary" onClick={dashboard.refresh}
        disabled={dashboard.loading || dashboard.uploading}>Refresh</button></header>
      <section className="stats" aria-label="Purchase order summary">
        {[
          ['Visible orders', dashboard.orders.length], ['Awaiting approval', count('SUBMITTED')],
          ['Approved', count('APPROVED')], ['Rejected', count('REJECTED')],
        ].map(([label, value]) => <article className="stat-card" key={label}>
          <span className="muted">{label}</span><strong>{value}</strong></article>)}
      </section>
      {isCreator && <section className="upload-card"><div>
        <h2>Start with a purchase order PDF</h2>
        <p className="muted">Upload one PDF, up to 5 MB. Review the extracted details before submitting.</p>
      </div><label className={`button upload-button ${dashboard.uploading ? 'disabled' : ''}`}>
        {dashboard.uploading ? 'Reading PDF…' : 'Upload PDF'}
        <input type="file" accept="application/pdf,.pdf" disabled={dashboard.uploading}
          onChange={(event) => { dashboard.upload(event.target.files?.[0]); event.target.value = ''; }} />
      </label></section>}
      {dashboard.error && <p className="alert error" role="alert">{dashboard.error}</p>}
      <section className="panel"><div className="toolbar">
        <label><span className="sr-only">Search purchase orders</span>
          <input placeholder="Search PO number or vendor" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        <label><span className="sr-only">Filter status</span>
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">All statuses</option>
            {['DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED'].map((value) => <option key={value} value={value}>{value}</option>)}
          </select></label>
        <label><span className="sr-only">Filter workspace</span>
          <select value={view} onChange={(event) => setView(event.target.value)}>
            <option value="all">All visible orders</option>
            {isCreator && <option value="mine">My orders</option>}
            {isApprover && <option value="queue">Approval queue</option>}
            {isApprover && <option value="history">My decisions</option>}
          </select></label>
      </div>
        {dashboard.loading ? <p className="empty" role="status">Loading purchase orders…</p>
          : !orders.length ? <div className="empty"><h2>No purchase orders here yet</h2>
            <p className="muted">{dashboard.orders.length ? 'Try changing your search or filters.'
              : isCreator ? 'Upload a PDF to create your first draft.' : 'Submitted purchase orders will appear here.'}</p></div>
            : <div className="table-scroll"><table>
              <thead><tr><th>PO number</th><th>Vendor</th><th>Date</th><th className="numeric">Amount</th><th>Status</th></tr></thead>
              <tbody>{orders.map((po) => <tr key={po._id}>
                <td><a href={`#/po/${po._id}`}>{po.poNumber}</a></td><td>{po.vendorName}</td><td>{formatDate(po.poDate)}</td>
                <td className="numeric">{formatMoney(po.documentTotalPaise)}</td>
                <td><span className={`status ${po.status.toLowerCase()}`}>{po.status}</span></td>
              </tr>)}</tbody>
            </table></div>}
      </section>
    </main>
  );
}
