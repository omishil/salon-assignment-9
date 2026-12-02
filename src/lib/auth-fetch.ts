import { redirect } from "next/navigation";

import { getAuthSession } from "@/lib/auth-guards";
import { UNAUTHORIZED } from "@/lib/routes";

export async function gettoken() {
  const session = await getAuthSession();

  if (!session) {
    redirect(UNAUTHORIZED);
  }

  return session;
}

export async function authfetch(api: string, init: RequestInit = {}) {
  const session = await gettoken();
  const token = session.session.token;
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${token}`);

  const res = await fetch(api, {
    ...init,
    headers,
  });

  return res;
}
