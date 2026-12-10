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
    if (before?.status !== "pending") {
      return NextResponse.json(
        { error: `Status sekarang: ${before?.status}` },
        { status: 400 }
      );
    }
    await ref.update({ status: "approved", updatedAt: Date.now() });
    await writeAudit({
      actorUid: uid,
      action: "order.approve",
      targetPath: `orders/${orderId}`,
      before: { status: before.status },
      after: { status: "approved" },
    });
    return NextResponse.json({ ok: true });
  });
}
