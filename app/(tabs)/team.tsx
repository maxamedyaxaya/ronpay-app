import { useState } from 'react';
import { Pressable, ScrollView, Share, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ChevronRight, DollarSign, Hexagon, Share2, Trophy, UserCheck, UserPlus } from 'lucide-react-native';

import { Button, CopyRow, HexBadge, IconButton, Pill, QueryState, ScreenHeader, Segmented, SlotBar, StatBox } from '@/components/ui';
import type { OwnedPackage, Team, TeamLevel, TeamMember } from '@/lib/api';
import { both, useMyInviteCode, usePackages, useTeam, useConfig } from '@/lib/api/hooks';
import { shareInvite } from '@/lib/invite';
import { shortDate } from '@/lib/dates';
import { cn } from '@/lib/cn';
import { formatUsd } from '@/lib/money';
import { colors, type TierKey } from '@/lib/theme';
import { format } from '@/lib/format';
import { TIER_NAMES } from '@/lib/labels';

const tierDot: Record<TierKey, string> = {
  bronze: 'bg-tier-bronze',
  silver: 'bg-tier-silver',
  gold: 'bg-tier-gold',
  platinum: 'bg-tier-platinum',
  diamond: 'bg-tier-diamond',
  royal: 'bg-tier-royal',
};

type Filter = 'all' | 'bought' | 'notYet';

function MemberRow({ m }: { m: TeamMember }) {
  const bought = Boolean(m.tier);
  const sub = m.tier ? format('Bought {tier} · {date}', { tier: TIER_NAMES[m.tier], date: shortDate(m.joinedAt) }) : format('Joined · {date}', { date: shortDate(m.joinedAt) });
  const amount = m.reward > 0n ? formatUsd(m.reward, { sign: true }) : '—';

  return (
    <View
      className="flex-row items-center gap-3 rounded-2xl border border-border bg-surface px-3.5 py-3"
      accessible
      accessibilityLabel={[m.name, sub, amount].join(', ')}
    >
      <View className="h-10 w-10 items-center justify-center rounded-xl bg-border">
        <Text className="font-sans-bold text-[13px] text-ink">{m.initials}</Text>
      </View>
      <View className="flex-1 gap-0.5">
        <Text className="font-sans-semibold text-[15px] text-ink" numberOfLines={1}>
          {m.name}
        </Text>
        <View className="flex-row items-center gap-1.5">
          <View className={cn('h-2 w-2 rounded-full', m.tier ? tierDot[m.tier] : 'bg-border')} />
          <Text className="font-sans text-xs text-muted">{sub}</Text>
        </View>
      </View>
      <View className="items-end gap-1">
        <Text className={cn('font-sans-bold text-[15px]', bought ? 'text-success' : 'text-muted')}>{amount}</Text>
        <Pill size="sm" label={bought ? 'Bought' : 'No package yet'} tone={bought ? 'success' : 'gold'} />
      </View>
    </View>
  );
}

// Design reference: docs/RoonPay-UI-Design-v1.1.pdf, page 11 (left), plus a "My package links"
// section for CLAUDE.md §4.5.2.
export default function TeamScreen() {
  const team = useTeam();
  const packages = usePackages();

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={['top']}>
      <QueryState query={both(team, packages)}>
        {([t, p]) => <TeamBody team={t} owned={p} />}
      </QueryState>
    </SafeAreaView>
  );
}

/** Referral levels (§4.5.1): people and money per level; a level that is off is dimmed. */
function Levels({ levels }: { levels: TeamLevel[] }) {
  return (
    <View className="rounded-3xl border border-border bg-surface p-4">
      <Text className="font-sans-bold text-[15px] text-ink">Your levels</Text>
      <Text className="mt-0.5 font-sans text-xs text-muted">You earn when people in your levels buy their first package.</Text>
      <View className="mt-3 flex-row gap-2">
        {levels.map((l) => (
          <View key={l.level} className={cn('flex-1 rounded-2xl border border-border bg-bg p-3', !l.on && 'opacity-50')}>
            <Text className="font-sans-semibold text-xs text-muted">{format('Level {level}', { level: l.level })}</Text>
            <Text className="mt-1 font-sans-bold text-lg text-ink">{String(l.people)}</Text>
            <Text className="font-sans text-[11px] text-muted">{l.people === 1 ? 'person' : 'people'}</Text>
            <Text className="mt-2 font-sans-bold text-sm text-success">{formatUsd(l.earned)}</Text>
            <Text className="font-sans text-[11px] text-muted">{l.on ? format('{amount} each', { amount: formatUsd(l.amount) }) : 'Off'}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function TeamBody({ team, owned: allOwned }: { team: Team; owned: OwnedPackage[] }) {
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>('all');
  // Client request (Dec 2026): a full package link is hidden once the member has bought a newer
  // package of the same tier, so only links that can still earn are shown.
  const owned = allOwned.filter(
    (p) => p.buyers.length < p.slots || !allOwned.some((o) => o.tier === p.tier && o.id !== p.id && Date.parse(o.boughtAt) > Date.parse(p.boughtAt)),
  );
  const rank = team.rank;
  const inviteCode = useMyInviteCode().data;
  // Invite links point at the member website the API names (config.siteUrl).
  const siteUrl = useConfig().data?.siteUrl;

  const boughtCount = team.members.filter((m) => m.tier).length;
  const earned = team.members.reduce((sum, m) => sum + m.reward, 0n);
  const slotsLeft = owned.reduce((sum, p) => sum + Math.max(0, p.slots - p.buyers.length), 0);
  const slotsTotal = owned.reduce((sum, p) => sum + p.slots, 0);
  const members = team.members.filter((m) => (filter === 'all' ? true : filter === 'bought' ? m.tier : !m.tier));

  const share = (tier: TierKey, url: string) =>
    Share.share({ message: format('Join me on RoomPay and get the {name} package: {url}', { name: TIER_NAMES[tier], url }) }).catch(() => undefined);

  return (
    <ScrollView contentContainerClassName="gap-4 px-4 pb-8 pt-3" showsVerticalScrollIndicator={false}>
        <ScreenHeader title="My team" subtitle="People who joined from your links" />

        <View className="flex-row gap-3">
          <StatBox label="Bought a package" value={String(boughtCount)} icon={UserCheck} tone="violet" />
          <StatBox label="Earned from invites" value={formatUsd(earned)} icon={DollarSign} tone="success" />
        </View>
        <View className="flex-row gap-3">
          <StatBox label="Total sign-ups" value={String(team.members.length)} icon={UserPlus} tone="gold" />
          <StatBox
            label="Slots left"
            value={format('{left} of {total}', { left: slotsLeft, total: slotsTotal })}
            icon={Hexagon}
            tone="blue"
          />
        </View>

        {team.levels ? <Levels levels={team.levels} /> : null}

        {inviteCode ? (
          <View className="rounded-3xl border border-border bg-surface px-4 pb-4 pt-1">
            <CopyRow label="Your invite code" value={inviteCode} mono divider={false} />
            <Text className="mb-3 font-sans text-xs text-muted">Friends can type this code when they create an account, or open your link.</Text>
            <Button label="Share invite" icon={Share2} size="sm" onPress={() => void shareInvite(inviteCode, siteUrl)} />
          </View>
        ) : null}

        {/* Hidden while the admin has the leaderboard switched off (rank is null). */}
        {rank ? (
          <Pressable
            onPress={() => router.push('/leaderboard')}
            accessibilityRole="button"
            className="min-h-touch flex-row items-center gap-3 rounded-2xl border border-gold/30 bg-gold/10 px-4 py-3 active:opacity-80"
          >
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-gold/20">
              <Trophy size={18} color={colors.gold} />
            </View>
            <View className="flex-1">
              <Text className="font-sans-bold text-[15px] text-ink">{format('You’re #{rank} this month', { rank: rank.rank })}</Text>
              <Text className="font-sans text-xs text-muted">
                {format('{count} more invites to reach the top {top}', { count: rank.toTop, top: rank.top })}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.muted} />
          </Pressable>
        ) : null}

        <Text className="mt-2 font-sans-bold text-[17px] text-ink" accessibilityRole="header">
          My package links
        </Text>
        {owned.map((p) => {
          const used = p.buyers.length;
          const total = p.slots;
          const full = used >= total;
          return (
            <Pressable
              key={p.id}
              onPress={() => router.push({ pathname: '/package/[id]', params: { id: p.id } })}
              accessibilityRole="button"
              accessibilityLabel={format('Open {tier} package details', { tier: TIER_NAMES[p.tier] })}
              className="gap-3 rounded-2xl border border-border bg-surface p-4 active:opacity-80"
            >
              <View className="flex-row items-center gap-3">
                <HexBadge tier={p.tier} size={36} />
                <View className="flex-1">
                  <Text className="font-sans-bold text-[15px] text-ink">{TIER_NAMES[p.tier]}</Text>
                  <Text className="font-mono text-xs text-muted" numberOfLines={1}>
                    {p.url.replace('https://', '')}
                  </Text>
                </View>
                {!full && (
                  <IconButton
                    accessibilityLabel={format('Share {name} link', { name: TIER_NAMES[p.tier] })}
                    onPress={() => share(p.tier, p.url)}
                  >
                    <Share2 size={18} color={colors.blue} />
                  </IconButton>
                )}
              </View>
              <SlotBar
                tier={p.tier}
                used={used}
                total={total}
                label="Package link slots"
                status={full ? 'Full' : format('{count} left', { count: total - used })}
              />
              {full && <Text className="font-sans text-xs text-muted">{format('All slots used. Buy {name} again to get a new link.', { name: TIER_NAMES[p.tier] })}</Text>}
            </Pressable>
          );
        })}

        <Segmented
          className="mt-2"
          value={filter}
          onChange={setFilter}
          options={[
            { key: 'all', label: format('All · {count}', { count: team.members.length }) },
            { key: 'bought', label: format('Bought · {count}', { count: boughtCount }) },
            { key: 'notYet', label: format('No package · {count}', { count: team.members.length - boughtCount }) },
          ]}
        />

        <View className="gap-2.5">
          {members.length === 0 ? (
            <Text className="py-6 text-center font-sans text-sm text-muted">No one here yet.</Text>
          ) : (
            members.map((m) => <MemberRow key={m.id} m={m} />)
          )}
        </View>
    </ScrollView>
  );
}
