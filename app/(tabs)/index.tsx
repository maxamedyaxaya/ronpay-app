import { Linking, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { DollarSign, Hexagon, UserCheck, UserPlus } from 'lucide-react-native';

import { EmailBanner } from '@/components/auth/EmailBanner';
import { BalanceCard } from '@/components/home/BalanceCard';
import { DailyRewardCard } from '@/components/home/DailyRewardCard';
import { HomeHeader } from '@/components/home/HomeHeader';
import { InviteCard } from '@/components/home/InviteCard';
import { PackageSlider } from '@/components/home/PackageSlider';
import { PosterCarousel } from '@/components/home/PosterCarousel';
import { NoticeBox, QueryState, SectionHeader, StatBox } from '@/components/ui';
import { TxRow, useTxText } from '@/components/wallet/TxRow';
import { isApiError, type Config, type Home } from '@/lib/api';
import { both, useClaimDaily, useConfig, useHome, useIdempotencyKey, useMyInviteCode } from '@/lib/api/hooks';
import { shareInvite } from '@/lib/invite';
import { formatUsd } from '@/lib/money';
import { format } from '@/lib/format';

// Design reference: docs/RoonPay-UI-Design-v1.1.pdf, page 9.
export default function HomeScreen() {
  const home = useHome();
  const config = useConfig();
  return (
    <SafeAreaView className="flex-1 bg-bg" edges={['top']}>
      <QueryState query={both(home, config)}>{([d, c]) => <HomeBody d={d} config={c} />}</QueryState>
    </SafeAreaView>
  );
}

function HomeBody({ d, config }: { d: Home; config: Config }) {
  const router = useRouter();
  const texts = useTxText();
  const claim = useClaimDaily();
  const claimKey = useIdempotencyKey();
  const { settings } = config;
  const inviteCode = useMyInviteCode().data;

  const onClaim = () =>
    claim.mutate({ key: claimKey.get() }, { onSuccess: claimKey.renew });
  const onClaimDay = (day: number) => claim.mutate({ key: claimKey.get(), day }, { onSuccess: claimKey.renew });

  return (
    <ScrollView contentContainerClassName="gap-4 px-4 pb-8 pt-3" showsVerticalScrollIndicator={false}>
      <HomeHeader
        initials={d.member.initials}
        name={d.member.fullName}
        unread={d.unreadNotifications}
        onNotifications={() => router.push('/notifications')}
        onContact={() => void Linking.openURL(`https://wa.me/${settings.supportWhatsApp}`)}
      />

      <EmailBanner />

      <BalanceCard
        available={formatUsd(d.wallet.available)}
        totalEarned={formatUsd(d.wallet.totalEarned)}
        onDeposit={() => router.push('/deposit')}
        onHistory={() => router.navigate('/wallet')}
      />

      {/* Posters the admin uploads (CLAUDE.md §4.10). */}
      <PosterCarousel posters={d.posters} />


      <View className="flex-row gap-3">
        <StatBox label="Total packages" value={String(d.stats.packages)} icon={Hexagon} tone="blue" />
        <StatBox label="Confirmed referrals" value={String(d.stats.confirmedReferrals)} icon={UserCheck} tone="violet" />
      </View>
      <View className="flex-row gap-3">
        <StatBox label="Referral rewards" value={formatUsd(d.stats.referralRewards)} icon={DollarSign} tone="success" />
        <StatBox label="Total invited" value={String(d.stats.invited)} icon={UserPlus} tone="gold" />
      </View>

      {/* Hidden while the admin has the daily reward switched off. */}
      {d.daily.enabled && !d.daily.finished ? (
      <DailyRewardCard
        weeklyTotal={formatUsd(d.daily.weeklyTotal)}
        dailyAmount={formatUsd(d.daily.dailyAmount)}
        todayIndex={d.daily.todayIndex}
        claimedToday={d.daily.claimedToday}
        claimedDays={d.daily.claimedDays}
        canClaim={d.daily.canClaim}
        missedClaimable={d.daily.missedClaimable}
        dayAmounts={d.daily.dayAmounts.map((a) => formatUsd(a))}
        claiming={claim.isPending}
        onClaim={onClaim}
        onClaimDay={onClaimDay}
      />
      ) : null}
      {claim.isError ? (
        <NoticeBox
          tone="danger"
          title={isApiError(claim.error) && claim.error.code === 'ALREADY_CLAIMED' ? 'Claimed today · come back tomorrow' : 'Something went wrong. Please try again.'}
        />
      ) : null}

      <SectionHeader
        className="mt-2"
        title="My packages"
        note={format('{count} active', { count: d.packages.length })}
        actionLabel="See all"
        onAction={() => router.navigate('/packages')}
      />
      <PackageSlider
        packages={d.packages.map((p) => ({
          id: p.id,
          tier: p.tier,
          price: p.price,
          slotsUsed: p.buyers.length,
          slotsTotal: p.slots,
          rewardPercent: p.rewardPercent,
        }))}
        available={config.catalog.filter((t) => !d.packages.some((p) => p.tier === t.tier))}
        onBuy={(tier) => router.push({ pathname: '/checkout', params: { tier } })}
        onBuyAnother={() => router.navigate('/packages')}
        onOpen={(id) => router.push({ pathname: '/package/[id]', params: { id } })}
      />

      <InviteCard
        reward={formatUsd(settings.inviteReward)}
        code={inviteCode}
        onShare={inviteCode ? () => void shareInvite(inviteCode, config.siteUrl) : undefined}
        onMyTeam={() => router.navigate('/team')}
      />

      <SectionHeader
        className="mt-2"
        title="Recent activity"
        actionLabel="See all"
        onAction={() => router.navigate('/wallet')}
      />
      <View className="rounded-3xl border border-border bg-surface px-4">
        {d.activity.map((t, i) => {
          const { title, subtitle } = texts(t);
          return <TxRow key={t.id} tx={t} title={title} subtitle={subtitle} divider={i < d.activity.length - 1} />;
        })}
      </View>
    </ScrollView>
  );
}
