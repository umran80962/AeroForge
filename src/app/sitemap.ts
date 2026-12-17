import type { MetadataRoute } from "next";
import { db, drones, components } from "@/db";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://aeroforge.example";
  const staticRoutes = [
    "",
    "/drones",
    "/components",
    "/builder",
    "/advisor",
    "/contact",
  ].map((route) => ({
    url: `${base}${route}`,
    lastModified: new Date(),
  }));

  const droneRoutes = db
    .select({ slug: drones.slug })
    .from(drones)
    .all()
    .map((d) => ({
      url: `${base}/drones/${d.slug}`,
      lastModified: new Date(),
    }));

  const compRoutes = db
    .select({ slug: components.slug })
    .from(components)
    .all()
    .map((c) => ({
      url: `${base}/components/${c.slug}`,
      lastModified: new Date(),
    }));

  return [...staticRoutes, ...droneRoutes, ...compRoutes];
}
