import { Share } from 'react-native';

/**
 * Personal invite codes (CLAUDE.md §4.5.1): 6 characters, letters and numbers, without the
 * look-alikes 0/O, 1/I/L, so people don't mistype them. Upper or lower case both work.
 */
export const INVITE_CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const INVITE_CODE_LENGTH = 6;
export const INVITE_CODE_PATTERN = /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/;

/** What the member typed → upper case, only allowed characters, at most 6. */
export function cleanInviteCode(typed: string): string {
  return typed
    .toUpperCase()
    .split('')
    .filter((c) => INVITE_CODE_CHARS.includes(c))
    .join('')
    .slice(0, INVITE_CODE_LENGTH);
}

/** The invite link that carries the code, on the member website the API names (config.siteUrl). */
export function inviteLink(code: string, siteUrl = 'https://roonpay.example'): string {
  return `${siteUrl.replace(/\/$/, '')}/invite/${code}`;
}

/** Opens the phone's share sheet (WhatsApp, SMS, …) with the code and the link. */
export function shareInvite(code: string, siteUrl?: string) {
  const message = `Join me on RoomPay! Sign up with my invite code ${code} or open this link: ${inviteLink(code, siteUrl)}`;
  return Share.share({ message }).catch(() => undefined);
}
