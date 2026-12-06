import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Check, Gift, Lock, Plus, WalletCards } from 'lucide-react-native';

import { BackHeader, Button, HexBadge, Input, NoticeBox, QueryState } from '@/components/ui';
import { authApi, isApiError, type Config } from '@/lib/api';
import { both, useBuyPackage, useConfig, useIdempotencyKey, useWallet } from '@/lib/api/hooks';
import { cn } from '@/lib/cn';
import { formatUsd, percentOf } from '@/lib/money';
import { colors, TIERS, type TierKey } from '@/lib/theme';
import { format } from '@/lib/format';
import { TIER_NAMES } from '@/lib/labels';
import { cleanInviteCode, INVITE_CODE_PATTERN } from '@/lib/invite';

/** Message for a code that can't be used at checkout (undefined = not a code error). */
function codeErrorText(e: unknown, tier: TierKey): string | undefined {
  if (!isApiError(e)) return undefined;
  if (e.code === 'CODE_REQUIRED') return 'Enter a member code to buy a package.';
  if (e.code === 'INVITE_NOT_FOUND') return 'No member has this code. Check it and try again.';
  if (e.code === 'SELF_INVITE') return 'This is your own code. You can’t use it on your own purchase.';
  if (e.code === 'NO_FREE_SLOTS')
    return format('{name} has no {tier} package with free slots. Ask another member for their code.', { name: String(e.details.name ?? 'This member'), tier: TIER_NAMES[tier] });
  return undefined;
}

function Line({ label, value, strong, tone }: { label: string; value: string; strong?: boolean; tone?: 'danger' | 'success' }) {
  return (
    <View className="flex-row items-center justify-between py-1.5">
      <Text className={cn('text-[13px]', strong ? 'font-sans-bold text-ink' : 'font-sans text-muted')}>{label}</Text>
      <Text
        className={cn(
          'font-sans-bold',
          strong ? 'text-base' : 'text-[13px]',
          tone === 'danger' ? 'text-danger' : tone === 'success' ? 'text-success' : 'text-ink',
        )}
      >
        {value}
      </Text>
    </View>
  );
}

// Design reference: docs/RoonPay-UI-Design-v1.1.pdf, page 10 (middle and right).
// Packages are paid only from the wallet (CLAUDE.md §4.4).
export default function CheckoutScreen() {
  const params = useLocalSearchParams<{ tier?: string }>();
  const tier: TierKey = TIERS.includes(params.tier as TierKey) ? (params.tier as TierKey) : 'bronze';
  const config = useConfig();
  const wallet = useWallet();
  return (
    <SafeAreaView className="flex-1 bg-bg" edges={['top', 'bottom']}>
      <QueryState query={both(config, wallet)}>{([c, w]) => <CheckoutBody tier={tier} config={c} balance={w.available} />}</QueryState>
    </SafeAreaView>
  );
}

function CheckoutBody({ tier, config, balance: liveBalance }: { tier: TierKey; config: Config; balance: bigint }) {
  const router = useRouter();
  const pkg = config.catalog.find((p) => p.tier === tier) ?? config.catalog[0];
  // The new link gets this tier's current reward % and slots (§4.5.2).
  const { rewardPercent: percent, slots } = pkg;
  const buy = useBuyPackage();
  const key = useIdempotencyKey();
  const paid = buy.isSuccess;

  // Required code of another member: the purchase then works like their package link (CLAUDE.md §4.5.2).
  // The admin's house code is also accepted; it pays no reward.
  const [code, setCode] = useState('');
  const codeComplete = INVITE_CODE_PATTERN.test(code);
  const owner = useQuery({
    queryKey: ['codeOwner', code, tier],
    queryFn: () => authApi.getCodeOwner(code, tier),
    enabled: codeComplete && !paid,
    retry: false,
    staleTime: 0,
  });
  const codeError = code && !codeComplete ? undefined : codeComplete ? codeErrorText(owner.error, tier) ?? codeErrorText(buy.error, tier) : undefined;
  // A code is required, and it must be checked and usable before paying.
  const codeBlocks = !(codeComplete && owner.data);
  const linkReward = formatUsd(percentOf(pkg.price, percent));

  // After paying, keep showing the balance from the moment of payment so the lines still add up.
  const [paidFrom, setPaidFrom] = useState<bigint | null>(null);
  const balance = paid && paidFrom !== null ? paidFrom : liveBalance;
  const enough = balance >= pkg.price;
  const missing = enough ? 0n : pkg.price - balance;
  // Progress = how much of the price the balance covers, in whole percent (bigint math).
  const covered = Number(enough ? 100n : (balance * 100n) / pkg.price);
  const price = formatUsd(pkg.price);

  const serverMissing =
    isApiError(buy.error) && buy.error.code === 'INSUFFICIENT_BALANCE' ? (buy.error.details.missing as bigint) : null;
  const otherError = buy.isError && serverMissing === null && !codeErrorText(buy.error, tier);

  return (
    <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerClassName="gap-4 px-4 pb-6 pt-3" keyboardShouldPersistTaps="handled">
        <BackHeader title="Checkout" />

        <View className="flex-row items-center gap-3 rounded-2xl border border-border bg-surface p-4">
          <HexBadge tier={tier} size={44} />
          <View className="flex-1">
            <Text className="font-sans-bold text-base text-ink">{format('{name} package', { name: TIER_NAMES[tier] })}</Text>
            <Text className="font-sans text-xs text-muted">
              {format('{slots} link slots · earn {amount} per referral', { slots, amount: linkReward })}
            </Text>
          </View>
          <Text className="font-sans-extrabold text-xl text-ink">{formatUsd(pkg.price, { whole: true })}</Text>
        </View>

        <View className="rounded-2xl border border-border bg-surface p-4">
          <View className="mb-3 flex-row items-center gap-3">
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-blue/15">
              <WalletCards size={18} color={colors.blue} />
            </View>
            <View className="flex-1">
              <Text className="font-sans-bold text-[15px] text-ink">Pay from wallet</Text>
              <Text className="font-sans text-xs text-muted">Packages are paid from your RoomPay balance</Text>
            </View>
          </View>
          <Line label="Wallet balance" value={formatUsd(balance)} />
          <Line label="Package price" value={`-${price}`} />
          <View className="my-1.5 h-px bg-border" />
          {enough ? (
            <Line label="Balance after" value={formatUsd(balance - pkg.price)} strong tone="success" />
          ) : (
            <Line label="Missing" value={formatUsd(missing)} strong tone="danger" />
          )}
          <View className="mt-3 h-2 overflow-hidden rounded-full bg-border">
            {/* Width is a runtime percentage. */}
            <View className={cn('h-full rounded-full', enough ? 'bg-success' : 'bg-gold')} style={{ width: `${covered}%` }} />
          </View>
        </View>

        {!paid ? (
          <View className="gap-3">
            <Input
              label="Member code"
              icon={Gift}
              mono
              value={code}
              onChangeText={(v) => {
                setCode(cleanInviteCode(v));
                if (buy.isError) buy.reset();
              }}
              placeholder="e.g. K7Q2MX"
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={6}
              hint={code ? (codeComplete ? undefined : 'Codes have 6 letters and numbers') : 'Required. Ask the member who invited you, or message support on WhatsApp for a code.'}
              error={codeError}
            />
            {owner.data?.house && codeComplete && !codeError ? (
              <View
                className="flex-row items-center gap-3 rounded-2xl border border-success/30 bg-success/10 p-3.5"
                accessible
                accessibilityLabel="RoomPay code. No member earns from this purchase."
              >
                <View className="h-10 w-10 items-center justify-center rounded-xl bg-border">
                  <Text className="font-sans-bold text-[13px] text-ink">RP</Text>
                </View>
                <View className="flex-1">
                  <Text className="font-sans-bold text-sm text-ink">RoomPay code</Text>
                  <Text className="font-sans text-xs text-muted">No member earns from this purchase</Text>
                </View>
                <Check size={18} color={colors.success} />
              </View>
            ) : owner.data && codeComplete && !codeError ? (
              <View
                className="flex-row items-center gap-3 rounded-2xl border border-success/30 bg-success/10 p-3.5"
                accessible
                accessibilityLabel={`${format('Buying through {name}', { name: owner.data.name })}. ${format('{first} earns {amount} from this purchase', { first: owner.data.name.split(' ')[0], amount: linkReward })}`}
              >
                <View className="h-10 w-10 items-center justify-center rounded-xl bg-border">
                  <Text className="font-sans-bold text-[13px] text-ink">{owner.data.initials}</Text>
                </View>
                <View className="flex-1">
                  <Text className="font-sans-bold text-sm text-ink">{format('Buying through {name}', { name: owner.data.name })}</Text>
                  <Text className="font-sans text-xs text-muted">
                    {format('{first} earns {amount} · {left} of {slots} slots left', {
                      first: owner.data.name.split(' ')[0],
                      amount: linkReward,
                      left: owner.data.slotsLeft,
                      slots,
                    })}
                  </Text>
                </View>
                <Check size={18} color={colors.success} />
              </View>
            ) : null}
          </View>
        ) : null}

        {paid ? (
          <NoticeBox
            tone="success"
            title={format('{name} is now active', { name: TIER_NAMES[tier] })}
            body={format('Your package link with {slots} slots is ready on the Team tab.', { slots })}
          />
        ) : !enough || serverMissing !== null ? (
          <NoticeBox
            tone="danger"
            title="Not enough balance"
            body={format('Deposit at least {amount} to buy this package.', { amount: formatUsd(serverMissing ?? missing) })}
          />
        ) : otherError ? (
          <NoticeBox
            tone="danger"
            title={
              isApiError(buy.error) && buy.error.code === 'PACKAGE_NOT_FULL'
                ? format('You already have an active {tier} package. Buy it again when its link is full.', { tier: TIER_NAMES[tier] })
                : 'Something went wrong. Please try again.'
            }
          />
        ) : null}
      </ScrollView>

      <View className="border-t border-border px-4 py-3">
        {paid ? (
          <Button label="Back to Home" fullWidth onPress={() => router.replace('/')} />
        ) : enough && serverMissing === null ? (
          <Button
            label={format('Pay {amount} from wallet', { amount: price })}
            icon={Lock}
            fullWidth
            loading={buy.isPending || (codeComplete && owner.isFetching)}
            disabled={codeBlocks && !owner.isFetching}
            onPress={() => {
              if (codeBlocks) return;
              setPaidFrom(liveBalance);
              buy.mutate({ tier, key: key.get(), code }, { onSuccess: key.renew, onError: key.renew });
            }}
          />
        ) : (
          <Button label="Make a deposit" icon={Plus} fullWidth onPress={() => router.push('/deposit')} />
        )}
      </View>
    </KeyboardAvoidingView>
  );
}
