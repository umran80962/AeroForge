import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db, components } from "@/db";
import { requireAdmin } from "@/lib/auth";

const componentCreateSchema = z.object({
  slug: z.string().min(2).max(100),
  name: z.string().min(2).max(140),
  type: z.enum([
    "FRAME",
    "MOTOR",
    "PROPELLER",
    "FC_ESC_STACK",
    "CAMERA_GIMBAL",
    "VTX_RECEIVER",
    "BATTERY",
  ]),
  price: z.number().positive(),
  stock: z.number().int().min(0),
  weightGrams: z.number().positive(),
  specsJson: z.string(),
  compatibilityJson: z.string(),
  glbUrl: z.string().min(1),
  posterUrl: z.string().min(1),
  hotspotsJson: z.string().default("[]"),
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type");
  const rows = type
    ? db
        .select()
        .from(components)
        .where(eq(components.type, type as never))
        .orderBy(asc(components.id))
        .all()
    : db.select().from(components).orderBy(asc(components.type), asc(components.id)).all();

  return NextResponse.json({ components: rows });
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const body = await req.json();
    const parsed = componentCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid component payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const existing = db
      .select({ id: components.id })
      .from(components)
      .where(eq(components.slug, parsed.data.slug))
      .get();

    if (existing) {
      return NextResponse.json(
        { error: "A component with this slug already exists." },
        { status: 409 }
      );
    }

    const created = db.insert(components).values(parsed.data).returning().get();
    return NextResponse.json({ component: created }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to create component" }, { status: 500 });
  }
}
