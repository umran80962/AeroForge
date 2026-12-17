import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db, drones } from "@/db";
import { requireAdmin } from "@/lib/auth";

const droneCreateSchema = z.object({
  slug: z.string().min(2).max(100),
  name: z.string().min(2).max(140),
  category: z.enum([
    "FPV_FREESTYLE",
    "CINEMATIC_CAMERA",
    "LONG_RANGE",
    "AGRICULTURE_INDUSTRIAL",
    "MICRO_TINYWHOOP",
    "RACING",
  ]),
  tagline: z.string().min(4),
  description: z.string().min(10),
  price: z.number().positive(),
  stock: z.number().int().min(0),
  specsJson: z.string(),
  glbUrl: z.string().min(1),
  posterUrl: z.string().min(1),
  hotspotsJson: z.string().default("[]"),
  featured: z.boolean().default(false),
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category");
  const rows = category
    ? db
        .select()
        .from(drones)
        .where(eq(drones.category, category as never))
        .orderBy(desc(drones.featured), desc(drones.id))
        .all()
    : db
        .select()
        .from(drones)
        .orderBy(desc(drones.featured), desc(drones.id))
        .all();

  return NextResponse.json({ drones: rows });
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const body = await req.json();
    const parsed = droneCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid drone payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const existing = db
      .select({ id: drones.id })
      .from(drones)
      .where(eq(drones.slug, parsed.data.slug))
      .get();

    if (existing) {
      return NextResponse.json(
        { error: "A drone with this slug already exists." },
        { status: 409 }
      );
    }

    const created = db.insert(drones).values(parsed.data).returning().get();
    return NextResponse.json({ drone: created }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to create drone" }, { status: 500 });
  }
}
