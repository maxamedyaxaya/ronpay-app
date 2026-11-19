import { useState } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LogOut } from 'lucide-react-native';

import { EmailBanner } from '@/components/auth/EmailBanner';
import { ListGroup, ListRow, ToggleRow } from '@/components/ui';
import { authApi } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useProfile } from '@/lib/api/hooks';
import { colors } from '@/lib/theme';
import whatsappLogo from '@/assets/whatsapp.png';

// Design reference: docs/RoonPay-UI-Design-v1.1.pdf, page 14 (right).
// Rows without a screen yet have no onPress; they get wired up as those screens are built.
export default function ProfileScreen() {
  const p = useProfile().data;
  const [push, setPush] = useState(true);
  const [nickname, setNickname] = useState(false);
  const signOut = useAuth((a) => a.signOut);
  const [busy, setBusy] = useState(false);

  // Ends every session of this member (all phones), then this one.
  async function logOutAll() {
    setBusy(true);
    try {
      await authApi.logOutAll();
    } finally {
      await signOut();
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={['top']}>
      <ScrollView contentContainerClassName="gap-5 px-4 pb-8 pt-3" showsVerticalScrollIndicator={false}>
        <View className="flex-row items-center gap-3.5" accessible accessibilityRole="header">
          <View className="h-14 w-14 items-center justify-center rounded-2xl bg-border">
            <Text className="font-sans-extrabold text-lg text-ink">{p?.initials ?? ''}</Text>
          </View>
          <View className="flex-1 gap-0.5">
            <Text className="font-sans-extrabold text-xl text-ink">{p?.name ?? ''}</Text>
            <Text className="font-sans text-[13px] text-muted">{p?.email ?? ''}</Text>
          </View>
        </View>

        <EmailBanner />

        <ListGroup title="Account & security">
          <ListRow title="Personal details" onPress={() => undefined} />
          <ListRow title="Withdrawal number" subtitle={p ? `${p.withdrawMethod} · ${p.withdrawNumber}` : undefined} onPress={() => undefined} />
          <ListRow title="Transaction PIN" subtitle="Asked before every withdrawal" onPress={() => undefined} />
          <ListRow title="Log out of all devices" onPress={busy ? undefined : () => void logOutAll()} divider={false} />
        </ListGroup>

        <ListGroup title="Preferences">
          <ToggleRow title="Push notifications" subtitle="Money events always notify" value={push} onValueChange={setPush} />
          <ToggleRow
            title="Use nickname on leaderboard"
            subtitle="Hide your real name"
            value={nickname}
            onValueChange={setNickname}
            divider={false}
          />
        </ListGroup>

        <ListGroup title="Help">
          <ListRow title="Support chat" onPress={() => undefined} />
          <ListRow title="WhatsApp support" onPress={() => undefined} />
          <ListRow title="Report a payment problem" onPress={() => undefined} />
          <ListRow title="FAQ, Terms & Privacy" onPress={() => undefined} divider={false} />
        </ListGroup>

        {/* WhatsApp logo from the asset the owner supplied (CLAUDE.md §7: never redraw it). */}
        <View className="flex-row items-center gap-3 rounded-3xl border border-success/30 bg-success/10 p-4">
          <View className="h-11 w-11 items-center justify-center rounded-2xl bg-success/20">
            <Image source={whatsappLogo} className="h-6 w-6" resizeMode="contain" accessibilityIgnoresInvertColors />
          </View>
          <View className="flex-1">
            <Text className="font-sans-bold text-[15px] text-ink">Join the WhatsApp group</Text>
            <Text className="font-sans text-xs text-muted">News, tips and help from the Ronpay team</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Join the WhatsApp group" className="min-h-touch justify-center">
            <View className="rounded-xl bg-success px-4 py-2">
              <Text className="font-sans-bold text-[13px] text-bg">Join</Text>
            </View>
          </Pressable>
        </View>

        <Pressable
          accessibilityRole="button"
          disabled={busy}
          onPress={() => {
            setBusy(true);
            void signOut();
          }}
          className="min-h-touch flex-row items-center justify-center gap-2 rounded-2xl border border-danger/30 bg-danger/10 py-3.5 active:opacity-80"
        >
          <LogOut size={17} color={colors.danger} />
          <Text className="font-sans-bold text-[15px] text-danger">Log out</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
