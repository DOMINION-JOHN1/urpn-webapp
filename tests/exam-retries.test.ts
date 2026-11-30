import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { hasCompleteProfile, getMissingProfileFields } from '@/lib/server/profile';

// Point DB to an isolated temp directory and disable Supabase before importing learning/db
const tempDir = mkdtempSync(path.join(os.tmpdir(), 'urpn-test-'));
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

describe('Final exam retries, tab-left cancellation, and profile gating', () => {
  const userId = 'usr_test_worker';
  const courseSlug = 'ministers'; // Leadership track with 12 final questions (no module exams)

  beforeAll(async () => {
    const { mutateDb } = await import('@/lib/server/db');
    const { getAllLessons, getCourse } = await import('@/lib/courses');
    const course = getCourse(courseSlug)!;
    const lessons = getAllLessons(course);
    const now = new Date().toISOString();

    await mutateDb((db) => {
      db.users.push({
        id: userId,
        name: 'Test Minister',
        email: 'test.minister@example.com',
        phone: '+2348000000001',
        passwordHash: 'hash',
        role: 'worker',
        createdAt: now,
      });
      db.enrollments.push({
        id: 'enr_test',
        userId,
        courseId: course.slug,
        enrolledAt: now,
        conditionsAcceptedAt: now,
      });
      for (const lesson of lessons) {
        db.progress.push({
          userId,
          courseId: course.slug,
          lessonId: lesson.id,
          completedAt: now,
          positionSeconds: 0,
          updatedAt: now,
        });
      }
    });
  });

  afterAll(() => {
    process.env.URPN_DATA_DIR = prevEnv.URPN_DATA_DIR;
    process.env.NEXT_PUBLIC_SUPABASE_URL = prevEnv.NEXT_PUBLIC_SUPABASE_URL;
    process.env.SUPABASE_SECRET_KEY = prevEnv.SUPABASE_SECRET_KEY;
    process.env.SUPABASE_SERVICE_ROLE_KEY = prevEnv.SUPABASE_SERVICE_ROLE_KEY;
    rmSync(tempDir, { recursive: true, force: true });
  });

  it('cancels the attempt on tab_left without grading or issuing a certificate, and allows retries until 3 attempts trigger a 24h lock', async () => {
    const { startExamAttempt, submitExamAttempt, getCourseOverview } = await import(
      '@/lib/server/learning'
    );
    const { getCourse } = await import('@/lib/courses');
    const course = getCourse(courseSlug)!;

    // Attempt 1: cancelled via tab_left
    const start1 = await startExamAttempt(userId, courseSlug);
    expect(start1.ok).toBe(true);
    if (!start1.ok) return;

    const cancel1 = await submitExamAttempt({
      userId,
      attemptId: start1.attempt.id,
      answers: {},
      reason: 'tab_left',
    });
    expect(cancel1.ok).toBe(true);
    expect(cancel1.attempt?.status).toBe('cancelled');
    expect(cancel1.attempt?.score).toBeNull();
    expect(cancel1.attempt?.passed).toBe(false);
    expect(cancel1.attempt?.reason).toBe('tab_left');
    expect(cancel1.certificate).toBeNull();

    // After 1st attempt, final exam must still be unlocked for retry
    const overviewAfter1 = await getCourseOverview(userId, course);
    expect(overviewAfter1.examUnlocked).toBe(true);
    expect(overviewAfter1.finalExamAttemptCount).toBe(1);
    expect(overviewAfter1.finalExamLockedUntil).toBeNull();

    // Attempt 2: failed submission
    const start2 = await startExamAttempt(userId, courseSlug);
    expect(start2.ok).toBe(true);
    if (!start2.ok) return;

    const submit2 = await submitExamAttempt({
      userId,
      attemptId: start2.attempt.id,
      answers: {},
      reason: 'submitted',
    });
    expect(submit2.ok).toBe(true);
    expect(submit2.attempt?.status).toBe('submitted');
    expect(submit2.attempt?.passed).toBe(false);
    expect(submit2.attempt?.lockoutUntil).toBeUndefined();

    // Attempt 3: cancelled via tab_left -> triggers 24h lockout
    const start3 = await startExamAttempt(userId, courseSlug);
    expect(start3.ok).toBe(true);
    if (!start3.ok) return;

    const cancel3 = await submitExamAttempt({
      userId,
      attemptId: start3.attempt.id,
      answers: {},
      reason: 'tab_left',
    });
    expect(cancel3.ok).toBe(true);
    expect(cancel3.attempt?.status).toBe('cancelled');
    expect(cancel3.attempt?.lockoutUntil).toBeTruthy();

    // Attempt 4 immediately after must be blocked with 'locked'
    const start4 = await startExamAttempt(userId, courseSlug);
    expect(start4.ok).toBe(false);
    if (!start4.ok) {
      expect(start4.error).toBe('locked');
      expect(start4.lockedUntil).toBeTruthy();
    }

    const overviewAfter3 = await getCourseOverview(userId, course);
    expect(overviewAfter3.examUnlocked).toBe(false);
    expect(overviewAfter3.finalExamAttemptCount).toBe(3);
    expect(overviewAfter3.finalExamLockedUntil).toBeTruthy();
  });

  it('requires name, birthday, address, and avatarPath + avatarMimeType for certificate download readiness', () => {
    expect(
      hasCompleteProfile({
        name: '',
        birthday: '1990-01-01',
        address: 'Abuja',
        avatarPath: '/uploads/a.jpg',
        avatarMimeType: 'image/jpeg',
      })
    ).toBe(false);

    expect(
      getMissingProfileFields({
        name: '',
        birthday: '',
        address: 'Abuja',
        avatarPath: '',
        avatarMimeType: undefined,
      })
    ).toEqual(['Full name', 'Birthday', 'Profile photo']);

    expect(
      hasCompleteProfile({
        name: 'Gift Matthew',
        birthday: '1995-07-08',
        address: 'Lagos',
        avatarPath: '/uploads/gift.jpg',
        avatarMimeType: 'image/jpeg',
      })
    ).toBe(true);
  });
});
