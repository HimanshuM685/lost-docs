import { isPublished, loadPublic } from '@/lib/engagement-data';

type Ctx = { params: Promise<{ id: string }> };

/** Public comment tree and counts. Same for everyone, so the CDN may keep it for a short while. */
export async function GET(_req: Request, { params }: Ctx) {
  const id = Number((await params).id);
  const none = { status: 404, headers: { 'Cache-Control': 'no-store' } };
  if (!Number.isInteger(id) || id < 1) return Response.json({ error: 'not found' }, none);
  const [ok, data] = await Promise.all([isPublished(id), loadPublic(id)]);
  if (!ok) return Response.json({ error: 'not found' }, none);
  return Response.json(data, { headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=300' } });
}
