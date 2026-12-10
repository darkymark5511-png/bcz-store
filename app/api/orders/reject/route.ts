import { NextRequest, NextResponse } from "next/server";
import { withAdmin } from "@/lib/server/admin-json";
import { adminDb } from "@/lib/firebase-admin";
import { writeAudit } from "@/lib/server/audit";

export async function POST(req: NextRequest) {
  return withAdmin(req, async ({ uid }) => {
    const { orderId, reason } = (await req.json()) as {
      orderId?: string;
      reason?: string;
    };
    if (!orderId) {
      return NextResponse.json({ error: "orderId required" }, { status: 400 });
    }
    const ref = adminDb().doc(`orders/${orderId}`);
    const snap = await ref.get();
    if (!snap.exists) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    const before = snap.data();
    if (!["pending", "approved"].includes(before?.status)) {
      return NextResponse.json(
        { error: `Tidak bisa reject status ${before?.status}` },
        { status: 400 }
      );
    }
    await ref.update({
      status: "rejected",
      rejectReason: reason || "",
      updatedAt: Date.now(),
    });
    await writeAudit({
      actorUid: uid,
      action: "order.reject",
      targetPath: `orders/${orderId}`,
      before: { status: before?.status },
      after: { status: "rejected", reason },
    });
    return NextResponse.json({ ok: true });
  });
}
