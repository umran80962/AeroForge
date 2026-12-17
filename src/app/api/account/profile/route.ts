import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, users } from "@/db";
import { requireAuth } from "@/lib/auth";

const profileSchema = z.object({
  name: z.string().min(2).max(80),
  shippingAddress: z.object({
    fullName: z.string().min(2),
    street: z.string().min(3),
    city: z.string().min(2),
    state: z.string().min(1),
    postalCode: z.string().min(2),
    country: z.string().min(2),
    phone: z.string().min(4),
  }),
});

export async function PATCH(req: Request) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const parsed = profileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid profile or shipping address fields." },
        { status: 400 }
      );
    }

    db.update(users)
      .set({
        name: parsed.data.name.trim(),
        shippingAddressJson: JSON.stringify(parsed.data.shippingAddress),
      })
      .where(eq(users.id, user.id))
      .run();

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to update profile." }, { status: 500 });
  }
}
