import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, orders, orderItems } from "@/db";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const orderNumber = searchParams.get("orderNumber")?.trim().toUpperCase();

  if (!orderNumber) {
    return NextResponse.json(
      { error: "Order number is required (e.g. AF-2026-1042)." },
      { status: 400 }
    );
  }

  const ord = db
    .select({
      id: orders.id,
      orderNumber: orders.orderNumber,
      status: orders.status,
      totalAmount: orders.totalAmount,
      createdAt: orders.createdAt,
    })
    .from(orders)
    .where(eq(orders.orderNumber, orderNumber))
    .get();

  if (!ord) {
    return NextResponse.json(
      { error: `No order found matching ${orderNumber}.` },
      { status: 404 }
    );
  }

  const items = db
    .select({
      nameSnapshot: orderItems.nameSnapshot,
      quantity: orderItems.quantity,
      itemType: orderItems.itemType,
    })
    .from(orderItems)
    .where(eq(orderItems.orderId, ord.id))
    .all();

  return NextResponse.json({ order: { ...ord, items } });
}
