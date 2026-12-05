import { handlePixelEvent } from "@/lib/pixel/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  return handlePixelEvent(request);
}

export async function GET(request: Request): Promise<Response> {
  return handlePixelEvent(request);
}
