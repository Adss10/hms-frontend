import api, { unwrap } from "../apiClient";

// Mirrors ghm.hms.controller.NotificationController — current-user
// self-service, deliberately never permission-gated (same tier as
// /subscription/me and /user/me) so a user always sees their own
// notifications regardless of RBAC.

// GET /notifications/me?unreadOnly=&page=&size= — Spring Page<NotificationResponseDTO>:
// { content: [{ id, type, title, message, link, isRead, createdAt }], totalPages, totalElements, ... }.
export function listMyNotifications({ unreadOnly = false, page = 0, size = 20 } = {}) {
  return unwrap(api.get("/notifications/me", { params: { unreadOnly, page, size } }));
}

// GET /notifications/me/unread-count — plain number, polled independently
// of the full list so the bell badge stays cheap.
export function getUnreadCount() {
  return unwrap(api.get("/notifications/me/unread-count"));
}

export function markNotificationRead(id) {
  return unwrap(api.patch(`/notifications/me/${id}/read`));
}

export function markAllNotificationsRead() {
  return unwrap(api.patch("/notifications/me/read-all"));
}
