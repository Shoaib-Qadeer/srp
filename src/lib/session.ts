import "server-only";
import { getServerSession } from "next-auth";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { authOptions } from "./auth";
import { AppError, ensureUser } from "./service";
import type { User } from "./types";

export const currentUser = cache(async (): Promise<User | null> => {
  // Without this, a build made before the secret is set freezes pages as "signed out".
  await connection();
  if (!process.env.NEXTAUTH_SECRET) return null;
  const session = await getServerSession(authOptions);
  return session?.user?.email ? ensureUser(session.user.email, session.user.name) : null;
});

/** For pages: signed in, 18+ confirmed, and in a patrol when the page needs one. */
export async function pageUser(needsPatrol = false): Promise<User> {
  const u = await currentUser();
  if (!u) redirect("/");
  if (!u.adult || (needsPatrol && u.membership !== "approved")) redirect("/welcome");
  return u;
}

export const pageAdult = () => pageUser(false);

/** Turns "private or missing" into the not-found page, without saying which. */
export async function orNotFound<T>(work: Promise<T>): Promise<T> {
  try {
    return await work;
  } catch (error) {
    if (error instanceof AppError) notFound();
    throw error;
  }
}
