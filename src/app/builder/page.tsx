import { asc, eq } from "drizzle-orm";
import { db, components, customBuilds } from "@/db";
import { DroneBuilderClient } from "@/components/builder/DroneBuilderClient";
import type { ComponentType } from "@/types/domain";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "3D Custom Drone Configurator",
  description:
    "Assemble custom FPV, cinema, and long-range drones in real-time 3D with automatic compatibility validation.",
};

export default async function BuilderPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const allComponents = db
    .select()
    .from(components)
    .orderBy(asc(components.id))
    .all();

  const firstOfType = (t: ComponentType) =>
    allComponents.find((c) => c.type === t)?.id ?? 1;

  let initialSelection: Record<ComponentType, number> = {
    FRAME: Number(sp.frameId) || firstOfType("FRAME"),
    MOTOR: Number(sp.motorId) || firstOfType("MOTOR"),
    PROPELLER: Number(sp.propellerId) || firstOfType("PROPELLER"),
    FC_ESC_STACK: Number(sp.stackId) || firstOfType("FC_ESC_STACK"),
    CAMERA_GIMBAL: Number(sp.cameraId) || firstOfType("CAMERA_GIMBAL"),
    VTX_RECEIVER: Number(sp.vtxId) || firstOfType("VTX_RECEIVER"),
    BATTERY: Number(sp.batteryId) || firstOfType("BATTERY"),
  };

  let initialBuildName = sp.name;

  if (sp.buildId) {
    const saved = db
      .select()
      .from(customBuilds)
      .where(eq(customBuilds.id, Number(sp.buildId)))
      .get();
    if (saved) {
      initialSelection = {
        FRAME: saved.frameId,
        MOTOR: saved.motorId,
        PROPELLER: saved.propellerId,
        FC_ESC_STACK: saved.stackId,
        CAMERA_GIMBAL: saved.cameraId,
        VTX_RECEIVER: saved.vtxId,
        BATTERY: saved.batteryId,
      };
      initialBuildName = saved.name;
    }
  }

  return (
    <DroneBuilderClient
      allComponents={allComponents}
      initialSelection={initialSelection}
      initialBuildName={initialBuildName}
    />
  );
}
