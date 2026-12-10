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
    const ref = adminDb().doc(`orders/${orderId}`);
    const snap = await ref.get();
    if (!snap.exists) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    const before = snap.data();
    if (before?.status === "delivered") {
      return NextResponse.json(
        { error: "Order sudah delivered" },
        { status: 400 }
      );
    }
    if (before?.status === "cancelled") {
      return NextResponse.json({ ok: true });
    }
    await ref.update({ status: "cancelled", updatedAt: Date.now() });
    await writeAudit({
      actorUid: uid,
      action: "order.cancel",
      targetPath: `orders/${orderId}`,
      before: { status: before?.status },
      after: { status: "cancelled" },
    });
    return NextResponse.json({ ok: true });
  });
}
