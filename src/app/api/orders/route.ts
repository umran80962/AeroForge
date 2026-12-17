import { NextResponse } from "next/server";
import { desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import {
  db,
  sqlite,
  drones,
  components,
  customBuilds,
  orders,
  orderItems,
} from "@/db";
import { getSessionUser } from "@/lib/auth";
import { evaluateBuildTelemetry, parseCompatibility } from "@/lib/telemetry/engine";

const cartItemSchema = z.discriminatedUnion("itemType", [
  z.object({
    itemType: z.literal("DRONE"),
    droneId: z.number().int().positive(),
    quantity: z.number().int().min(1).max(20),
    assemblyOption: z.string().optional(),
  }),
  z.object({
    itemType: z.literal("COMPONENT"),
    componentId: z.number().int().positive(),
    quantity: z.number().int().min(1).max(50),
    assemblyOption: z.string().optional(),
  }),
  z.object({
    itemType: z.literal("CUSTOM_BUILD"),
    customBuildId: z.number().int().positive().optional(),
    buildName: z.string().min(2).max(120).optional(),
    assemblyOption: z.enum([
      "Pre-Assembled & Bench-Tested",
      "DIY Kit",
    ]),
    quantity: z.number().int().min(1).max(10),
    componentIds: z
      .object({
        frameId: z.number().int().positive(),
        motorId: z.number().int().positive(),
        propellerId: z.number().int().positive(),
        stackId: z.number().int().positive(),
        cameraId: z.number().int().positive(),
        vtxId: z.number().int().positive(),
        batteryId: z.number().int().positive(),
      })
      .optional(),
  }),
]);

const createOrderSchema = z.object({
  items: z.array(cartItemSchema).min(1),
  shippingAddress: z.object({
    fullName: z.string().min(2),
    street: z.string().min(3),
    city: z.string().min(2),
    state: z.string().min(1),
    postalCode: z.string().min(2),
    country: z.string().min(2),
    phone: z.string().min(4),
  }),
  paymentMethod: z.string().min(2),
});

const ASSEMBLY_SURCHARGE = 89;

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const orderList =
    user.role === "ADMIN"
      ? db.select().from(orders).orderBy(desc(orders.id)).all()
      : db
          .select()
          .from(orders)
          .where(eq(orders.userId, user.id))
          .orderBy(desc(orders.id))
          .all();

  const itemsAll =
    orderList.length > 0
      ? db
          .select()
          .from(orderItems)
          .where(
            inArray(
              orderItems.orderId,
              orderList.map((o) => o.id)
            )
          )
          .all()
      : [];

  const grouped = orderList.map((ord) => ({
    ...ord,
    items: itemsAll.filter((it) => it.orderId === ord.id),
  }));

  return NextResponse.json({ orders: grouped });
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    const body = await req.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid checkout data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const result = sqlite.transaction(() => {
      let totalAmount = 0;
      const preparedItems: Array<{
        droneId: number | null;
        componentId: number | null;
        customBuildId: number | null;
        itemType: "DRONE" | "COMPONENT" | "CUSTOM_BUILD";
        nameSnapshot: string;
        assemblyOption: string | null;
        unitPrice: number;
        quantity: number;
      }> = [];

      for (const item of parsed.data.items) {
        if (item.itemType === "DRONE") {
          const drone = db
            .select()
            .from(drones)
            .where(eq(drones.id, item.droneId))
            .get();
          if (!drone) {
            throw new Error(`Drone #${item.droneId} not found.`);
          }
          if (drone.stock < item.quantity) {
            throw new Error(
              `Insufficient stock for ${drone.name} (${drone.stock} remaining).`
            );
          }
          db.update(drones)
            .set({ stock: drone.stock - item.quantity })
            .where(eq(drones.id, drone.id))
            .run();

          totalAmount += drone.price * item.quantity;
          preparedItems.push({
            droneId: drone.id,
            componentId: null,
            customBuildId: null,
            itemType: "DRONE",
            nameSnapshot: drone.name,
            assemblyOption: item.assemblyOption ?? "RTF Bench-Tested",
            unitPrice: drone.price,
            quantity: item.quantity,
          });
        } else if (item.itemType === "COMPONENT") {
          const comp = db
            .select()
            .from(components)
            .where(eq(components.id, item.componentId))
            .get();
          if (!comp) {
            throw new Error(`Component #${item.componentId} not found.`);
          }
          if (comp.stock < item.quantity) {
            throw new Error(
              `Insufficient stock for ${comp.name} (${comp.stock} remaining).`
            );
          }
          db.update(components)
            .set({ stock: comp.stock - item.quantity })
            .where(eq(components.id, comp.id))
            .run();

          totalAmount += comp.price * item.quantity;
          preparedItems.push({
            droneId: null,
            componentId: comp.id,
            customBuildId: null,
            itemType: "COMPONENT",
            nameSnapshot: comp.name,
            assemblyOption: item.assemblyOption ?? "Spare Part",
            unitPrice: comp.price,
            quantity: item.quantity,
          });
        } else {
          // CUSTOM_BUILD
          let buildRow = item.customBuildId
            ? db
                .select()
                .from(customBuilds)
                .where(eq(customBuilds.id, item.customBuildId))
                .get()
            : undefined;

          const compIds = buildRow
            ? {
                frameId: buildRow.frameId,
                motorId: buildRow.motorId,
                propellerId: buildRow.propellerId,
                stackId: buildRow.stackId,
                cameraId: buildRow.cameraId,
                vtxId: buildRow.vtxId,
                batteryId: buildRow.batteryId,
              }
            : item.componentIds;

          if (!compIds) {
            throw new Error("Custom build requires component IDs or build ID.");
          }

          const allIds = Object.values(compIds);
          const compRows = db
            .select()
            .from(components)
            .where(inArray(components.id, allIds))
            .all();
          const byId = new Map(compRows.map((c) => [c.id, c]));

          const requirements: Array<{ id: number; qtyPerBuild: number }> = [
            { id: compIds.frameId, qtyPerBuild: 1 },
            { id: compIds.motorId, qtyPerBuild: 4 },
            { id: compIds.propellerId, qtyPerBuild: 4 },
            { id: compIds.stackId, qtyPerBuild: 1 },
            { id: compIds.cameraId, qtyPerBuild: 1 },
            { id: compIds.vtxId, qtyPerBuild: 1 },
            { id: compIds.batteryId, qtyPerBuild: 1 },
          ];

          for (const reqPart of requirements) {
            const c = byId.get(reqPart.id);
            if (!c) throw new Error(`Build component #${reqPart.id} missing.`);
            const needed = reqPart.qtyPerBuild * item.quantity;
            if (c.stock < needed) {
              throw new Error(
                `Insufficient stock for ${c.name} (need ${needed}, have ${c.stock}).`
              );
            }
          }

          for (const reqPart of requirements) {
            const c = byId.get(reqPart.id)!;
            const needed = reqPart.qtyPerBuild * item.quantity;
            db.update(components)
              .set({ stock: c.stock - needed })
              .where(eq(components.id, c.id))
              .run();
            c.stock -= needed;
          }

          const toInput = (c: (typeof compRows)[number]) => ({
            id: c.id,
            name: c.name,
            type: c.type,
            price: c.price,
            weightGrams: c.weightGrams,
            compatibility: parseCompatibility(c.compatibilityJson),
          });

          const report = evaluateBuildTelemetry({
            frame: toInput(byId.get(compIds.frameId)!),
            motor: toInput(byId.get(compIds.motorId)!),
            propeller: toInput(byId.get(compIds.propellerId)!),
            stack: toInput(byId.get(compIds.stackId)!),
            camera: toInput(byId.get(compIds.cameraId)!),
            vtx: toInput(byId.get(compIds.vtxId)!),
            battery: toInput(byId.get(compIds.batteryId)!),
          });

          if (!buildRow) {
            buildRow = db
              .insert(customBuilds)
              .values({
                userId: user?.id ?? null,
                name: item.buildName || "Custom Telemetry Build",
                ...compIds,
                totalWeightGrams: report.totalWeightGrams,
                estimatedThrustGrams: report.estimatedThrustGrams,
                thrustToWeightRatio: report.thrustToWeightRatio,
                estimatedFlightMins: report.estimatedFlightMins,
                totalPrice: report.totalPrice,
              })
              .returning()
              .get();
          }

          const surcharge =
            item.assemblyOption === "Pre-Assembled & Bench-Tested"
              ? ASSEMBLY_SURCHARGE
              : 0;
          const unitPrice = Number((report.totalPrice + surcharge).toFixed(2));
          totalAmount += unitPrice * item.quantity;

          preparedItems.push({
            droneId: null,
            componentId: null,
            customBuildId: buildRow.id,
            itemType: "CUSTOM_BUILD",
            nameSnapshot: `${buildRow.name} (${item.assemblyOption})`,
            assemblyOption: item.assemblyOption,
            unitPrice,
            quantity: item.quantity,
          });
        }
      }

      const orderNumber = `AF-2026-${Math.floor(1000 + Math.random() * 8999)}`;
      const createdOrder = db
        .insert(orders)
        .values({
          userId: user?.id ?? null,
          orderNumber,
          status: "PAID",
          totalAmount: Number(totalAmount.toFixed(2)),
          shippingAddressJson: JSON.stringify(parsed.data.shippingAddress),
          paymentMethod: parsed.data.paymentMethod,
        })
        .returning()
        .get();

      for (const pItem of preparedItems) {
        db.insert(orderItems)
          .values({
            orderId: createdOrder.id,
            ...pItem,
          })
          .run();
      }

      return { order: createdOrder, items: preparedItems };
    })();

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Checkout failed.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
