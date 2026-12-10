import { useCallback, useEffect, useState } from "react";
import { Bell, Check, Loader2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import api from "../services/api";

export default function NotificationsPage() {
  const { refreshUnreadCount } = useAuth();
  const { showToast } = useToast();

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await api.get("/notifications");
      setNotifications(res.data.notifications || []);
    } catch {
      showToast("Failed to load notifications.", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
      await refreshUnreadCount();
    } catch {
      showToast("Failed to mark notification as read.", "error");
    }
  };

  return (
    <div className="space-y-6 max-w-3xl text-[#1E293B]">
      <div>
        <h1 className="text-2xl font-bold text-white">Notifications</h1>
        <p className="text-sm text-slate-300 mt-1">
          Stay updated on potential AI matches, new ownership claims, and recovery confirmations.
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-14 text-slate-500 gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-[#2563EB]" />
          Loading notifications...
        </div>
      ) : notifications.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-sm">
          <Bell className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h2 className="text-lg font-semibold text-[#1E293B]">No Notifications</h2>
          <p className="text-sm text-slate-500 mt-1">
            You&apos;ll be notified here when AI finds a match or a claim updates.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`rounded-2xl border p-4 shadow-sm flex items-start justify-between gap-4 transition-colors ${
                n.is_read
                  ? "bg-white border-slate-200"
                  : "bg-blue-50/70 border-blue-200"
              }`}
            >
              <div className="space-y-1">
                <p
                  className={`text-sm ${
                    n.is_read ? "text-slate-700" : "font-semibold text-[#1E293B]"
                  }`}
                >
                  {n.message}
                </p>
                <p className="text-xs text-slate-400">
                  {new Date(n.created_at).toLocaleString()}
                </p>
              </div>

              {!n.is_read && (
                <button
                  onClick={() => handleMarkRead(n.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-blue-200 text-xs font-semibold text-[#2563EB] hover:bg-blue-50 shrink-0"
                >
                  <Check className="w-3.5 h-3.5" />
                  Mark Read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

