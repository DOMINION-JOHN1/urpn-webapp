import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/server/auth';
import { ADMIN_USER_ID, mutateDb } from '@/lib/server/db';
import { hashPassword } from '@/lib/server/password';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const actor = await getSessionUser();
  if (!actor) {
    return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });
  }
  if (actor.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  }

  let body: { userId?: string; newPassword?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const userId = typeof body.userId === 'string' ? body.userId.trim() : '';
  const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

  if (!userId) {
    return NextResponse.json({ error: 'User ID is required.' }, { status: 400 });
  }
  if (userId === ADMIN_USER_ID) {
    return NextResponse.json(
      { error: 'The built-in admin password cannot be changed here.' },
      { status: 400 }
    );
  }
  if (newPassword.length < 4 || newPassword.length > 200) {
    return NextResponse.json(
      { error: 'New password must be between 4 and 200 characters.' },
      { status: 400 }
    );
  }

  const passwordHash = await hashPassword(newPassword);

  const result = await mutateDb((db) => {
    const target = db.users.find((candidate) => candidate.id === userId);
    if (!target) {
      return { ok: false as const };
    }
    target.passwordHash = passwordHash;
    return { ok: true as const, email: target.email };
  });

  if (!result.ok) {
    return NextResponse.json({ error: 'User not found.' }, { status: 404 });
  }

  return NextResponse.json({ ok: true, email: result.email });
}
