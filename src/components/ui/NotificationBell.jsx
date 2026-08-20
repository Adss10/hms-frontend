import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell } from "lucide-react";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import {
  getUnreadCount,
  listMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../../lib/api/notifications.js";
import { connectNotificationSocket, disconnectNotificationSocket } from "../../lib/notificationSocket.js";

dayjs.extend(relativeTime);

// No longer the primary delivery path (see the WebSocket connection below)
// - just a reconciliation safety net in case a connection drops silently
// (network blip, server restart) without the client noticing.
const POLL_MS = 120000;

// Self-contained bell + dropdown, dropped into both Topbar.jsx and
// PlatformTopbar.jsx identically. A WebSocket push (see notificationSocket.js)
// updates the badge/list in real time; the slow poll below is just a fallback.
export default function NotificationBell() {
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef(null);
  const openRef = useRef(open);
  openRef.current = open;

  useEffect(() => {
    let cancelled = false;
    const poll = () => {
      getUnreadCount()
        .then((count) => {
          if (!cancelled) setUnreadCount(count);
        })
        .catch(() => {});
    };
    poll();
    const interval = setInterval(poll, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    const client = connectNotificationSocket((item) => {
      setUnreadCount((c) => c + 1);
      // Only prepend into the visible list while the panel is open - it's
      // fetched fresh (unread-first isn't guaranteed) each time it opens,
      // same as before this change.
      if (openRef.current) setItems((prev) => [item, ...prev]);
    });
    return () => disconnectNotificationSocket(client);
  }, []);

  useEffect(() => {
    if (!open) return;
    function onClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [open]);

  function toggleOpen() {
    const next = !open;
    setOpen(next);
    if (next) {
      setLoading(true);
      listMyNotifications({ size: 10 })
        .then((page) => setItems(page.content))
        .finally(() => setLoading(false));
    }
  }

  async function handleItemClick(item) {
    if (!item.isRead) {
      await markNotificationRead(item.id);
      setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    }
    setOpen(false);
    if (item.link) navigate(item.link);
  }

  async function handleMarkAllRead() {
    await markAllNotificationsRead();
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  }

  return (
    <div className="relative" ref={containerRef}>
      <button
        onClick={toggleOpen}
        className="relative grid h-10 w-10 place-items-center rounded-full bg-surface-card text-ink-800 shadow-card"
        aria-label="Notifications"
      >
        <Bell size={18} />
        {unreadCount > 0 ? (
          <span className="absolute right-2 top-2 flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent-coral opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-accent-coral" />
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="animate-scale-in absolute right-0 top-full mt-2 w-80 origin-top-right rounded-xl bg-surface-card shadow-pop">
          <div className="flex items-center justify-between border-b border-ink-950/5 px-4 py-3">
            <span className="text-sm font-semibold text-ink-950">Notifications</span>
            {unreadCount > 0 ? (
              <button onClick={handleMarkAllRead} className="text-xs font-medium text-brand-600 hover:underline">
                Mark all read
              </button>
            ) : null}
          </div>

          <div className="max-h-80 overflow-y-auto scrollbar-thin">
            {loading ? (
              <p className="py-8 text-center text-sm text-ink-800/40">Loading…</p>
            ) : items.length === 0 ? (
              <p className="py-8 text-center text-sm text-ink-800/50">No notifications yet.</p>
            ) : (
              items.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleItemClick(item)}
                  className={`flex w-full flex-col gap-0.5 border-b border-ink-950/5 px-4 py-3 text-left last:border-0 hover:bg-surface-muted ${
                    item.isRead ? "" : "bg-brand-50/40"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    {!item.isRead ? <span className="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-brand-500" /> : null}
                    <span className="text-sm font-medium text-ink-950">{item.title}</span>
                  </span>
                  <span className="text-xs text-ink-800/60">{item.message}</span>
                  <span className="text-[11px] text-ink-800/40">{dayjs(item.createdAt).fromNow()}</span>
                </button>
              ))
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
