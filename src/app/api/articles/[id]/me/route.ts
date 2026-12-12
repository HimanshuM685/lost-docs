import { loadMine } from '@/lib/engagement-data';
import { getUser } from '@/lib/session';

export const dynamic = 'force-dynamic';

/** The signed-in reader's own state for one article. Signed out is a normal 200, not an error. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const headers = { 'Cache-Control': 'private, no-store' };
  if (!Number.isInteger(id) || id < 1) return Response.json({ error: 'not found' }, { status: 404, headers });
  const u = await getUser();
  return Response.json(await loadMine(id, u?.id), { headers });
}
