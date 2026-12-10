import { NextRequest, NextResponse } from "next/server";
import { withAdmin } from "@/lib/server/admin-json";
import { adminDb } from "@/lib/firebase-admin";
import { writeAudit } from "@/lib/server/audit";

export async function GET(req: NextRequest) {
  return withAdmin(req, async () => {
    const snap = await adminDb()
      .collection("products")
      .orderBy("createdAt", "desc")
      .limit(200)
      .get();
    return NextResponse.json({
      products: snap.docs.map((d) => ({ id: d.id, ...d.data() })),
    });
  });
}

export async function POST(req: NextRequest) {
  return withAdmin(req, async ({ uid }) => {
    const body = await req.json();
    const name = String(body.name || "").trim();
    if (!name) {
      return NextResponse.json({ error: "name required" }, { status: 400 });
    }
    const ref = adminDb().collection("products").doc();
    const doc = {
      name,
      slug: String(body.slug || name.toLowerCase().replace(/\s+/g, "-")),
      categoryId: String(body.categoryId || ""),
      game: String(body.game || "Roblox"),
      price: Number(body.price) || 0,
      vipPrice:
        body.vipPrice !== undefined && body.vipPrice !== ""
          ? Number(body.vipPrice)
          : null,
      stock: Number(body.stock) || 0,
      description: String(body.description || ""),
      imageURL: String(body.imageURL || ""),
      active: body.active !== false,
      type: body.type || "standard",
      durationDays: body.durationDays ? Number(body.durationDays) : null,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    await ref.set(doc);
    await writeAudit({
      actorUid: uid,
      action: "product.create",
      targetPath: `products/${ref.id}`,
      after: { name, price: doc.price },
    });
    return NextResponse.json({ id: ref.id, ...doc });
  });
}

export async function PATCH(req: NextRequest) {
  return withAdmin(req, async ({ uid }) => {
    const body = await req.json();
    const id = String(body.id || "");
    if (!id) {
      return NextResponse.json({ error: "id required" }, { status: 400 });
    }
    const ref = adminDb().doc(`products/${id}`);
    const snap = await ref.get();
    if (!snap.exists) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    const patch: Record<string, unknown> = { updatedAt: Date.now() };
    for (const key of [
      "name", "slug", "categoryId", "game", "price", "vipPrice", "stock",
      "description", "imageURL", "active", "type", "durationDays",
    ]) {
      if (body[key] !== undefined) patch[key] = body[key];
    }
    await ref.update(patch);
    await writeAudit({
      actorUid: uid,
      action: "product.update",
      targetPath: `products/${id}`,
      after: patch,
    });
    return NextResponse.json({ ok: true });
  });
}

export async function DELETE(req: NextRequest) {
  return withAdmin(req, async ({ uid }) => {
    const id = req.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "id required" }, { status: 400 });
    }
    await adminDb().doc(`products/${id}`).delete();
    await writeAudit({
      actorUid: uid,
      action: "product.delete",
      targetPath: `products/${id}`,
    });
    return NextResponse.json({ ok: true });
  });
}
