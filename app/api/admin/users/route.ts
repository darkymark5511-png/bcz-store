import { NextRequest, NextResponse } from "next/server";
import { withAdmin } from "@/lib/server/admin-json";
import { adminDb } from "@/lib/firebase-admin";
import { writeAudit } from "@/lib/server/audit";

export async function GET(req: NextRequest) {
  return withAdmin(req, async () => {
    const snap = await adminDb()
      .collection("users")
      .orderBy("createdAt", "desc")
      .limit(200)
      .get();
    return NextResponse.json({
      users: snap.docs.map((d) => ({ id: d.id, ...d.data() })),
    });
  });
}

export async function PATCH(req: NextRequest) {
  return withAdmin(req, async ({ uid }) => {
    const body = await req.json();
    const targetUid = String(body.uid || "");
    const role = String(body.role || "");
    if (!targetUid || !["newbie", "vip", "admin"].includes(role)) {
      return NextResponse.json({ error: "uid + role invalid" }, { status: 400 });
    }
    const uref = adminDb().doc(`users/${targetUid}`);
    const before = (await uref.get()).data();
    await uref.set({ role, updatedAt: Date.now() }, { merge: true });
    if (role === "admin") {
      await adminDb().doc(`admins/${targetUid}`).set({
        enabled: true,
        email: before?.email || "",
        updatedAt: Date.now(),
      });
    } else {
      const adm = adminDb().doc(`admins/${targetUid}`);
      if ((await adm.get()).exists) {
        await adm.set({ enabled: false, updatedAt: Date.now() }, { merge: true });
      }
    }
    await writeAudit({
      actorUid: uid,
      action: "user.setRole",
      targetPath: `users/${targetUid}`,
      before: { role: before?.role },
      after: { role },
    });
    return NextResponse.json({ ok: true });
  });
}
