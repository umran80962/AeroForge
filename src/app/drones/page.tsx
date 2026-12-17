import { desc } from "drizzle-orm";
import { db, drones } from "@/db";
import { DronesCatalogClient } from "@/components/store/DronesCatalogClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Ready-to-Fly Drones",
  description:
    "Browse AeroForge FPV freestyle, cinematic gimbal, long-range, industrial RTK, and racing multirotors.",
};

export default async function DronesPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const sp = await searchParams;
  const allDrones = db
    .select()
    .from(drones)
    .orderBy(desc(drones.featured), desc(drones.id))
    .all();

  return (
    <DronesCatalogClient
      initialDrones={allDrones}
      initialCategory={sp.category || "ALL"}
    />
  );
}
