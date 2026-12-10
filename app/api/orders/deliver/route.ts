import { NextRequest, NextResponse } from "next/server";
import { withAdmin } from "@/lib/server/admin-json";
import { adminDb } from "@/lib/firebase-admin";
import { writeAudit } from "@/lib/server/audit";

export async function POST(req: NextRequest) {
  return withAdmin(req, async ({ uid }) => {
    const { orderId } = (await req.json()) as { orderId?: string };
    if (!orderId) {
      return NextResponse.json({ error: "orderId required" }, { status: 400 });
    }
    const db = adminDb();
    const orderRef = db.doc(`orders/${orderId}`);
    const orderSnap = await orderRef.get();
    if (!orderSnap.exists) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    const order = orderSnap.data()!;
    if (order.status !== "approved") {
      return NextResponse.json(
        { error: "Order harus approved dulu" },
        { status: 400 }
      );
    }
    const item = order.items?.[0];
    if (!item?.productId) {
      return NextResponse.json({ error: "Order kosong" }, { status: 400 });
    }

    const stockQ = await db
      .collection("accountStock")
      .where("productId", "==", item.productId)
      .where("status", "==", "available")
      .limit(1)
      .get();

    if (stockQ.empty) {
      return NextResponse.json(
        { error: "Stok akun kosong untuk produk ini" },
        { status: 409 }
      );
    }

    const stockDoc = stockQ.docs[0]!;
    const payload = stockDoc.data().payload || "";

    await db.runTransaction(async (tx) => {
      tx.update(stockDoc.ref, {
        status: "sold",
        orderId,
        soldTo: order.userId,
        soldAt: Date.now(),
      });
      tx.update(orderRef, {
        status: "delivered",
        deliveryPayload: payload,
        updatedAt: Date.now(),
      });
      const pref = db.doc(`products/${item.productId}`);
      const p = await tx.get(pref);
      if (p.exists) {
        const stock = Math.max(0, (p.data()?.stock || 1) - 1);
        tx.update(pref, { stock, updatedAt: Date.now() });
      }
    });

    await writeAudit({
      actorUid: uid,
      action: "order.deliver",
      targetPath: `orders/${orderId}`,
      after: { status: "delivered", stockId: stockDoc.id },
    });
    return NextResponse.json({ ok: true });
  });
}
