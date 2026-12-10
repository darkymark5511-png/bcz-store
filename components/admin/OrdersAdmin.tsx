"use client";

import { useCallback, useEffect, useState } from "react";
import { adminFetch } from "@/lib/admin-api";

type OrderRow = {
  id: string;
  username?: string;
  total?: number;
  status?: string;
  createdAt?: number;
  items?: { name: string; price: number }[];
  rejectReason?: string;
};

const STATUSES = ["all", "pending", "approved", "delivered", "rejected", "cancelled"];

export default function OrdersAdmin() {
  const [status, setStatus] = useState("pending");
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    setErr("");
    try {
      const q = status === "all" ? "" : `?status=${status}`;
      const data = await adminFetch(`/api/admin/orders${q}`);
      setOrders(data.orders || []);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Gagal load");
    }
  }, [status]);

  useEffect(() => {
    void load();
  }, [load]);

  async function act(path: string, orderId: string, extra?: object) {
    setBusy(orderId + path);
    setErr("");
    try {
      await adminFetch(path, {
        method: "POST",
        body: JSON.stringify({ orderId, ...extra }),
      });
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Gagal");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatus(s)}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
              status === s
                ? "bg-sky-600 text-white"
                : "glass hover:bg-sky-500/10"
            }`}
          >
            {s}
          </button>
        ))}
        <button
          type="button"
          onClick={() => void load()}
          className="rounded-xl px-3 py-1.5 text-xs font-semibold glass"
        >
          Refresh
        </button>
      </div>
      {err && (
        <p className="rounded-xl bg-red-500/10 px-3 py-2 text-sm text-red-600">{err}</p>
      )}
      <div className="overflow-x-auto rounded-2xl border border-white/10">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-black/5 text-xs uppercase tracking-wide text-[var(--muted)] dark:bg-white/5">
            <tr>
              <th className="px-3 py-2">Order</th>
              <th className="px-3 py-2">User</th>
              <th className="px-3 py-2">Item</th>
              <th className="px-3 py-2">Total</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="border-t border-white/5">
                <td className="px-3 py-2 font-mono text-xs">{o.id.slice(0, 8)}</td>
                <td className="px-3 py-2">{o.username || "-"}</td>
                <td className="px-3 py-2">{o.items?.[0]?.name || "-"}</td>
                <td className="px-3 py-2 tabular-nums">
                  Rp {(o.total || 0).toLocaleString("id-ID")}
                </td>
                <td className="px-3 py-2">
                  <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-xs font-semibold text-sky-700 dark:text-sky-300">
                    {o.status}
                  </span>
                </td>
                <td className="px-3 py-2">
                  <div className="flex flex-wrap gap-1">
                    {o.status === "pending" && (
                      <button
                        type="button"
                        disabled={!!busy}
                        className="rounded-lg bg-emerald-600 px-2 py-1 text-[11px] font-bold text-white"
                        onClick={() => void act("/api/orders/approve", o.id)}
                      >
                        Approve
                      </button>
                    )}
                    {o.status === "approved" && (
                      <button
                        type="button"
                        disabled={!!busy}
                        className="rounded-lg bg-sky-600 px-2 py-1 text-[11px] font-bold text-white"
                        onClick={() => void act("/api/orders/deliver", o.id)}
                      >
                        Kirim
                      </button>
                    )}
                    {["pending", "approved"].includes(o.status || "") && (
                      <>
                        <button
                          type="button"
                          disabled={!!busy}
                          className="rounded-lg bg-amber-600 px-2 py-1 text-[11px] font-bold text-white"
                          onClick={() => {
                            const reason = prompt("Alasan reject?") || "";
                            void act("/api/orders/reject", o.id, { reason });
                          }}
                        >
                          Reject
                        </button>
                        <button
                          type="button"
                          disabled={!!busy}
                          className="rounded-lg bg-red-600/80 px-2 py-1 text-[11px] font-bold text-white"
                          onClick={() => void act("/api/orders/cancel", o.id)}
                        >
                          Batal
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {!orders.length && (
              <tr>
                <td colSpan={6} className="px-3 py-8 text-center text-[var(--muted)]">
                  Tidak ada order.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
