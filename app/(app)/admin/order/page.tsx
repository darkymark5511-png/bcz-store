import OrdersAdmin from "@/components/admin/OrdersAdmin";

export default function AdminOrderPage() {
  return (
    <div className="space-y-3">
      <h1 className="text-xl font-black">Orders</h1>
      <p className="text-sm text-[var(--muted)]">
        Approve, kirim stok, reject, batal. Tercatat di audit.
      </p>
      <OrdersAdmin />
    </div>
  );
}
