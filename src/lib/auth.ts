import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db, users } from "@/db";
import {
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifySessionToken,
} from "./session-crypto";
import type { ShippingAddress, UserRole } from "@/types/domain";

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  shippingAddress: ShippingAddress | null;
}

export async function getSessionUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const payload = await verifySessionToken(token);
  if (!payload) return null;

  const user = db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      shippingAddressJson: users.shippingAddressJson,
    })
    .from(users)
    .where(eq(users.id, payload.userId))
    .get();

  if (!user) return null;

  let shippingAddress: ShippingAddress | null = null;
  if (user.shippingAddressJson) {
    try {
      shippingAddress = JSON.parse(user.shippingAddressJson) as ShippingAddress;
    } catch {
      shippingAddress = null;
    }
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    shippingAddress,
  };
}

export async function setSessionCookie(userId: number, role: UserRole) {
  const token = await signSessionToken(userId, role);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function requireAuth(): Promise<AuthUser> {
  const user = await getSessionUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  return user;
}

export async function requireAdmin(): Promise<AuthUser> {
  const user = await requireAuth();
  if (user.role !== "ADMIN") {
    throw new Error("FORBIDDEN");
  }
  return user;
}
