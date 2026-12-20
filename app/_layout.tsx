import '../global.css';

import { useEffect, useRef, useState } from 'react';
import { Stack, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { QueryClientProvider, useQuery } from '@tanstack/react-query';
import { JetBrainsMono_400Regular, JetBrainsMono_700Bold } from '@expo-google-fonts/jetbrains-mono';

import { api } from '@/lib/api';
import { queryClient } from '@/lib/api/hooks';
import { useAuth } from '@/lib/auth';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <Screens />
    </QueryClientProvider>
  );
}

function Screens() {
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
    JetBrainsMono_400Regular,
    JetBrainsMono_700Bold,
  });

  const status = useAuth((a) => a.status);
  const signedIn = status === 'signedIn';

  // Read the saved session once, while the splash screen is still showing.
  useEffect(() => {
    void useAuth.getState().init();
  }, []);

  // After logging out (or a session ending), go to Welcome. Without this the router
  // stays on the old member address, which no longer exists, and shows 'Unmatched Route'.
  const router = useRouter();
  const wasSignedIn = useRef(false);
  useEffect(() => {
    if (signedIn) wasSignedIn.current = true;
    else if (status === 'signedOut' && wasSignedIn.current) {
      wasSignedIn.current = false;
      router.replace('/welcome');
    }
  }, [signedIn, status, router]);

  // Until the email is confirmed, the only member screen is Confirm your email (CLAUDE.md §4.1).
  const profile = useQuery({ queryKey: ['profile'], queryFn: api.getProfile, enabled: signedIn });
  const member = signedIn && profile.data?.emailConfirmed === true;

  // At start the splash screen stays until we know which screens are open, so nothing flashes.
  const [started, setStarted] = useState(false);
  const ready = (fontsLoaded || fontError !== null) && status !== 'loading' && (started || !signedIn || !profile.isPending);
  if (ready && !started) setStarted(true);

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false }}>
        {/* Member screens: only when logged in with a confirmed email. Logged out, they redirect to Welcome. */}
        <Stack.Protected guard={member}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="checkout" />
          <Stack.Screen name="deposit" />
          <Stack.Screen name="withdraw" />
          <Stack.Screen name="leaderboard" />
          <Stack.Screen name="notifications" />
          <Stack.Screen name="package/[id]" />
          <Stack.Screen name="tx/[id]" />
          <Stack.Screen name="account/details" />
          <Stack.Screen name="account/withdraw-number" />
          <Stack.Screen name="account/pin" />
          <Stack.Screen name="account/report" />
          <Stack.Screen name="account/help" />
        </Stack.Protected>
        {/* Logged in, email not confirmed yet (or still checking). */}
        <Stack.Protected guard={signedIn && !member}>
          <Stack.Screen name="confirm-email" options={{ gestureEnabled: false }} />
        </Stack.Protected>
        {/* Welcome, sign-up, log-in, forgot password: only when logged out. */}
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
        {/* Opening an invite link works either way. */}
        <Stack.Screen name="invite/[code]" />
      </Stack>
    </>
  );
}
