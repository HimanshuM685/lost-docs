import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/auth';
export default async function Admin() { await requireAdmin(); redirect('/admin/articles'); }
