import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { FlaskConical } from 'lucide-react-native';

import { Button } from '@/components/ui';
import type { Tx } from '@/lib/api';
import { useDevAdminAction } from '@/lib/api/hooks';
import { formatUsd } from '@/lib/money';
import { colors } from '@/lib/theme';

/**
 * TEST MODE ONLY: accept pending deposits from the Wallet, playing the admin, until the admin
 * panel exists. Approving credits the wallet exactly like the real admin approval will.
 * Renders nothing in a release build.
 */
export function DevPendingDeposits({ history }: { history: Tx[] }) {
  const router = useRouter();
  const act = useDevAdminAction();
  const pending = history.filter((t) => t.kind === 'deposit' && t.status === 'pending');
  if (!__DEV__ || pending.length === 0) return null;

  const total = pending.reduce((sum, t) => sum + t.amount, 0n);
  const approveAll = async () => {
    for (const t of pending) await act.mutateAsync({ id: t.id, action: 'approve' });
  };

  return (
    <View className="gap-3 rounded-2xl border border-dashed border-violet/50 bg-violet/10 p-4">
      <View className="flex-row items-center gap-2">
        <FlaskConical size={16} color={colors.violet} />
        <Text className="font-sans-bold text-[11px] uppercase tracking-widest text-violet">Test mode · act as admin</Text>
      </View>
      <Text className="font-sans text-[13px] text-ink">
        {pending.length === 1
          ? `1 deposit is waiting for approval (${formatUsd(total)}).`
          : `${pending.length} deposits are waiting for approval (${formatUsd(total)}).`}
      </Text>
      {pending.map((t) => (
        <View key={t.id} className="flex-row items-center gap-3 rounded-xl border border-border bg-bg px-3 py-2">
          <View className="flex-1">
            <Text className="font-sans-bold text-[13px] text-ink">{`${formatUsd(t.amount)} · ${t.method ?? 'Deposit'}`}</Text>
            <Text className="font-mono text-[11px] text-muted">{`Ref ${t.ref ?? '—'}`}</Text>
          </View>
          <Button label="Approve" size="sm" disabled={act.isPending} onPress={() => act.mutate({ id: t.id, action: 'approve' })} />
          <Button label="Details" size="sm" variant="secondary" onPress={() => router.push({ pathname: '/tx/[id]', params: { id: t.id } })} />
        </View>
      ))}
      {pending.length > 1 ? <Button label="Approve all" fullWidth loading={act.isPending} onPress={() => void approveAll()} /> : null}
    </View>
  );
}
