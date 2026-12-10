import { NextRequest, NextResponse } from "next/server";
import { withAdmin } from "@/lib/server/admin-json";
import { adminDb } from "@/lib/firebase-admin";
import { writeAudit } from "@/lib/server/audit";

export async function GET(req: NextRequest) {
  return withAdmin(req, async () => {
    const productId = req.nextUrl.searchParams.get("productId");
    try {
      let q: FirebaseFirestore.Query = adminDb()
        .collection("accountStock")
        .orderBy("createdAt", "desc")
        .limit(200);
      if (productId) {
        q = adminDb()
          .collection("accountStock")
          .where("productId", "==", productId)
          .limit(200);
      }
      const snap = await q.get();
      return NextResponse.json({
        stock: snap.docs.map((d) => ({ id: d.id, ...d.data() })),
      });
    } catch {
      const snap = await adminDb().collection("accountStock").limit(200).get();
      return NextResponse.json({
        stock: snap.docs.map((d) => ({ id: d.id, ...d.data() })),
      });
    }
  });
}

export async function POST(req: NextRequest) {
  return withAdmin(req, async ({ uid }) => {
    const body = await req.json();
    const productId = String(body.productId || "");
    const username = String(body.username || "");
    const password = String(body.password || "");
    if (!productId || !username || !password) {
      return NextResponse.json(
        { error: "productId, username, password required" },
        { status: 400 }
      );
    }
    const payload = `user=${username} pass=${password}${
      body.extraInfo ? ` extra=${body.extraInfo}` : ""
    }`;
    const ref = adminDb().collection("accountStock").doc();
    await ref.set({
      productId,
      payload,
      status: "available",
      createdAt: Date.now(),
    });
    await writeAudit({
      actorUid: uid,
      action: "stock.add",
      targetPath: `accountStock/${ref.id}`,
      after: { productId },
    });
    return NextResponse.json({ id: ref.id });
  });
}
