import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowDownLeft, ArrowUpRight, Clock, Gift, Hash, Hexagon, KeyRound, Link2, Megaphone, ShieldAlert, Smartphone, TriangleAlert, Undo2, UserPlus, XCircle, type LucideIcon } from 'lucide-react-native';

import { BackHeader, QueryState, type ActivityTone } from '@/components/ui';
import type { AppNotification, NotificationKind } from '@/lib/api';
import { useMarkAllRead, useMarkRead, useNotifications } from '@/lib/api/hooks';
import { isToday, shortDate, timeOf } from '@/lib/dates';
import { cn } from '@/lib/cn';
import { formatUsd } from '@/lib/money';
import { colors } from '@/lib/theme';
import { format } from '@/lib/format';
import { TIER_NAMES } from '@/lib/labels';

/** Icon, colour and text for each kind. {name}, {amount}, … are filled from the notification. */
const look: Record<NotificationKind, { icon: LucideIcon; tone: ActivityTone; title: string; body: string }> = {
  inviteReward: {
    icon: UserPlus, tone: 'success',
    title: 'New invite reward',
    body: '{name} joined from your link and bought a package. You earned {amount}.',
  },
  inviteRewardLevel: {
    icon: UserPlus, tone: 'success',
    title: 'Team level reward',
    body: 'Level {level}: {name}, invited by {via}, bought a package. You earned {amount}.',
  },
  linkSale: {
    icon: Link2, tone: 'success',
    title: 'Package link sale',
    body: '{name} bought {tier} from your package link. You earned {amount}.',
  },
  dailyReady: {
    icon: Gift, tone: 'gold',
    title: 'Daily reward ready',
    body: 'Your daily reward ({amount}) is ready. Claim it now!',
  },
  slotsLow: {
    icon: TriangleAlert, tone: 'gold',
    title: 'Slots running low',
    body: 'You have {count} package link slots left on {tier}.',
  },
  rank: {
    icon: Hash, tone: 'violet',
    title: 'Leaderboard',
    body: 'You moved up to #{rank} this month.',
  },
  withdrawalPaid: {
    icon: ArrowUpRight, tone: 'violet',
    title: 'Withdrawal paid',
    body: '{amount} sent to {number}. Ref: {ref}.',
  },
  withdrawalRequested: {
    icon: Clock, tone: 'gold',
    title: 'Withdrawal requested',
    body: '{amount} is locked. You’ll receive {receive} by {method} after review.',
  },
  depositApproved: {
    icon: ArrowDownLeft, tone: 'success',
    title: 'Deposit approved',
    body: '{amount} by {method} was added to your wallet.',
  },
  newLogin: {
    icon: ShieldAlert, tone: 'danger',
    title: 'New login',
    body: 'Your account was opened on a new device: {device}.',
  },
  packageActive: {
    icon: Hexagon, tone: 'blue',
    title: 'Package active',
    body: 'Your {tier} package is active. Start sharing your link!',
  },
  withdrawNumberChanged: {
    icon: Smartphone, tone: 'danger',
    title: 'Withdrawal number changed',
    body: 'Withdrawals now go to {method} {number}. If this wasn’t you, contact support right away.',
  },
  pinChanged: {
    icon: KeyRound, tone: 'danger',
    title: 'Transaction PIN changed',
    body: 'Your PIN was changed. If this wasn’t you, contact support right away.',
  },
  depositRejected: {
    icon: XCircle, tone: 'danger',
    title: 'Deposit not approved',
    body: 'Your {amount} deposit by {method} was not approved: {reason}',
  },
  withdrawalRejected: {
    icon: Undo2, tone: 'gold',
    title: 'Withdrawal rejected',
    body: 'Your {amount} withdrawal was rejected and the full amount is back in your wallet: {reason}',
  },
  announcement: {
    icon: Megaphone, tone: 'blue',
    title: '{title}',
    body: '{body}',
  },
};

const toneBox: Record<ActivityTone, { box: string; color: string }> = {
  blue: { box: 'bg-blue/15', color: colors.blue },
  gold: { box: 'bg-gold/15', color: colors.gold },
  violet: { box: 'bg-violet/20', color: colors.violet },
  success: { box: 'bg-success/15', color: colors.success },
  danger: { box: 'bg-danger/15', color: colors.danger },
};

// Design reference: docs/RoonPay-UI-Design-v1.1.pdf, page 14 (left). Messages are built from
// the templates in `look` (CLAUDE.md §4.9).
export default function NotificationsScreen() {
  const query = useNotifications();
  const markOne = useMarkRead();
  const markAll = useMarkAllRead();
  const items = query.data ?? [];

  function text(item: AppNotification) {
    const values = {
      ...item.values,
      amount: item.amount !== undefined ? formatUsd(item.amount) : '',
      tier: item.tier ? TIER_NAMES[item.tier] : '',
    };
    return { title: format(look[item.kind].title, values), body: format(look[item.kind].body, values) };
  }

  const markRead = (item: AppNotification) => {
    if (item.unread) markOne.mutate(item.id);
  };
  const anyUnread = items.some((i) => i.unread);

  const sections = [
    { title: 'Today', list: items.filter((i) => isToday(i.at)) },
    { title: 'Earlier', list: items.filter((i) => !isToday(i.at)) },
  ].filter((sec) => sec.list.length > 0);

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={['top', 'bottom']}>
      <ScrollView contentContainerClassName="gap-4 px-4 pb-8 pt-3">
        <BackHeader
          title="Notifications"
          right={
            anyUnread ? (
              <Pressable
                onPress={() => markAll.mutate()}
                accessibilityRole="button"
                className="min-h-touch justify-center"
              >
                <Text className="font-sans-semibold text-[13px] text-blue">Mark all read</Text>
              </Pressable>
            ) : null
          }
        />

        {query.data === undefined ? <QueryState query={query}>{() => null}</QueryState> : null}
        {query.data !== undefined && sections.length === 0 && <Text className="py-10 text-center font-sans text-sm text-muted">No notifications yet.</Text>}

        {sections.map((sec) => (
          <View key={sec.title} className="gap-2.5">
            <Text className="px-1 font-sans-bold text-[11px] uppercase tracking-widest text-muted" accessibilityRole="header">
              {sec.title}
            </Text>
            {sec.list.map((item) => {
              const { title, body } = text(item);
              const l = look[item.kind];
              const t = toneBox[l.tone];
              const Icon = l.icon;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => markRead(item)}
                  accessibilityRole="button"
                  accessibilityLabel={[item.unread ? 'Unread' : '', title, body, (isToday(item.at) ? timeOf(item.at) : shortDate(item.at))].filter(Boolean).join(', ')}
                  className={cn(
                    'flex-row gap-3 rounded-2xl border p-3.5 active:opacity-80',
                    item.unread ? 'border-primary/40 bg-primary/10' : 'border-border bg-surface',
                  )}
                >
                  <View className={cn('h-10 w-10 items-center justify-center rounded-xl', t.box)}>
                    <Icon size={18} color={t.color} />
                  </View>
                  <View className="flex-1 gap-0.5">
                    <Text className="font-sans-bold text-[15px] text-ink">{title}</Text>
                    <Text className="font-sans text-[13px] leading-[18px] text-muted">{body}</Text>
                    <Text className="mt-0.5 font-sans text-[11px] text-muted">{(isToday(item.at) ? timeOf(item.at) : shortDate(item.at))}</Text>
                  </View>
                  {item.unread && <View className="mt-1.5 h-2.5 w-2.5 rounded-full bg-blue" />}
                </Pressable>
              );
            })}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
