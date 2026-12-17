import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, customBuilds } from "@/db";
import { requireAuth } from "@/lib/auth";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const numId = Number(id);
  if (!Number.isInteger(numId)) {
    return NextResponse.json({ error: "Invalid build ID" }, { status: 400 });
  }
  const build = db
    .select()
    .from(customBuilds)
    .where(eq(customBuilds.id, numId))
    .get();
  if (!build) {
    return NextResponse.json({ error: "Build not found" }, { status: 404 });
  }
  return NextResponse.json({ build });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const numId = Number(id);
    if (!Number.isInteger(numId)) {
      return NextResponse.json({ error: "Invalid build ID" }, { status: 400 });
    }
    const existing = db
      .select()
      .from(customBuilds)
      .where(eq(customBuilds.id, numId))
      .get();
    if (!existing) {
      return NextResponse.json({ error: "Build not found" }, { status: 404 });
    }
    if (existing.userId !== user.id && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    db.delete(customBuilds).where(eq(customBuilds.id, numId)).run();
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to delete build" }, { status: 500 });
  }
}
