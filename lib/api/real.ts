import * as SecureStore from 'expo-secure-store';

import type { TierKey } from '@/lib/theme';

import { ApiError, type ApiErrorCode } from './errors';
import type {
  AppNotification,
  CodeOwner,
  Config,
  DailyReward,
  DepositRequest,
  Home,
  Inviter,
  LeaderPeriod,
  Leaderboard,
  OwnedPackage,
  PaymentReport,
  Profile,
  ProfileUpdate,
  Session,
  SetPinRequest,
  SignUpRequest,
  Team,
  Tx,
  Wallet,
  WithdrawNumberRequest,
  WithdrawRequest,
  WithdrawResult,
} from './types';

/**
 * The real RoomPay API (api/). Same functions and shapes as the pretend server in ./mock.
 * EXPO_PUBLIC_API_URL is where it runs (a phone can't reach "localhost" on your computer: use
 * the computer's network address, e.g. http://192.168.1.20:4000, or 10.0.2.2 on the Android emulator).
 *
 * Login: the access token (15 minutes) is the "session" the app saves. The refresh token
 * (30 days) is kept only in expo-secure-store; when the access token runs out it is renewed by
 * itself. Tokens are never logged (CLAUDE.md §6). Money travels as "$bigint:…" text and comes
 * back as bigint, never a float (CLAUDE.md §5).
 */
const BASE = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:4000').replace(/\/$/, '');
const REFRESH_KEY = 'roompay.refresh';
const DEVICE_KEY = 'roompay.device';

const BIG = /^\$bigint:-?\d+$/;
const replacer = (_k: string, v: unknown) => (typeof v === 'bigint' ? `$bigint:${v}` : v);
const reviver = (_k: string, v: unknown) => (typeof v === 'string' && BIG.test(v) ? BigInt(v.slice(8)) : v);

let accessToken: string | null = null;
let device: string | null = null;

/** A random id for this phone, for the API's same-device checks (CLAUDE.md §4.1). Not a secret. */
async function deviceId() {
  if (device) return device;
  try {
    device = await SecureStore.getItemAsync(DEVICE_KEY);
    if (!device) {
      device = Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
      await SecureStore.setItemAsync(DEVICE_KEY, device);
    }
  } catch {
    device ??= 'unknown';
  }
  return device;
}

const readRefresh = () => SecureStore.getItemAsync(REFRESH_KEY).catch(() => null);
const saveRefresh = (t: string | null) =>
  (t ? SecureStore.setItemAsync(REFRESH_KEY, t) : SecureStore.deleteItemAsync(REFRESH_KEY)).catch(() => undefined);

type Opts = { method?: string; body?: unknown; key?: string; auth?: boolean };

async function send(path: string, o: Opts) {
  const headers: Record<string, string> = { 'content-type': 'application/json', 'x-device-id': await deviceId() };
  if (o.key) headers['idempotency-key'] = o.key;
  if (o.auth !== false && accessToken) headers.authorization = `Bearer ${accessToken}`;
  try {
    return await fetch(`${BASE}${path}`, {
      method: o.method ?? (o.body === undefined ? 'GET' : 'POST'),
      headers,
      body: o.body === undefined ? undefined : JSON.stringify(o.body, replacer),
    });
  } catch {
    throw new ApiError('NETWORK', 'No connection. Check your internet and try again.', {});
  }
}

async function parse<T>(res: Response): Promise<T> {
  const text = await res.text();
  const data = text ? JSON.parse(text, reviver) : null;
  if (!res.ok) {
    const e = data?.error ?? {};
    throw new ApiError((e.code ?? 'SERVER_ERROR') as ApiErrorCode, e.message ?? 'Something went wrong', e.details ?? {});
  }
  return data as T;
}

type Tokens = { token: string; refreshToken: string };
let refreshing: Promise<boolean> | null = null;

/** Gets a new access token with the saved refresh token. One at a time. */
function renew(): Promise<boolean> {
  refreshing ??= (async () => {
    const refreshToken = await readRefresh();
    if (!refreshToken) return false;
    const res = await send('/auth/refresh', { body: { refreshToken }, auth: false });
    if (!res.ok) {
      // Only forget the login when the server said no, not when the phone was offline.
      if (res.status === 401) await saveRefresh(null);
      return false;
    }
    const t = await parse<Tokens>(res);
    accessToken = t.token;
    await saveRefresh(t.refreshToken);
    return true;
  })()
    .catch(() => false)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

async function call<T>(path: string, o: Opts = {}): Promise<T> {
  let res = await send(path, o);
  // The access token ran out: renew it once and try again (same Idempotency-Key, so never twice).
  if (res.status === 401 && o.auth !== false && (await renew())) res = await send(path, o);
  return parse<T>(res);
}

const q = encodeURIComponent;

// ---------- Member data ----------

export const getConfig = () => call<Config>('/config', { auth: false });
export const getProfile = () => call<Profile>('/me/profile');
export const getHome = () => call<Home>('/me/home');
export const getWallet = () => call<Wallet>('/me/wallet');
export const getTransaction = (id: string) => call<Tx>(`/me/transactions/${q(id)}`);
export const getPackages = () => call<OwnedPackage[]>('/me/packages');
export const getPackage = (id: string) => call<OwnedPackage>(`/me/packages/${q(id)}`);
export const getDaily = () => call<DailyReward>('/me/daily');
export const getTeam = () => call<Team>('/me/team');
export const getLeaderboard = (period: LeaderPeriod) => call<Leaderboard>(`/me/leaderboard?period=${period}`);
export const getNotifications = () => call<AppNotification[]>('/me/notifications');
export const markNotificationRead = async (id: string) => void (await call(`/me/notifications/${q(id)}/read`, { body: {} }));
export const markAllNotificationsRead = async () => void (await call('/me/notifications/read-all', { body: {} }));

export const buyPackage = (tier: TierKey, key: string, code: string, linkCode?: string) =>
  call<OwnedPackage>('/me/packages', { body: { tier, code, linkCode }, key });
export const submitDeposit = (req: DepositRequest, key: string) => call<{ id: string }>('/me/deposits', { body: req, key });
export const requestWithdrawal = (req: WithdrawRequest, key: string) => call<WithdrawResult>('/me/withdrawals', { body: req, key });
/** `day` (0 = Monday): an earlier day of this week, when the admin lets missed days be claimed (§4.6). */
export const claimDaily = (key: string, day?: number) => call<{ amount: bigint }>('/me/daily/claim', { body: day === undefined ? {} : { day }, key });
export const updateProfile = (u: ProfileUpdate) => call<Profile>('/me/profile', { method: 'PATCH', body: u });
export const setWithdrawNumber = (req: WithdrawNumberRequest) => call<Profile>('/me/withdraw-number', { method: 'PUT', body: req });
export const setPin = (req: SetPinRequest) => call<Profile>('/me/pin', { method: 'PUT', body: req });
export const reportProblem = (req: PaymentReport) => call<{ id: string }>('/me/reports', { body: req });
/** Development only (the API refuses it in production). */
export const devAdminAction = async (id: string, action: 'approve' | 'reject' | 'pay') =>
  void (await call('/me/dev/admin-action', { body: { id, action } }));

// ---------- Accounts ----------

export function setActiveSession(token: string | null) {
  accessToken = token;
}

/** On app start: is the saved login still good? Renews it from the refresh token if needed. */
export async function checkSession(token: string) {
  accessToken = token;
  try {
    await call('/auth/session');
    return true;
  } catch {
    return false;
  }
}

/** The session the app saves is the newest access token (it may have been renewed). */
async function tokens(res: Promise<Tokens>): Promise<Session> {
  const t = await res;
  accessToken = t.token;
  await saveRefresh(t.refreshToken);
  return { token: t.token };
}

export const getInviter = (code: string) => call<Inviter>(`/invites/${q(code)}`, { auth: false });
export const signUp = (req: SignUpRequest) => tokens(call('/auth/sign-up', { body: req, auth: false }));
export const logIn = (email: string, password: string) => tokens(call('/auth/log-in', { body: { email, password }, auth: false }));
export async function logOut(_token: string) {
  const refreshToken = await readRefresh();
  accessToken = null;
  await saveRefresh(null);
  if (refreshToken) await call('/auth/log-out', { body: { refreshToken }, auth: false });
}
export async function logOutAll() {
  await call('/auth/log-out-all', { body: {} });
  accessToken = null;
  await saveRefresh(null);
}
export const requestPasswordReset = async (email: string) => void (await call('/auth/password-reset', { body: { email }, auth: false }));
export const resetPassword = async (email: string, code: string, password: string) =>
  void (await call('/auth/password-reset/confirm', { body: { email, code, password }, auth: false }));
export const sendEmailCode = async () => void (await call('/auth/email-code', { body: {} }));
export const confirmEmail = async (code: string) => void (await call('/auth/confirm-email', { body: { code } }));
export const getMyInviteCode = async () => (await call<{ code: string }>('/me/invite-code')).code;
export const getCodeOwner = (code: string, tier: TierKey) => call<CodeOwner>(`/code-owner?code=${q(code)}&tier=${tier}`);
export const resetPin = async (password: string, newPin: string) => void (await call('/auth/reset-pin', { body: { password, newPin } }));
/** Development only: the code the API "emailed" in console mode (null in production). */
export async function devGetCode(purpose: 'confirm' | 'reset', email?: string): Promise<string | null> {
  try {
    return (await call<{ code: string | null }>(`/dev/code?purpose=${purpose}${email ? `&email=${q(email)}` : ''}`)).code;
  } catch {
    return null;
  }
}
