import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { useAuth } from '@/lib/auth';
import { cleanInviteCode } from '@/lib/invite';
import { colors } from '@/lib/theme';

/**
 * Opened from a personal invite link (roonpay://invite/<code>).
 * Logged out: remember the code and go to Create account, which fills in the Invite code field.
 * Logged in: the inviter is fixed at sign-up and never changes (CLAUDE.md §4.1), so just go home.
 */
export default function InviteLinkScreen() {
  const { code } = useLocalSearchParams<{ code?: string }>();
  const router = useRouter();
  const status = useAuth((a) => a.status);
  const setPendingInvite = useAuth((a) => a.setPendingInvite);

  useEffect(() => {
    if (status === 'signedIn') {
      router.replace('/');
      return;
    }
    // The code goes into the Invite code field on Create account, where it is checked.
    setPendingInvite(cleanInviteCode(code ?? '') || null);
    router.replace('/sign-up');
  }, [code, status, router, setPendingInvite]);

  return (
    <View className="flex-1 items-center justify-center bg-bg">
      <ActivityIndicator color={colors.blue} />
    </View>
  );
}
