import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, drones } from "@/db";
import { requireAdmin } from "@/lib/auth";

const droneUpdateSchema = z.object({
  name: z.string().min(2).max(140).optional(),
  category: z
    .enum([
      "FPV_FREESTYLE",
      "CINEMATIC_CAMERA",
      "LONG_RANGE",
      "AGRICULTURE_INDUSTRIAL",
      "MICRO_TINYWHOOP",
      "RACING",
    ])
    .optional(),
  tagline: z.string().min(4).optional(),
  description: z.string().min(10).optional(),
  price: z.number().positive().optional(),
  stock: z.number().int().min(0).optional(),
  specsJson: z.string().optional(),
  glbUrl: z.string().min(1).optional(),
  posterUrl: z.string().min(1).optional(),
  hotspotsJson: z.string().optional(),
  featured: z.boolean().optional(),
});

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const numId = Number(id);
  const drone = Number.isInteger(numId)
    ? db.select().from(drones).where(eq(drones.id, numId)).get()
    : db.select().from(drones).where(eq(drones.slug, id)).get();

  if (!drone) {
    return NextResponse.json({ error: "Drone not found" }, { status: 404 });
  }
  return NextResponse.json({ drone });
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
    const parsed = droneUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid drone update payload" },
        { status: 400 }
      );
    }

    const updated = db
      .update(drones)
      .set(parsed.data)
      .where(eq(drones.id, numId))
      .returning()
      .get();

    if (!updated) {
      return NextResponse.json({ error: "Drone not found" }, { status: 404 });
    }
    return NextResponse.json({ drone: updated });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to update drone" }, { status: 500 });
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
      .delete(drones)
      .where(eq(drones.id, numId))
      .returning()
      .get();
    if (!deleted) {
      return NextResponse.json({ error: "Drone not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to delete drone" }, { status: 500 });
  }
}
