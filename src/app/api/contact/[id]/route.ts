import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, contactMessages } from "@/db";
import { requireAdmin } from "@/lib/auth";

const replySchema = z.object({
  status: z.enum(["NEW", "IN_PROGRESS", "RESOLVED"]),
  adminReply: z.string().max(4000).optional().nullable(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const numId = Number(id);
    if (!Number.isInteger(numId)) {
      return NextResponse.json({ error: "Invalid message ID" }, { status: 400 });
    }

    const body = await req.json();
    const parsed = replySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid reply payload" }, { status: 400 });
    }

    const updated = db
      .update(contactMessages)
      .set({
        status: parsed.data.status,
        adminReply: parsed.data.adminReply ?? null,
      })
      .where(eq(contactMessages.id, numId))
      .returning()
      .get();

    if (!updated) {
      return NextResponse.json({ error: "Message not found" }, { status: 404 });
    }
    return NextResponse.json({ message: updated });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to update message" }, { status: 500 });
  }
}
