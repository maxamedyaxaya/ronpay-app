import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Hexagon, Share2, WalletCards, type LucideIcon } from 'lucide-react-native';

import { AuthLogo, TextLink } from '@/components/auth/AuthParts';
import { Button, HexPattern } from '@/components/ui';
import { format, useStrings } from '@/lib/i18n';
import { colors } from '@/lib/theme';

// Design reference: docs/RoonPay-UI-Design-v1.1.pdf, page 7 (left), without Google sign-in and
// the language switch (email + password only, English only — CLAUDE.md §4.1).
// The invite amount is the starting value; it is shown before login, when settings can't be read yet.
const INVITE_REWARD = '$0.05';

function Feature({ icon: Icon, label, color }: { icon: LucideIcon; label: string; color: string }) {
  return (
    <View className="flex-1 items-center gap-1.5 rounded-2xl border border-border bg-surface py-3.5">
      <Icon size={18} color={color} />
      <Text className="font-sans-semibold text-xs text-ink">{label}</Text>
    </View>
  );
}

export default function WelcomeScreen() {
  const s = useStrings();
  const router = useRouter();

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={['top', 'bottom']}>
      <View className="absolute -right-10 top-10" pointerEvents="none">
        <HexPattern width={320} height={320} opacity={0.08} />
      </View>
      <View className="absolute -left-24 top-72" pointerEvents="none">
        <HexPattern width={260} height={260} opacity={0.05} />
      </View>

      <ScrollView contentContainerClassName="flex-grow justify-between gap-8 px-5 pb-4 pt-10" showsVerticalScrollIndicator={false}>
        <View className="items-center gap-4 pt-6">
          <AuthLogo size={140} />
          <View className="items-center gap-1">
            <Text className="font-sans-extrabold text-[34px] text-ink">Ronpay</Text>
            <Text className="font-sans-bold text-[11px] tracking-[3px] text-muted">{s.auth.tagline}</Text>
          </View>
          <Text className="max-w-[300px] text-center font-sans text-[15px] leading-[22px] text-ink/85">
            {format(s.auth.welcomeBody, { amount: INVITE_REWARD })}
          </Text>
          <View className="mt-2 w-full flex-row gap-2.5">
            <Feature icon={Hexagon} label={s.auth.featurePackages} color={colors.blue} />
            <Feature icon={Share2} label={s.auth.featureShare} color={colors.violet} />
            <Feature icon={WalletCards} label={s.auth.featureWithdraw} color={colors.success} />
          </View>
        </View>

        <View className="gap-1">
          <Button label={s.auth.createAccount} fullWidth onPress={() => router.push('/sign-up')} />
          <TextLink text={s.auth.haveAccount} link={s.auth.logIn} onPress={() => router.push('/log-in')} />
          <Text className="text-center font-sans text-[11px] text-muted">{s.auth.terms}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
