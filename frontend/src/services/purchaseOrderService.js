import { request, jsonBody } from './http.js';

const root = '/purchase-orders';
const pathFor = (id) => `${root}/${encodeURIComponent(id)}`;
export const purchaseOrderService = {
  list: () => request(root),
  get: (id) => request(pathFor(id)),
  create: (body) => request(root, { method: 'POST', ...jsonBody(body) }),
  edit: (id, body) => request(pathFor(id), { method: 'PATCH', ...jsonBody(body) }),
  submit: (id) => request(`${pathFor(id)}/submit`, { method: 'POST' }),
  decide: (id, action, remark) => request(`${pathFor(id)}/${action}`, {
    method: 'POST', ...jsonBody(remark ? { remark } : {}),
  }),
  upload(file) {
    const body = new FormData();
    body.append('file', file);
    return request('/uploads', { method: 'POST', body });
  },
  pdf: (id) => request(`${pathFor(id)}/pdf`),
  uploadPdf: (id) => request(`/uploads/${encodeURIComponent(id)}/pdf`),
};
