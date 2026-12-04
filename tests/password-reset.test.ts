import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { PublicUser } from '@/lib/server/types';

const tempDir = mkdtempSync(path.join(os.tmpdir(), 'urpn-pw-test-'));
const prevEnv = {
  URPN_DATA_DIR: process.env.URPN_DATA_DIR,
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
};

process.env.URPN_DATA_DIR = tempDir;
process.env.NEXT_PUBLIC_SUPABASE_URL = '';
process.env.SUPABASE_SECRET_KEY = '';
process.env.SUPABASE_SERVICE_ROLE_KEY = '';

let currentActor: PublicUser | null = null;

vi.mock('@/lib/server/auth', () => ({
  getSessionUser: async () => currentActor,
}));

describe('Admin password reset and user password change APIs', () => {
  const adminActor: PublicUser = {
    id: 'usr_admin',
    name: 'URPN Admin',
    email: 'uniquerevivalprayernetwork@urpn.org',
    phone: '',
    role: 'admin',
    createdAt: new Date().toISOString(),
  };

  const workerUser: PublicUser = {
    id: 'usr_gift_test',
    name: 'Matthew Gift',
    email: 'matthewgift0807@gmail.com',
    phone: '',
    role: 'workforce',
    createdAt: new Date().toISOString(),
  };

  beforeAll(async () => {
    const { mutateDb } = await import('@/lib/server/db');
    const { hashPassword } = await import('@/lib/server/password');
    const initialHash = await hashPassword('InitialPass123');

    await mutateDb((db) => {
      db.users.push({
        ...workerUser,
        passwordHash: initialHash,
      });
    });
  });

  afterAll(() => {
    process.env.URPN_DATA_DIR = prevEnv.URPN_DATA_DIR;
    process.env.NEXT_PUBLIC_SUPABASE_URL = prevEnv.NEXT_PUBLIC_SUPABASE_URL;
    process.env.SUPABASE_SECRET_KEY = prevEnv.SUPABASE_SECRET_KEY;
    process.env.SUPABASE_SERVICE_ROLE_KEY = prevEnv.SUPABASE_SERVICE_ROLE_KEY;
    rmSync(tempDir, { recursive: true, force: true });
  });

  it('rejects non-admin callers on admin reset-password', async () => {
    currentActor = workerUser;
    const { POST } = await import('@/app/api/portal/admin/reset-password/route');
    const response = await POST(
      new Request('http://localhost/api/portal/admin/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: workerUser.id, newPassword: 'Gift' }),
      })
    );
    expect(response.status).toBe(403);
  });

  it('allows admin to reset a user password to Gift and user to change it later', async () => {
    currentActor = adminActor;
    const { POST } = await import('@/app/api/portal/admin/reset-password/route');
    const { PATCH } = await import('@/app/api/portal/profile/password/route');
    const { readDb } = await import('@/lib/server/db');
    const { verifyPassword } = await import('@/lib/server/password');

    // Admin resets password to "Gift"
    const resetRes = await POST(
      new Request('http://localhost/api/portal/admin/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: workerUser.id, newPassword: 'Gift' }),
      })
    );
    expect(resetRes.status).toBe(200);

    const dbAfterReset = await readDb();
    const updatedAfterReset = dbAfterReset.users.find((u) => u.id === workerUser.id)!;
    expect(await verifyPassword('Gift', updatedAfterReset.passwordHash)).toBe(true);

    // User tries changing password with wrong current password
    currentActor = workerUser;
    const badCurrentRes = await PATCH(
      new Request('http://localhost/api/portal/profile/password', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: 'Wrong', newPassword: 'NewSecurePassword9' }),
      })
    );
    expect(badCurrentRes.status).toBe(401);

    // User changes password using currentPassword "Gift"
    const changeRes = await PATCH(
      new Request('http://localhost/api/portal/profile/password', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: 'Gift', newPassword: 'NewSecurePassword9' }),
      })
    );
    expect(changeRes.status).toBe(200);

    const dbAfterChange = await readDb();
    const updatedAfterChange = dbAfterChange.users.find((u) => u.id === workerUser.id)!;
    expect(await verifyPassword('NewSecurePassword9', updatedAfterChange.passwordHash)).toBe(true);
    expect(await verifyPassword('Gift', updatedAfterChange.passwordHash)).toBe(false);
  });
});
