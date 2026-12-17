import { asc } from "drizzle-orm";
import { db, components } from "@/db";
import { ComponentsCatalogClient } from "@/components/store/ComponentsCatalogClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Modular Components & Spare Parts",
  description:
    "Carbon frames, brushless motors, propellers, FC/ESC stacks, FPV optics, VTX units, and LiPo packs.",
};

export default function ComponentsPage() {
  const rows = db
    .select()
    .from(components)
    .orderBy(asc(components.type), asc(components.id))
    .all();

  return <ComponentsCatalogClient initialComponents={rows} />;
}
