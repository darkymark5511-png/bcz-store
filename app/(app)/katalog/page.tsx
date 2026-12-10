"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  where,
} from "firebase/firestore";
import { getClientDb } from "@/lib/firebase";
import { useAuth } from "@/lib/auth-context";
import type { Product, Category } from "@/types";

export default function KatalogPage() {
  const { profile, vipExpiresAt } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [cat, setCat] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const vipActive =
    profile?.role === "vip" && !!vipExpiresAt && vipExpiresAt > Date.now();

  useEffect(() => {
    void getDocs(collection(getClientDb(), "categories"))
      .then((s) => {
        const rows = s.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Category, "id">) }))
          .filter((c) => c.active !== false)
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        setCategories(rows);
      })
      .catch(() => setCategories([]));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setErr("");
    const db = getClientDb();
    try {
      let snap;
      try {
        let q = query(
          collection(db, "products"),
          where("active", "==", true),
          orderBy("createdAt", "desc"),
          limit(48)
        );
        if (cat) {
          q = query(
            collection(db, "products"),
            where("active", "==", true),
            where("categoryId", "==", cat),
            orderBy("createdAt", "desc"),
            limit(48)
          );
        }
        snap = await getDocs(q);
      } catch {
        snap = await getDocs(query(collection(db, "products"), limit(80)));
      }
      let rows = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Product, "id">),
      }));
      rows = rows.filter((p) => p.active !== false);
      if (cat) rows = rows.filter((p) => p.categoryId === cat);
      rows.sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
      setProducts(rows);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Gagal muat katalog");
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [cat]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = products.filter((p) => {
    if (!search.trim()) return true;
    const s = search.toLowerCase();
    return (
      p.name?.toLowerCase().includes(s) ||
      p.game?.toLowerCase().includes(s) ||
      p.slug?.toLowerCase().includes(s)
    );
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-black tracking-tight">Katalog</h1>
        <div className="glass flex min-w-[200px] flex-1 items-center gap-2 rounded-2xl px-3 py-2.5">
          <span className="text-[var(--muted)]" aria-hidden>⌕</span>
          <input
            className="w-full bg-transparent text-sm outline-none placeholder:text-[var(--muted)]"
            placeholder="Cari produk Roblox"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setCat("")}
          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
            !cat ? "glass-chip" : "glass hover:bg-sky-500/10"
          }`}
        >
          Semua
        </button>
        {categories.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCat(c.id)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              cat === c.id ? "glass-chip" : "glass hover:bg-sky-500/10"
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>

      {err && (
        <div className="glass-card border border-red-500/30 p-4 text-sm text-red-500">
          {err}{" "}
          <button type="button" className="font-semibold text-sky-600 underline" onClick={() => void load()}>
            Coba lagi
          </button>
        </div>
      )}

      {loading && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="glass-card h-52 animate-pulse bg-sky-500/5" />
          ))}
        </div>
      )}

      {!loading && !err && filtered.length === 0 && (
        <div className="glass-card p-8 text-center text-sm text-[var(--muted)]">
          Belum ada produk{cat ? " di kategori ini" : ""}. Admin tambah di panel Produk.
        </div>
      )}

      {!loading && filtered.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((p) => {
            const price = vipActive && p.vipPrice != null ? p.vipPrice : p.price;
            return (
              <Link key={p.id} href={`/produk/${p.id}`} className="product-card">
                {p.imageURL ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.imageURL} alt="" className="h-36 w-full object-cover" />
                ) : (
                  <div className="flex h-36 items-center justify-center bg-sky-500/10 text-sm font-bold text-sky-600">
                    {(p.name || "RB").slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="p-3.5">
                  <h2 className="line-clamp-2 text-sm font-bold leading-snug">{p.name}</h2>
                  {p.game && <p className="mt-0.5 text-xs text-[var(--muted)]">{p.game}</p>}
                  <p className="mt-2 tabular-nums text-sm font-black text-sky-600 dark:text-sky-400">
                    Rp {Number(price || 0).toLocaleString("id-ID")}
                    {vipActive && p.vipPrice != null && (
                      <span className="ml-1.5 text-[10px] font-semibold text-amber-600">VIP</span>
                    )}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
