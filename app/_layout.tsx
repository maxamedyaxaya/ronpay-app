import '../global.css';

import { useEffect, useRef } from 'react';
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
import { QueryClientProvider } from '@tanstack/react-query';
import { JetBrainsMono_400Regular, JetBrainsMono_700Bold } from '@expo-google-fonts/jetbrains-mono';

import { queryClient } from '@/lib/api/hooks';
import { useAuth } from '@/lib/auth';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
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

  const ready = (fontsLoaded || fontError !== null) && status !== 'loading';

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false }}>
        {/* Member screens: only when logged in. Logged out, they redirect to Welcome. */}
        <Stack.Protected guard={signedIn}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="checkout" />
          <Stack.Screen name="deposit" />
          <Stack.Screen name="withdraw" />
          <Stack.Screen name="leaderboard" />
          <Stack.Screen name="notifications" />
          <Stack.Screen name="package/[id]" />
          <Stack.Screen name="tx/[id]" />
          <Stack.Screen name="confirm-email" />
          <Stack.Screen name="account/details" />
          <Stack.Screen name="account/withdraw-number" />
          <Stack.Screen name="account/pin" />
          <Stack.Screen name="account/report" />
          <Stack.Screen name="account/help" />
        </Stack.Protected>
        {/* Welcome, sign-up, log-in, forgot password: only when logged out. */}
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
        {/* Opening an invite link works either way. */}
        <Stack.Screen name="invite/[code]" />
      </Stack>
    </QueryClientProvider>
  );
}
