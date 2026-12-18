import { useRouter } from 'expo-router';
import { ArrowUpRight, Gift, Hexagon, Link2, Plus, SlidersHorizontal, UserPlus, type LucideIcon } from 'lucide-react-native';

import { ActivityRow, type ActivityRowProps, type ActivityTone } from '@/components/ui';
import type { Tx, TxKind, TxStatus } from '@/lib/api';
import { relativeDate } from '@/lib/dates';
import { formatUsd } from '@/lib/money';
import { format } from '@/lib/format';
import { TIER_NAMES } from '@/lib/labels';

export const txLook: Record<TxKind, { icon: LucideIcon; tone: ActivityTone }> = {
  invite: { icon: UserPlus, tone: 'blue' },
  link: { icon: Link2, tone: 'success' },
  daily: { icon: Gift, tone: 'gold' },
  purchase: { icon: Hexagon, tone: 'violet' },
  deposit: { icon: Plus, tone: 'success' },
  withdrawal: { icon: ArrowUpRight, tone: 'violet' },
  adjustment: { icon: SlidersHorizontal, tone: 'blue' },
};

export const txStatusTone: Record<TxStatus, NonNullable<ActivityRowProps['statusTone']>> = {
  credited: 'success',
  approved: 'success',
  paid: 'success',
  pending: 'gold',
  rejected: 'danger',
};

/** Title and subtitle of one history line (also used by the Wallet search). */
export function useTxText() {
  return (t: Tx) => {
    const tier = t.tier ? TIER_NAMES[t.tier] : '';
    const when = relativeDate(t.at);
    switch (t.kind) {
      case 'invite':
        if ((t.level ?? 1) > 1)
          return { title: format('Level {level} invite reward · {name}', { level: t.level ?? 2, name: t.name ?? '' }), subtitle: format('Your team grew · {when}', { when }) };
        return { title: format('Invite reward · {name}', { name: t.name ?? '' }), subtitle: format('Bought a package · {when}', { when }) };
      case 'link':
        return { title: format('Package link reward · {name}', { name: t.name ?? '' }), subtitle: format('{tier} sale · {when}', { tier, when }) };
      case 'daily':
        return { title: 'Daily reward', subtitle: format('Day {day} of 7 · {when}', { day: t.day ?? 1, when }) };
      case 'purchase':
        return { title: format('{tier} package', { tier }), subtitle: format('Paid from wallet · {when}', { when }) };
      case 'deposit':
        return {
          title: format('Deposit · {method}', { method: t.method ?? '' }),
          subtitle: format('Ref {ref} · {when}', { ref: t.ref ?? '', when }),
        };
      case 'withdrawal':
        return {
          title: format('Withdrawal · {method}', { method: t.method ?? '' }),
          subtitle: t.ref
            ? format('{number} · Ref {ref} · {when}', { number: t.number ?? '', ref: t.ref, when })
            : format('{number} · {when}', { number: t.number ?? '', when }),
        };
      case 'adjustment':
        return { title: 'Balance adjustment', subtitle: t.name ? format('{reason} · {when}', { reason: t.name, when }) : when };
    }
  };
}

export type TxRowProps = { tx: Tx; title: string; subtitle: string; divider?: boolean };

/** Every line opens its receipt (app/tx/[id].tsx). */
export function TxRow({ tx, title, subtitle, divider }: TxRowProps) {
  const router = useRouter();
  const statusLabel: Record<TxStatus, string> = {
    credited: 'Credited',
    approved: 'Approved',
    paid: 'Paid',
    pending: 'Pending',
    rejected: 'Rejected',
  };
  return (
    <ActivityRow
      icon={txLook[tx.kind].icon}
      tone={txLook[tx.kind].tone}
      title={title}
      subtitle={subtitle}
      amount={formatUsd(tx.amount, { sign: true })}
      direction={tx.amount > 0n ? 'in' : 'out'}
      status={tx.kind === 'purchase' ? undefined : statusLabel[tx.status]}
      statusTone={txStatusTone[tx.status]}
      divider={divider}
      onPress={() => router.push({ pathname: '/tx/[id]', params: { id: tx.id } })}
    />
  );
}
