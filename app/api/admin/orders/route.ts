import { NextRequest, NextResponse } from "next/server";
import { withAdmin } from "@/lib/server/admin-json";
import { adminDb } from "@/lib/firebase-admin";

export async function GET(req: NextRequest) {
  return withAdmin(req, async () => {
    const status = req.nextUrl.searchParams.get("status");
    let q: FirebaseFirestore.Query = adminDb()
      .collection("orders")
      .orderBy("createdAt", "desc")
      .limit(100);
    if (status && status !== "all") {
      q = adminDb()
        .collection("orders")
        .where("status", "==", status)
        .orderBy("createdAt", "desc")
        .limit(100);
    }
    const snap = await q.get();
    const orders = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    return NextResponse.json({ orders });
  });
}
