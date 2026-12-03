import type { ReactNode } from 'react';
import { ScrollView, Share, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Check, Clock, FlaskConical, Share2, X, type LucideIcon } from 'lucide-react-native';

import { BackHeader, Button, CopyRow, NoticeBox, QueryState } from '@/components/ui';
import { txLook, useTxText } from '@/components/wallet/TxRow';
import type { Tx, TxStatus } from '@/lib/api';
import { useDevAdminAction, useTransaction } from '@/lib/api/hooks';
import { cn } from '@/lib/cn';
import { shortDate, timeOf } from '@/lib/dates';
import { formatUsd } from '@/lib/money';
import { colors } from '@/lib/theme';
import { TIER_NAMES } from '@/lib/labels';

/**
 * Transaction receipt, like payment apps show: big status and amount, then every detail.
 * Opens from any history line, and right after sending a deposit or withdrawal (`fresh=1`).
 */
export default function TransactionScreen() {
  const { id, fresh } = useLocalSearchParams<{ id: string; fresh?: string }>();
  const tx = useTransaction(id);
  return (
    <SafeAreaView className="flex-1 bg-bg" edges={['top', 'bottom']}>
      <QueryState query={tx}>{(t) => <Receipt tx={t} fresh={fresh === '1'} />}</QueryState>
    </SafeAreaView>
  );
}

const kindName: Record<Tx['kind'], string> = {
  deposit: 'Deposit',
  withdrawal: 'Withdrawal',
  invite: 'Invite reward',
  link: 'Package link reward',
  daily: 'Daily reward',
  purchase: 'Package purchase',
  adjustment: 'Balance adjustment',
};

const statusLook: Record<TxStatus, { label: string; icon: LucideIcon; ring: string; text: string; color: string }> = {
  credited: { label: 'Completed', icon: Check, ring: 'bg-success/15', text: 'text-success', color: colors.success },
  approved: { label: 'Approved', icon: Check, ring: 'bg-success/15', text: 'text-success', color: colors.success },
  paid: { label: 'Paid', icon: Check, ring: 'bg-success/15', text: 'text-success', color: colors.success },
  pending: { label: 'Pending', icon: Clock, ring: 'bg-gold/15', text: 'text-gold', color: colors.gold },
  rejected: { label: 'Rejected', icon: X, ring: 'bg-danger/15', text: 'text-danger', color: colors.danger },
};

/** What the big title says, e.g. "Withdrawal pending". */
function headline(t: Tx) {
  if (t.kind === 'deposit') return { pending: 'Deposit sent for review', approved: 'Deposit approved', rejected: 'Deposit rejected' }[t.status as 'pending'] ?? 'Deposit';
  if (t.kind === 'withdrawal')
    return (
      { pending: 'Withdrawal requested', approved: 'Withdrawal approved', paid: 'Withdrawal sent', rejected: 'Withdrawal rejected' }[t.status as 'pending'] ??
      'Withdrawal'
    );
  return kindName[t.kind];
}

function Row({ label, value, strong, tone, divider = true }: { label: string; value: ReactNode; strong?: boolean; tone?: 'success' | 'danger'; divider?: boolean }) {
  return (
    <View className={cn('flex-row items-center justify-between gap-4 py-3', divider && 'border-b border-border')}>
      <Text className="font-sans text-[13px] text-muted">{label}</Text>
      <Text
        className={cn(
          'flex-1 text-right',
          strong ? 'font-sans-extrabold text-base' : 'font-sans-bold text-[14px]',
          tone === 'success' ? 'text-success' : tone === 'danger' ? 'text-danger' : 'text-ink',
        )}
      >
        {value}
      </Text>
    </View>
  );
}

function Receipt({ tx: t, fresh }: { tx: Tx; fresh: boolean }) {
  const router = useRouter();
  const { title } = useTxText()(t);
  const s = statusLook[t.status];
  const look = txLook[t.kind];
  const amount = t.amount < 0n ? -t.amount : t.amount;
  const when = `${shortDate(t.at)} ${new Date(t.at).getFullYear()}, ${timeOf(t.at)}`;
  const isWithdrawal = t.kind === 'withdrawal';
  const isDeposit = t.kind === 'deposit';

  const lines: { label: string; value: string; strong?: boolean; tone?: 'success' | 'danger' }[] = [
    { label: 'Status', value: s.label },
    { label: 'Type', value: kindName[t.kind] },
  ];
  if (t.method) lines.push({ label: 'Method', value: t.method });
  if (t.tier) lines.push({ label: 'Package', value: TIER_NAMES[t.tier] });
  if (t.name) lines.push({ label: t.kind === 'link' ? 'Bought by' : t.kind === 'adjustment' ? 'Reason' : 'Friend', value: t.name });
  if (t.day) lines.push({ label: 'Day', value: `${t.day} of 7` });
  if (isWithdrawal && t.fee !== undefined && t.receive !== undefined) {
    lines.push({ label: 'Amount', value: formatUsd(amount) });
    lines.push({ label: 'Commission', value: t.fee > 0n ? `-${formatUsd(t.fee)}` : formatUsd(0n) });
    lines.push({ label: t.status === 'paid' ? 'You received' : 'You receive', value: formatUsd(t.receive), strong: true, tone: 'success' });
    if (t.number) lines.push({ label: 'Sent to', value: `${t.method ?? ''} · ${t.number}` });
  } else {
    lines.push({ label: 'Amount', value: formatUsd(amount), strong: true });
  }
  if (isDeposit && t.payer) lines.push({ label: t.payerAccount ? 'Name on account' : 'Paid from', value: t.payer });
  if (isDeposit && t.payerAccount) lines.push({ label: 'Account number', value: t.payerAccount });
  lines.push({ label: 'Date & time', value: when });

  const share = () => {
    const text = [`RoomPay · ${headline(t)}`, ...lines.map((l) => `${l.label}: ${l.value}`), t.ref ? `Reference: ${t.ref}` : '', `Transaction ID: ${t.id}`]
      .filter(Boolean)
      .join('\n');
    void Share.share({ message: text });
  };

  return (
    <>
      <ScrollView contentContainerClassName="gap-4 px-4 pb-6 pt-3">
        <BackHeader title="Transaction details" />

        <View className="items-center gap-2 rounded-3xl border border-border bg-surface px-4 pb-5 pt-6">
          <View className={cn('h-16 w-16 items-center justify-center rounded-full', s.ring)}>
            <s.icon size={30} color={s.color} strokeWidth={2.6} />
          </View>
          <Text className="mt-1 text-center font-sans-bold text-base text-ink">{headline(t)}</Text>
          <Text className={cn('font-sans-extrabold text-[38px] leading-[46px]', t.amount > 0n ? 'text-success' : 'text-ink')} accessibilityLabel={`Amount ${formatUsd(t.amount, { sign: true })}`}>
            {formatUsd(t.amount, { sign: true })}
          </Text>
          <View className="flex-row items-center gap-1.5">
            <look.icon size={14} color={colors.muted} />
            <Text className="font-sans text-[13px] text-muted" numberOfLines={1}>
              {title}
            </Text>
          </View>
          <View className={cn('mt-1 rounded-full px-3 py-1', s.ring)}>
            <Text className={cn('font-sans-bold text-xs', s.text)}>{s.label}</Text>
          </View>
        </View>

        <View className="rounded-3xl border border-border bg-surface px-4">
          {lines.map((l, i) => (
            <Row key={l.label} label={l.label} value={l.value} strong={l.strong} tone={l.tone} divider={i < lines.length - 1} />
          ))}
        </View>

        <View className="rounded-3xl border border-border bg-surface px-4 py-1">
          {t.ref ? <CopyRow label={isWithdrawal ? 'Payout reference' : 'Transaction reference'} value={t.ref} mono /> : null}
          <CopyRow label="Transaction ID" value={t.id.toUpperCase()} mono divider={false} />
        </View>

        {t.status === 'pending' && isDeposit ? (
          <NoticeBox tone="warning" title="Deposits are confirmed in less than 30 minutes after our team checks your payment." />
        ) : null}
        {(t.status === 'pending' || t.status === 'approved') && isWithdrawal ? (
          <NoticeBox tone="warning" title="Withdrawals are reviewed and sent within 24 hours. You’ll get a notification with the reference." />
        ) : null}
        {t.status === 'rejected' && isWithdrawal ? (
          <NoticeBox tone="info" title="The full amount is back in your wallet." />
        ) : null}

        <DevAdminBox tx={t} />
      </ScrollView>

      <View className="flex-row gap-3 border-t border-border px-4 py-3">
        <Button label="Share" icon={Share2} variant="secondary" className="flex-1" onPress={share} />
        <Button label="Done" className="flex-1" onPress={() => (fresh ? router.replace('/') : router.back())} />
      </View>
    </>
  );
}

/**
 * TEST MODE ONLY: plays the admin so deposits and withdrawals can be tried before the admin
 * panel exists. Renders nothing in a release build.
 */
function DevAdminBox({ tx }: { tx: Tx }) {
  const act = useDevAdminAction();
  const open = tx.status === 'pending' || (tx.kind === 'withdrawal' && tx.status === 'approved');
  if (!__DEV__ || !open || (tx.kind !== 'deposit' && tx.kind !== 'withdrawal')) return null;
  const run = (action: 'approve' | 'reject' | 'pay') => act.mutate({ id: tx.id, action });

  return (
    <View className="gap-3 rounded-2xl border border-dashed border-violet/50 bg-violet/10 p-4">
      <View className="flex-row items-center gap-2">
        <FlaskConical size={16} color={colors.violet} />
        <Text className="font-sans-bold text-[11px] uppercase tracking-widest text-violet">Test mode · act as admin</Text>
      </View>
      <View className="flex-row gap-2">
        {tx.kind === 'deposit' ? (
          <Button label="Approve" size="sm" className="flex-1" loading={act.isPending} onPress={() => run('approve')} />
        ) : (
          <Button label="Mark paid" size="sm" className="flex-1" loading={act.isPending} onPress={() => run('pay')} />
        )}
        <Button label="Reject" size="sm" variant="danger" className="flex-1" disabled={act.isPending} onPress={() => run('reject')} />
      </View>
    </View>
  );
}
