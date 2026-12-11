import { redirect } from 'next/navigation';
import { ownerBase, requireOwner } from '@/lib/session';
export default async function Home() { await requireOwner(); redirect(`${ownerBase()}/queue`); }
