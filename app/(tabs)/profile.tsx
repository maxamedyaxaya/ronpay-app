import { useState } from 'react';
import { Image, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ExternalLink, LogOut } from 'lucide-react-native';

import { EmailBanner } from '@/components/auth/EmailBanner';
import { ListGroup, ListRow, ToggleRow } from '@/components/ui';
import { authApi, type SocialNetwork } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useConfig, useProfile, useUpdateProfile } from '@/lib/api/hooks';
import { colors } from '@/lib/theme';
import whatsappLogo from '@/assets/whatsapp.png';

const SOCIAL: { key: SocialNetwork; name: string }[] = [
  { key: 'facebook', name: 'Facebook' },
  { key: 'tiktok', name: 'TikTok' },
  { key: 'instagram', name: 'Instagram' },
  { key: 'youtube', name: 'YouTube' },
  { key: 'x', name: 'X' },
  { key: 'telegram', name: 'Telegram' },
];

// Design reference: docs/RoonPay-UI-Design-v1.1.pdf, page 14 (right).
export default function ProfileScreen() {
  const router = useRouter();
  const p = useProfile().data;
  const config = useConfig().data;
  const settings = config?.settings;
  // Hidden while the admin has the leaderboard switched off.
  const leaderboardOn = config?.features.leaderboard ?? true;
  const update = useUpdateProfile();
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
          <ListRow title="Personal details" subtitle={p?.nickname ? `Nickname: ${p.nickname}` : undefined} onPress={() => router.push('/account/details')} />
          <ListRow
            title="Withdrawal number"
            subtitle={p ? (p.withdrawNumber ? `${p.withdrawMethod} · ${p.withdrawNumber}` : 'Not added yet') : undefined}
            onPress={() => router.push('/account/withdraw-number')}
          />
          <ListRow
            title="Transaction PIN"
            subtitle={p ? (p.hasPin ? 'Asked before every withdrawal' : 'Not set yet') : undefined}
            onPress={() => router.push('/account/pin')}
          />
          <ListRow title="Log out of all devices" onPress={busy ? undefined : () => void logOutAll()} divider={false} />
        </ListGroup>

        <ListGroup title="Preferences">
          <ToggleRow
            title="Push notifications"
            subtitle="Money events always notify"
            value={p?.pushEnabled ?? true}
            onValueChange={(v) => update.mutate({ pushEnabled: v })}
            divider={leaderboardOn}
          />
          {leaderboardOn ? (
          <ToggleRow
            title="Use nickname on leaderboard"
            subtitle="Hide your real name"
            value={p?.useNickname ?? false}
            // No nickname yet: open Personal details to choose one first.
            onValueChange={(v) => (v && !p?.nickname ? router.push('/account/details') : update.mutate({ useNickname: v }))}
            divider={false}
          />
          ) : null}
        </ListGroup>

        <ListGroup title="Help">
          <ListRow
            title="WhatsApp support"
            subtitle="Chat with the RoomPay team"
            onPress={settings ? () => void Linking.openURL(`https://wa.me/${settings.supportWhatsApp}`) : undefined}
          />
          <ListRow title="Report a payment problem" onPress={() => router.push('/account/report')} />
          <ListRow title="FAQ, Terms & Privacy" onPress={() => router.push('/account/help')} divider={false} />
        </ListGroup>

        {/* Admin-set links; a network with no link is hidden. Official logos can be added here
            from each brand's own asset files (CLAUDE.md §7: never redraw a brand logo). */}
        {settings && SOCIAL.some((n) => settings.social[n.key]) ? (
          <ListGroup title="Follow us">
            {SOCIAL.filter((n) => settings.social[n.key]).map((n, i, all) => (
              <ListRow
                key={n.key}
                title={n.name}
                subtitle={`RoomPay on ${n.name}`}
                right={<ExternalLink size={16} color={colors.muted} />}
                onPress={() => void Linking.openURL(settings.social[n.key])}
                divider={i < all.length - 1}
              />
            ))}
          </ListGroup>
        ) : null}

        {/* WhatsApp logo from the asset the owner supplied (CLAUDE.md §7: never redraw it). */}
        <View className="flex-row items-center gap-3 rounded-3xl border border-success/30 bg-success/10 p-4">
          <View className="h-11 w-11 items-center justify-center rounded-2xl bg-success/20">
            <Image source={whatsappLogo} className="h-6 w-6" resizeMode="contain" accessibilityIgnoresInvertColors />
          </View>
          <View className="flex-1">
            <Text className="font-sans-bold text-[15px] text-ink">Join the WhatsApp group</Text>
            <Text className="font-sans text-xs text-muted">News, tips and help from the RoomPay team</Text>
          </View>
          <Pressable
            onPress={settings ? () => void Linking.openURL(settings.whatsappGroupUrl) : undefined}
            accessibilityRole="button"
            accessibilityLabel="Join the WhatsApp group"
            className="min-h-touch justify-center"
          >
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
