import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MailWarning } from 'lucide-react-native';

import { useProfile } from '@/lib/api/hooks';
import { useStrings } from '@/lib/i18n';
import { colors } from '@/lib/theme';

/** Reminder shown until the member confirms their email (withdrawals stay locked until then). */
export function EmailBanner() {
  const s = useStrings();
  const router = useRouter();
  const profile = useProfile().data;
  if (!profile || profile.emailConfirmed) return null;

  return (
    <Pressable
      onPress={() => router.push('/confirm-email')}
      accessibilityRole="button"
      accessibilityLabel={`${s.auth.banner}. ${s.auth.bannerAction}`}
      className="min-h-touch flex-row items-center gap-3 rounded-2xl border border-gold/30 bg-gold/10 px-4 py-3 active:opacity-80"
    >
      <MailWarning size={18} color={colors.gold} />
      <Text className="flex-1 font-sans-semibold text-[13px] text-ink">{s.auth.banner}</Text>
      <View className="rounded-lg bg-gold px-3 py-1.5">
        <Text className="font-sans-bold text-xs text-bg">{s.auth.bannerAction}</Text>
      </View>
    </Pressable>
  );
}
