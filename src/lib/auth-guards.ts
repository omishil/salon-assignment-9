import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth, connectMongo } from "@/lib/auth";
import { UNAUTHORIZED } from "@/lib/routes";

type AuthSession = Awaited<ReturnType<typeof auth.api.getSession>>;

export const getAuthSession = cache(async () => {
  await connectMongo();
  return auth.api.getSession({ headers: await headers() });
});

export function isBlockedSession(session: AuthSession): boolean {
  if (!session?.user) return false;

  return Boolean(
    (session.user as typeof session.user & { banned?: boolean | null }).banned,
  );
}

export async function requireActiveUser() {
  const session = await getAuthSession();

  if (!session) {
    redirect("/signin");
  }

  if (isBlockedSession(session)) {
    redirect("/blocked");
  }

  return session;
}

export async function requireRole(allowedRoles: string | string[]) {
  const session = await requireActiveUser();
  const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];
  const role = session.user.role ?? "customer";

  if (!roles.includes(role)) {
    redirect(UNAUTHORIZED);
  }

  return session;
}

export async function requireAdminUser() {
  return requireRole("admin");
}
