import { redirect } from "next/navigation";
import { desc, eq, inArray } from "drizzle-orm";
import { db, orders, orderItems, customBuilds } from "@/db";
import { getSessionUser } from "@/lib/auth";
import { AccountDashboardClient } from "@/components/account/AccountDashboardClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Pilot Account & Orders",
};

export default async function AccountPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/account");

  const userOrders = db
    .select()
    .from(orders)
    .where(eq(orders.userId, user.id))
    .orderBy(desc(orders.id))
    .all();

  const itemsAll =
    userOrders.length > 0
      ? db
          .select()
          .from(orderItems)
          .where(
            inArray(
              orderItems.orderId,
              userOrders.map((o) => o.id)
            )
          )
          .all()
      : [];

  const ordersWithItems = userOrders.map((o) => ({
    ...o,
    items: itemsAll.filter((it) => it.orderId === o.id),
  }));

  const savedBuilds = db
    .select()
    .from(customBuilds)
    .where(eq(customBuilds.userId, user.id))
    .orderBy(desc(customBuilds.id))
    .all();

  return (
    <AccountDashboardClient
      user={user}
      initialOrders={ordersWithItems}
      initialBuilds={savedBuilds}
    />
  );
}
