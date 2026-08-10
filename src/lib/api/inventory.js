import api, { unwrap } from "../apiClient";

// All endpoints here are backed by five controllers on the backend
// (InventoryItemController, InventoryBatchController, InventoryIssueController,
// AssetController, AssetMaintenanceLogController) and every payload follows the
// standard { status, statusCode, statusMessage, data } envelope, so everything
// below goes through `unwrap`. Confirmed against the live backend at
// http://localhost:8087/api/v1 (see inline notes for anything that surprised us).

// ---- Inventory items (supplies catalog) ----

// GET /inventory-item — Page<InventoryItemResponseDTO>, sorted by name.
export function listInventoryItems(params = {}) {
  return unwrap(api.get("/inventory-item", { params }));
}

export function getInventoryItem(id) {
  return unwrap(api.get(`/inventory-item/${id}`));
}

export function createInventoryItem(payload) {
  return unwrap(api.post("/inventory-item", payload));
}

export function updateInventoryItem(id, payload) {
  return unwrap(api.put(`/inventory-item/${id}`, payload));
}

// Backend rejects this with 400 (errorCode 40007) if the item already has
// stock batches recorded against it — the error message tells the caller to
// deactivate (isActive: false) instead. Surface err.response.data.message as-is.
export function deleteInventoryItem(id) {
  return unwrap(api.delete(`/inventory-item/${id}`));
}

// GET /inventory-item/low-stock — plain List<InventoryItemResponseDTO>, not
// paged. Gated on INVENTORY_READ (not INVENTORY_ITEM_READ) on the backend.
export function getLowStockItems() {
  return unwrap(api.get("/inventory-item/low-stock"));
}

// ---- Inventory batches (stock lots for one item) ----

// GET /inventory-item/{itemId}/batch — plain List<InventoryBatchResponseDTO>.
export function listBatches(itemId) {
  return unwrap(api.get(`/inventory-item/${itemId}/batch`));
}

// POST /inventory-item/{itemId}/batch — "receive stock". Gated INVENTORY_STOCK_MANAGE.
export function receiveStock(itemId, payload) {
  return unwrap(api.post(`/inventory-item/${itemId}/batch`, payload));
}

// PATCH /inventory-item/{itemId}/batch/{batchId}/adjust — manual correction of
// quantityAvailable (e.g. after a stocktake). Gated INVENTORY_STOCK_MANAGE.
export function adjustBatch(itemId, batchId, quantityAvailable) {
  return unwrap(api.patch(`/inventory-item/${itemId}/batch/${batchId}/adjust`, { quantityAvailable }));
}

// GET /inventory-batch/expiring?withinDays=N — plain List<InventoryBatchResponseDTO>
// across ALL items in the hospital, not scoped to one item. Defaults to 30 days
// server-side if withinDays is omitted.
export function getExpiringSoon(withinDays = 30) {
  return unwrap(api.get("/inventory-batch/expiring", { params: { withinDays } }));
}

// ---- Inventory issues (issuing supplies OUT to a department) ----

// POST /inventory-issue — body: { departmentId, notes, items: [{ inventoryBatchId, quantity }] }.
// Backend decrements batch quantityAvailable server-side and rejects
// insufficient-stock/expired batches with a 400 (errorCode 40005) — surface
// err.response.data.message as-is.
export function createIssue(payload) {
  return unwrap(api.post("/inventory-issue", payload));
}

export function getIssue(id) {
  return unwrap(api.get(`/inventory-issue/${id}`));
}

// GET /inventory-issue/department/{departmentId} — plain List<InventoryIssueResponseDTO>.
// Gated INVENTORY_VIEW_HISTORY.
export function getIssuesByDepartment(departmentId) {
  return unwrap(api.get(`/inventory-issue/department/${departmentId}`));
}

// GET /inventory-issue — full issuance history across all departments, plain
// List<InventoryIssueResponseDTO>. Also gated INVENTORY_VIEW_HISTORY.
export function getIssueHistory() {
  return unwrap(api.get("/inventory-issue"));
}

// ---- Assets (fixed-asset registry) ----

// GET /asset — Page<AssetResponseDTO>, sorted by assetName.
export function listAssets(params = {}) {
  return unwrap(api.get("/asset", { params }));
}

export function getAsset(id) {
  return unwrap(api.get(`/asset/${id}`));
}

export function createAsset(payload) {
  return unwrap(api.post("/asset", payload));
}

export function updateAsset(id, payload) {
  return unwrap(api.put(`/asset/${id}`, payload));
}

// Backend rejects this with 400 (errorCode 40007) if the asset already has
// maintenance history — the message says to retire it (status: Retired) instead.
export function deleteAsset(id) {
  return unwrap(api.delete(`/asset/${id}`));
}

// PATCH /asset/{id}/status — body: { status: "Active" | "UnderMaintenance" | "Retired" }.
export function updateAssetStatus(id, status) {
  return unwrap(api.patch(`/asset/${id}/status`, { status }));
}

// ---- Asset maintenance log (append-only per asset) ----

// GET /asset/{assetId}/maintenance-log — plain List<AssetMaintenanceLogResponseDTO>.
export function listMaintenanceLogs(assetId) {
  return unwrap(api.get(`/asset/${assetId}/maintenance-log`));
}

// POST /asset/{assetId}/maintenance-log. There is no update/delete endpoint for
// maintenance entries on the backend — this log is append-only by design.
export function recordMaintenance(assetId, payload) {
  return unwrap(api.post(`/asset/${assetId}/maintenance-log`, payload));
}
