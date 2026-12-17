import { NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { z } from "zod";
import { db, contactMessages } from "@/db";
import { getSessionUser, requireAdmin } from "@/lib/auth";

const contactSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  subject: z.string().min(3).max(160),
  message: z.string().min(10).max(4000),
});

export async function GET() {
  try {
    await requireAdmin();
    const rows = db
      .select()
      .from(contactMessages)
      .orderBy(desc(contactMessages.id))
      .all();
    return NextResponse.json({ messages: rows });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (err instanceof Error && err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to fetch messages" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    const body = await req.json();
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please fill out name, valid email, subject, and detailed message." },
        { status: 400 }
      );
    }

    const created = db
      .insert(contactMessages)
      .values({
        userId: user?.id ?? null,
        name: parsed.data.name.trim(),
        email: parsed.data.email.trim(),
        subject: parsed.data.subject.trim(),
        message: parsed.data.message.trim(),
        status: "NEW",
      })
      .returning()
      .get();

    return NextResponse.json({ message: created }, { status: 201 });
  } catch (err) {
    console.error("Contact POST error:", err);
    return NextResponse.json({ error: "Failed to submit inquiry." }, { status: 500 });
  }
}
