import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/server/auth';
import { ADMIN_USER_ID, mutateDb, readDb } from '@/lib/server/db';
import { hashPassword, verifyPassword } from '@/lib/server/password';

export const dynamic = 'force-dynamic';

export async function PATCH(request: Request) {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return NextResponse.json({ error: 'Please sign in to change your password.' }, { status: 401 });
  }
  if (sessionUser.id === ADMIN_USER_ID) {
    return NextResponse.json(
      { error: 'The built-in admin password is managed in configuration.' },
      { status: 400 }
    );
  }

  let body: { currentPassword?: string; newPassword?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
  const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

  if (!currentPassword) {
    return NextResponse.json({ error: 'Enter your current password.' }, { status: 400 });
  }
  if (newPassword.length < 8 || newPassword.length > 200) {
    return NextResponse.json(
      { error: 'New password must be at least 8 characters.' },
      { status: 400 }
    );
  }

  try {
    const db = await readDb();
    const existing = db.users.find((entry) => entry.id === sessionUser.id);
    if (!existing) {
      return NextResponse.json({ error: 'Account not found.' }, { status: 404 });
    }
    const valid = await verifyPassword(currentPassword, existing.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: 'Current password is incorrect.' }, { status: 401 });
    }

    const nextHash = await hashPassword(newPassword);
    const updated = await mutateDb((draft) => {
      const user = draft.users.find((entry) => entry.id === sessionUser.id);
      if (!user) return false;
      user.passwordHash = nextHash;
      return true;
    });

    if (!updated) {
      return NextResponse.json({ error: 'Account not found.' }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('[profile/password] Update failed.', error);
    return NextResponse.json(
      { error: 'We could not update your password. Please try again.' },
      { status: 503 }
    );
  }
}
