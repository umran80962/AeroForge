import { redirect } from "next/navigation";
import { desc, inArray, sql } from "drizzle-orm";
import {
  db,
  drones,
  components,
  orders,
  orderItems,
  users,
  contactMessages,
  customBuilds,
} from "@/db";
import { getSessionUser } from "@/lib/auth";
import { AdminPanelClient } from "@/components/admin/AdminPanelClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Admin Operations Console",
};

export default async function AdminPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/admin");
  if (user.role !== "ADMIN") redirect("/account");

  const allDrones = db.select().from(drones).orderBy(desc(drones.id)).all();
  const allComponents = db
    .select()
    .from(components)
    .orderBy(desc(components.id))
    .all();

  const allOrders = db.select().from(orders).orderBy(desc(orders.id)).all();
  const itemsAll =
    allOrders.length > 0
      ? db
          .select()
          .from(orderItems)
          .where(
            inArray(
              orderItems.orderId,
              allOrders.map((o) => o.id)
            )
          )
          .all()
      : [];

  const ordersWithItems = allOrders.map((o) => ({
    ...o,
    items: itemsAll.filter((it) => it.orderId === o.id),
  }));

  const allUsers = db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      createdAt: users.createdAt,
      orderCount: sql<number>`(SELECT COUNT(*) FROM ${orders} WHERE ${orders.userId} = ${users.id})`,
    })
    .from(users)
    .orderBy(desc(users.id))
    .all();

  const allMessages = db
    .select()
    .from(contactMessages)
    .orderBy(desc(contactMessages.id))
    .all();

  const recentBuilds = db
    .select({
      id: customBuilds.id,
      name: customBuilds.name,
      totalWeightGrams: customBuilds.totalWeightGrams,
      thrustToWeightRatio: customBuilds.thrustToWeightRatio,
      totalPrice: customBuilds.totalPrice,
      createdAt: customBuilds.createdAt,
    })
    .from(customBuilds)
    .orderBy(desc(customBuilds.id))
    .limit(10)
    .all();

  return (
    <AdminPanelClient
      initialDrones={allDrones}
      initialComponents={allComponents}
      initialOrders={ordersWithItems}
      initialUsers={allUsers}
      initialMessages={allMessages}
      recentBuilds={recentBuilds}
    />
  );
}
