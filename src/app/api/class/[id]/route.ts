import { Problem } from "@/lib/actions";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Away, Moved, placeIn, runOp } from "@/lib/live";
import { readOp } from "@/lib/live-rules";
import { RealtimeError } from "@/lib/realtime";

export const dynamic = "force-dynamic";

const say = (body: object, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/**
 * Everything a live class page asks for goes through here: checking in every few seconds, starting and ending,
 * chat, raised hands, and every request to the video service. Who may do what is decided here, never by the page.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  // Browsers always send this with a POST from another site.
  const origin = req.headers.get("origin");
  if (origin && (!URL.canParse(origin) || new URL(origin).host !== req.headers.get("host"))) return say({ error: "Not allowed." }, 403);
  const me = await currentUser();
  if (!me) return say({ error: "Your sign-in has run out. Sign in again." }, 401);
  const o = readOp(await req.json().catch(() => null));
  if (!o) return say({ error: "That request wasn't understood." }, 400);
  const session = await db.clubSession.findUnique({ where: { id: (await params).id } });
  const place = session && placeIn(me, session);
  // The same answer for "no such class" and "not yours", so an address tells nothing.
  if (!session || !place) return say({ error: "This class isn't from your school." }, 404);
  try {
    return say(await runOp(me, session, place === "host", o));
  } catch (err) {
    if (err instanceof RealtimeError) return say({ error: err.message, gone: err.gone }, 502);
    if (err instanceof Moved) return say({ error: err.message, moved: true }, 409);
    if (err instanceof Away) return say({ error: err.message, away: true }, 409);
    if (err instanceof Problem) return say({ error: err.message }, 409);
    console.error("[class]", o.op, err);
    return say({ error: "Something went wrong. Try again." }, 500);
  }
}
