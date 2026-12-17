import { NextResponse } from "next/server";
import { desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db, components, customBuilds } from "@/db";
import { getSessionUser } from "@/lib/auth";
import { evaluateBuildTelemetry, parseCompatibility } from "@/lib/telemetry/engine";

const buildSchema = z.object({
  name: z.string().min(2).max(120),
  frameId: z.number().int().positive(),
  motorId: z.number().int().positive(),
  propellerId: z.number().int().positive(),
  stackId: z.number().int().positive(),
  cameraId: z.number().int().positive(),
  vtxId: z.number().int().positive(),
  batteryId: z.number().int().positive(),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ builds: [] });
  }
  const rows = db
    .select()
    .from(customBuilds)
    .where(eq(customBuilds.userId, user.id))
    .orderBy(desc(customBuilds.id))
    .all();

  return NextResponse.json({ builds: rows });
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    const body = await req.json();
    const parsed = buildSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "All 7 modular component slots and a build name are required." },
        { status: 400 }
      );
    }

    const ids = [
      parsed.data.frameId,
      parsed.data.motorId,
      parsed.data.propellerId,
      parsed.data.stackId,
      parsed.data.cameraId,
      parsed.data.vtxId,
      parsed.data.batteryId,
    ];
    const rows = db
      .select()
      .from(components)
      .where(inArray(components.id, ids))
      .all();

    const byId = new Map(rows.map((r) => [r.id, r]));
    const frame = byId.get(parsed.data.frameId);
    const motor = byId.get(parsed.data.motorId);
    const propeller = byId.get(parsed.data.propellerId);
    const stack = byId.get(parsed.data.stackId);
    const camera = byId.get(parsed.data.cameraId);
    const vtx = byId.get(parsed.data.vtxId);
    const battery = byId.get(parsed.data.batteryId);

    if (!frame || !motor || !propeller || !stack || !camera || !vtx || !battery) {
      return NextResponse.json(
        { error: "One or more selected components do not exist." },
        { status: 404 }
      );
    }

    const toInput = (c: typeof frame) => ({
      id: c.id,
      name: c.name,
      type: c.type,
      price: c.price,
      weightGrams: c.weightGrams,
      compatibility: parseCompatibility(c.compatibilityJson),
    });

    const report = evaluateBuildTelemetry({
      frame: toInput(frame),
      motor: toInput(motor),
      propeller: toInput(propeller),
      stack: toInput(stack),
      camera: toInput(camera),
      vtx: toInput(vtx),
      battery: toInput(battery),
    });

    const created = db
      .insert(customBuilds)
      .values({
        userId: user?.id ?? null,
        name: parsed.data.name.trim(),
        frameId: frame.id,
        motorId: motor.id,
        propellerId: propeller.id,
        stackId: stack.id,
        cameraId: camera.id,
        vtxId: vtx.id,
        batteryId: battery.id,
        totalWeightGrams: report.totalWeightGrams,
        estimatedThrustGrams: report.estimatedThrustGrams,
        thrustToWeightRatio: report.thrustToWeightRatio,
        estimatedFlightMins: report.estimatedFlightMins,
        totalPrice: report.totalPrice,
      })
      .returning()
      .get();

    return NextResponse.json({ build: created, telemetry: report }, { status: 201 });
  } catch (err) {
    console.error("Save build error:", err);
    return NextResponse.json({ error: "Failed to save custom build." }, { status: 500 });
  }
}
