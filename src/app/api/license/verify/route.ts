import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyTicketId } from "@/lib/license-verify";
import { rateLimit } from "@/lib/rate-limit";

const schema = z.object({
  ticketId: z.string().min(10),
  licenseKey: z.string().min(10).optional(),
});

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "api";
  const { ok } = rateLimit(`ticket_verify:${ip}`, 30, 60_000);
  if (!ok) {
    return NextResponse.json({ error: "Demasiadas consultas" }, { status: 429 });
  }

  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
    }

    const id = parsed.data.ticketId ?? parsed.data.licenseKey ?? "";
    const result = await verifyTicketId(id);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Error al verificar" }, { status: 500 });
  }
}
