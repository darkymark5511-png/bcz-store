import { NextResponse } from "next/server";
import { requireAdminFromBearer } from "@/lib/auth/requireUser";

export async function withAdmin(
  req: Request,
  handler: (ctx: { uid: string; email: string }) => Promise<NextResponse>
) {
  const gate = await requireAdminFromBearer(req.headers.get("authorization"));
  if (!gate.ok) return gate.response;
  try {
    return await handler({ uid: gate.uid, email: gate.email });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Server error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
