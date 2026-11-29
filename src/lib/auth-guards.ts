import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { CUSTOMER_DASHBOARD } from "@/lib/routes";

type AuthSession = Awaited<ReturnType<typeof auth.api.getSession>>;

export const getAuthSession = cache(async () =>
  auth.api.getSession({ headers: await headers() }),
);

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

export async function requireAdminUser() {
  const session = await requireActiveUser();

  if (session.user.role !== "admin") {
    redirect(CUSTOMER_DASHBOARD);
  }

  return session;
}
