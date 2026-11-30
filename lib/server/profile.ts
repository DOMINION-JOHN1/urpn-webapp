import type { StoredUser } from './types';

export type ProfileRequirementsUser = Pick<
  StoredUser,
  'name' | 'birthday' | 'address' | 'avatarPath' | 'avatarMimeType'
>;

export function getMissingProfileFields(user: ProfileRequirementsUser): string[] {
  const missing: string[] = [];
  if (!user.name.trim()) missing.push('Full name');
  if (!user.birthday) missing.push('Birthday');
  if (!user.address?.trim()) missing.push('Address');
  if (!user.avatarPath || !user.avatarMimeType) missing.push('Profile photo');
  return missing;
}

export function hasCompleteProfile(user: ProfileRequirementsUser): boolean {
  return getMissingProfileFields(user).length === 0;
}
