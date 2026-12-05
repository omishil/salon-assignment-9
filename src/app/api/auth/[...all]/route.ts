import { connectMongo, getAuth } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";

export async function POST(req: Request) {
  await connectMongo();
  const { POST } = toNextJsHandler(getAuth());
  return POST(req);
}

export async function GET(req: Request) {
  await connectMongo();
  const { GET } = toNextJsHandler(getAuth());
  return GET(req);
}
