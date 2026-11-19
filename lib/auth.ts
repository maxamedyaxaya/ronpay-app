import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';

import { authApi, type Session } from '@/lib/api';
import { queryClient } from '@/lib/api/hooks';

/**
 * Who is logged in. The session token lives only in expo-secure-store (CLAUDE.md §2.1),
 * never in plain storage, and is never logged.
 */

const KEY = 'ronpay.session';

type Status = 'loading' | 'signedOut' | 'signedIn';

type AuthState = {
  status: Status;
  token: string | null;
  /** Invite code from the link the member opened before signing up (CLAUDE.md §4.1). */
  pendingInvite: string | null;
  /** Reads the saved session when the app starts. */
  init: () => Promise<void>;
  signIn: (session: Session) => Promise<void>;
  /** Forgets the session on this phone (and tells the server, when it can). */
  signOut: () => Promise<void>;
  setPendingInvite: (code: string | null) => void;
};

async function readSaved(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(KEY);
  } catch {
    return null;
  }
}

export const useAuth = create<AuthState>((set, get) => ({
  status: 'loading',
  token: null,
  pendingInvite: null,

  async init() {
    const token = await readSaved();
    if (token && (await authApi.checkSession(token))) {
      authApi.setSession(token);
      set({ status: 'signedIn', token });
      return;
    }
    if (token) await SecureStore.deleteItemAsync(KEY).catch(() => undefined);
    authApi.setSession(null);
    set({ status: 'signedOut', token: null });
  },

  async signIn(session) {
    await SecureStore.setItemAsync(KEY, session.token);
    authApi.setSession(session.token);
    // Never show the previous member's cached data.
    queryClient.clear();
    set({ status: 'signedIn', token: session.token, pendingInvite: null });
  },

  async signOut() {
    const { token } = get();
    if (token) await authApi.logOut(token).catch(() => undefined);
    await SecureStore.deleteItemAsync(KEY).catch(() => undefined);
    authApi.setSession(null);
    queryClient.clear();
    set({ status: 'signedOut', token: null });
  },

  setPendingInvite(code) {
    set({ pendingInvite: code });
  },
}));
