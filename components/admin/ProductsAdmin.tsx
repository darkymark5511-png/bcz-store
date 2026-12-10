"use client";

import { useCallback, useEffect, useState } from "react";
import { adminFetch } from "@/lib/admin-api";

type Product = {
  id: string;
  name: string;
  price: number;
  vipPrice?: number | null;
  stock: number;
  active: boolean;
};

export default function ProductsAdmin() {
  const [products, setProducts] = useState<Product[]>([]);
  const [err, setErr] = useState("");
  const [form, setForm] = useState({
    name: "",
    price: "",
    vipPrice: "",
    stock: "0",
    description: "",
  });

  const load = useCallback(async () => {
    try {
      const data = await adminFetch("/api/admin/products");
      setProducts(data.products || []);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Gagal");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    try {
      await adminFetch("/api/admin/products", {
        method: "POST",
        body: JSON.stringify({
          name: form.name,
          price: Number(form.price),
          vipPrice: form.vipPrice ? Number(form.vipPrice) : null,
          stock: Number(form.stock),
          description: form.description,
        }),
      });
      setForm({ name: "", price: "", vipPrice: "", stock: "0", description: "" });
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Gagal create");
    }
  }

  async function toggleActive(p: Product) {
    await adminFetch("/api/admin/products", {
      method: "PATCH",
      body: JSON.stringify({ id: p.id, active: !p.active }),
    });
    await load();
  }

  async function remove(id: string) {
    if (!confirm("Hapus produk?")) return;
    await adminFetch(`/api/admin/products?id=${id}`, { method: "DELETE" });
    await load();
  }

  return (
    <div className="space-y-4">
      <form onSubmit={create} className="glass-card grid gap-2 p-4 sm:grid-cols-2">
        <input className="rounded-xl border border-white/10 bg-transparent px-3 py-2 text-sm" placeholder="Nama produk" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <input className="rounded-xl border border-white/10 bg-transparent px-3 py-2 text-sm" placeholder="Harga" type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required />
        <input className="rounded-xl border border-white/10 bg-transparent px-3 py-2 text-sm" placeholder="Harga VIP" type="number" value={form.vipPrice} onChange={(e) => setForm({ ...form, vipPrice: e.target.value })} />
        <input className="rounded-xl border border-white/10 bg-transparent px-3 py-2 text-sm" placeholder="Stok" type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} />
        <input className="rounded-xl border border-white/10 bg-transparent px-3 py-2 text-sm sm:col-span-2" placeholder="Deskripsi" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <button type="submit" className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-bold text-white sm:col-span-2">Tambah produk</button>
      </form>
      {err && <p className="text-sm text-red-500">{err}</p>}
      <div className="overflow-x-auto rounded-2xl border border-white/10">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="text-xs uppercase text-[var(--muted)]">
            <tr>
              <th className="px-3 py-2">Nama</th>
              <th className="px-3 py-2">Harga</th>
              <th className="px-3 py-2">Stok</th>
              <th className="px-3 py-2">Aktif</th>
              <th className="px-3 py-2">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id} className="border-t border-white/5">
                <td className="px-3 py-2 font-medium">{p.name}</td>
                <td className="px-3 py-2 tabular-nums">
                  Rp {Number(p.price).toLocaleString("id-ID")}
                  {p.vipPrice != null && (
                    <span className="ml-1 text-xs text-amber-600">/ VIP {Number(p.vipPrice).toLocaleString("id-ID")}</span>
                  )}
                </td>
                <td className="px-3 py-2">{p.stock}</td>
                <td className="px-3 py-2">{p.active ? "ya" : "tidak"}</td>
                <td className="px-3 py-2 space-x-1">
                  <button type="button" className="rounded-lg glass px-2 py-1 text-[11px] font-semibold" onClick={() => void toggleActive(p)}>Toggle</button>
                  <button type="button" className="rounded-lg bg-red-600/80 px-2 py-1 text-[11px] font-bold text-white" onClick={() => void remove(p.id)}>Hapus</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
