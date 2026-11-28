import * as service from '../services/purchaseOrderService.js';

export async function listPurchaseOrders(req, res) {
  const purchaseOrders = await service.listPurchaseOrders(req.user);
  res.json({ purchaseOrders });
}

export async function getPurchaseOrder(req, res) {
  const purchaseOrder = await service.getPurchaseOrder(req.params.id, req.user);
  res.json({ purchaseOrder });
}

export async function createPurchaseOrder(req, res) {
  const purchaseOrder = await service.createPurchaseOrder(req.body, req.user);
  res.status(201).json({ purchaseOrder });
}

export async function editPurchaseOrder(req, res) {
  const purchaseOrder = await service.editPurchaseOrder(req.params.id, req.body, req.user);
  res.json({ purchaseOrder });
}

export async function submitPurchaseOrder(req, res) {
  const result = await service.submitPurchaseOrder(req.params.id, req.user);
  res.json(result);
}

export async function approvePurchaseOrder(req, res) {
  const purchaseOrder = await service.decidePurchaseOrder(req.params.id, req.body ?? {}, req.user, 'APPROVED');
  res.json({ purchaseOrder });
}

export async function rejectPurchaseOrder(req, res) {
  const purchaseOrder = await service.decidePurchaseOrder(req.params.id, req.body ?? {}, req.user, 'REJECTED');
  res.json({ purchaseOrder });
}
