"use client";

import { useCallback, useEffect, useState } from "react";
import { adminFetch } from "@/lib/admin-api";

export default function StockAdmin() {
  const [stock, setStock] = useState<
    { id: string; productId: string; status: string }[]
  >([]);
  const [msg, setMsg] = useState("");
  const [form, setForm] = useState({
    productId: "",
    username: "",
    password: "",
    extraInfo: "",
  });

  const load = useCallback(async () => {
    const data = await adminFetch("/api/admin/stock");
    setStock(data.stock || []);
  }, []);

  useEffect(() => {
    void load().catch((e) => setMsg(String(e.message || e)));
  }, [load]);

  async function addOne(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    await adminFetch("/api/admin/stock", {
      method: "POST",
      body: JSON.stringify(form),
    });
    setForm({ productId: "", username: "", password: "", extraInfo: "" });
    setMsg("Stok ditambah");
    await load();
  }

  return (
    <div className="space-y-4">
      <form onSubmit={addOne} className="glass-card grid gap-2 p-4 sm:grid-cols-2">
        <input className="rounded-xl border border-white/10 bg-transparent px-3 py-2 text-sm" placeholder="productId" value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })} required />
        <input className="rounded-xl border border-white/10 bg-transparent px-3 py-2 text-sm" placeholder="username akun" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required />
        <input className="rounded-xl border border-white/10 bg-transparent px-3 py-2 text-sm" placeholder="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
        <input className="rounded-xl border border-white/10 bg-transparent px-3 py-2 text-sm" placeholder="extra (opsional)" value={form.extraInfo} onChange={(e) => setForm({ ...form, extraInfo: e.target.value })} />
        <button type="submit" className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-bold text-white sm:col-span-2">Tambah stok</button>
      </form>
      {msg && <p className="text-sm text-sky-600">{msg}</p>}
      <div className="overflow-x-auto rounded-2xl border border-white/10">
        <table className="w-full min-w-[480px] text-left text-sm">
          <thead className="text-xs uppercase text-[var(--muted)]">
            <tr>
              <th className="px-3 py-2">ID</th>
              <th className="px-3 py-2">Product</th>
              <th className="px-3 py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {stock.map((s) => (
              <tr key={s.id} className="border-t border-white/5">
                <td className="px-3 py-2 font-mono text-xs">{s.id.slice(0, 8)}</td>
                <td className="px-3 py-2 font-mono text-xs">{s.productId}</td>
                <td className="px-3 py-2">{s.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
