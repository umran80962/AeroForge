import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, components } from "@/db";
import { requireAdmin } from "@/lib/auth";

const componentUpdateSchema = z.object({
  name: z.string().min(2).max(140).optional(),
  type: z
    .enum([
      "FRAME",
      "MOTOR",
      "PROPELLER",
      "FC_ESC_STACK",
      "CAMERA_GIMBAL",
      "VTX_RECEIVER",
      "BATTERY",
    ])
    .optional(),
  price: z.number().positive().optional(),
  stock: z.number().int().min(0).optional(),
  weightGrams: z.number().positive().optional(),
  specsJson: z.string().optional(),
  compatibilityJson: z.string().optional(),
  glbUrl: z.string().min(1).optional(),
  posterUrl: z.string().min(1).optional(),
  hotspotsJson: z.string().optional(),
});

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const numId = Number(id);
  const comp = Number.isInteger(numId)
    ? db.select().from(components).where(eq(components.id, numId)).get()
    : db.select().from(components).where(eq(components.slug, id)).get();

  if (!comp) {
    return NextResponse.json({ error: "Component not found" }, { status: 404 });
  }
  return NextResponse.json({ component: comp });
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const numId = Number(id);
    if (!Number.isInteger(numId)) {
      return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
    }
    const body = await req.json();
    const parsed = componentUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }
    const updated = db
      .update(components)
      .set(parsed.data)
      .where(eq(components.id, numId))
      .returning()
      .get();
    if (!updated) {
      return NextResponse.json({ error: "Component not found" }, { status: 404 });
    }
    return NextResponse.json({ component: updated });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to update component" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const numId = Number(id);
    if (!Number.isInteger(numId)) {
      return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
    }
    const deleted = db
      .delete(components)
      .where(eq(components.id, numId))
      .returning()
      .get();
    if (!deleted) {
      return NextResponse.json({ error: "Component not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to delete component" }, { status: 500 });
  }
}
