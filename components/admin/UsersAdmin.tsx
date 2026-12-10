"use client";

import { useCallback, useEffect, useState } from "react";
import { adminFetch } from "@/lib/admin-api";

type U = {
  id: string;
  username?: string;
  email?: string;
  role?: string;
};

export default function UsersAdmin() {
  const [users, setUsers] = useState<U[]>([]);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    const data = await adminFetch("/api/admin/users");
    setUsers(data.users || []);
  }, []);

  useEffect(() => {
    void load().catch((e) => setErr(String(e.message || e)));
  }, [load]);

  async function setRole(uid: string, role: string) {
    await adminFetch("/api/admin/users", {
      method: "PATCH",
      body: JSON.stringify({ uid, role }),
    });
    await load();
  }

  return (
    <div className="space-y-3">
      {err && <p className="text-sm text-red-500">{err}</p>}
      <div className="overflow-x-auto rounded-2xl border border-white/10">
        <table className="w-full min-w-[520px] text-left text-sm">
          <thead className="text-xs uppercase text-[var(--muted)]">
            <tr>
              <th className="px-3 py-2">User</th>
              <th className="px-3 py-2">Email</th>
              <th className="px-3 py-2">Role</th>
              <th className="px-3 py-2">Set</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-t border-white/5">
                <td className="px-3 py-2">{u.username || u.id.slice(0, 8)}</td>
                <td className="px-3 py-2 text-xs text-[var(--muted)]">{u.email || "-"}</td>
                <td className="px-3 py-2 font-semibold">{u.role || "newbie"}</td>
                <td className="px-3 py-2 space-x-1">
                  {["newbie", "vip", "admin"].map((r) => (
                    <button
                      key={r}
                      type="button"
                      className="rounded-lg glass px-2 py-1 text-[11px] font-semibold"
                      onClick={() => void setRole(u.id, r)}
                    >
                      {r}
                    </button>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
