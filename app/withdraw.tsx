import { useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ChevronRight, Clock, Lock, Pencil } from 'lucide-react-native';

import { BackHeader, Button, Input, NoticeBox, PausedScreen, QueryState } from '@/components/ui';
import { isApiError, type Config, type Profile } from '@/lib/api';
import { both, useConfig, useIdempotencyKey, useProfile, useRequestWithdrawal, useWallet } from '@/lib/api/hooks';
import { cn } from '@/lib/cn';
import { timeOf } from '@/lib/dates';
import { floorToCents, formatPercent, formatUsd, parseUsd, usd, withdrawFee } from '@/lib/money';
import { colors } from '@/lib/theme';
import { format } from '@/lib/format';

// Design reference: docs/RoonPay-UI-Design-v1.1.pdf, page 13 (right). Rules: CLAUDE.md §4.7
// (minimum, daily limit, commission, amount locked, PIN required). The checks here only help the
// member; the API checks everything again.
export default function WithdrawScreen() {
  const wallet = useWallet();
  const config = useConfig();
  const profile = useProfile();
  return (
    <SafeAreaView className="flex-1 bg-bg" edges={['top', 'bottom']}>
      <QueryState query={both(both(wallet, config), profile)}>
        {([[w, c], p]) =>
          // Paused by the admin (Settings): no form, only Contact admin.
          c.features.withdrawals === false ? (
            <PausedScreen title="Withdraw" what="Withdrawals" whatsapp={c.settings.supportWhatsApp} />
          ) : (
            <WithdrawBody available={w.available} config={c} profile={p} />
          )
        }
      </QueryState>
    </SafeAreaView>
  );
}

function WithdrawBody({ available, config, profile }: { available: bigint; config: Config; profile: Profile }) {
  const router = useRouter();
  const { minimum, dailyLimit, feePercent } = config.withdraw;
  const { withdrawMethod: method, withdrawNumber: number } = profile;
  const request = useRequestWithdrawal();
  const key = useIdempotencyKey();

  const [text, setText] = useState(formatUsd(minimum).slice(1));
  const [step, setStep] = useState<'amount' | 'pin'>('amount');
  const [focused, setFocused] = useState(false);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [pinError, setPinError] = useState<string | undefined>();

  const amount = parseUsd(text);
  // Same rounding as the API (down to whole cents); the API's numbers are the ones that count.
  const fee = amount ? withdrawFee(amount, feePercent) : null;
  const receive = amount && fee !== null ? amount - fee : null;
  // Amounts are typed in cents, so Max is cut down to whole cents too.
  const max = floorToCents(available < dailyLimit ? available : dailyLimit);

  // Quick picks: the minimum, two whole dollars above it (if affordable), and Max.
  const picks = [minimum, minimum + usd(1), minimum + usd(2)].filter((p) => p <= max);

  function check(): string | undefined {
    if (!amount) return 'Enter an amount, for example 10.00';
    if (amount < minimum) return format('The minimum withdrawal is {amount}.', { amount: formatUsd(minimum) });
    if (amount > available) return format('You can withdraw at most {amount}.', { amount: formatUsd(available) });
    if (amount > dailyLimit) return format('This is above your daily limit of {amount}.', { amount: formatUsd(dailyLimit) });
    return undefined;
  }

  function next() {
    const e = check();
    setError(e);
    if (!e) setStep('pin');
  }

  function send() {
    if (!/^\d{4}$/.test(pin)) {
      setPinError('Enter your 4-digit PIN.');
      return;
    }
    setPinError(undefined);
    if (!amount) return;
    request.mutate(
      { req: { amount, pin }, key: key.get() },
      {
        onSuccess: ({ id }) => {
          key.renew();
          // The receipt, like a payment app shows after sending.
          router.replace({ pathname: '/tx/[id]', params: { id, fresh: '1' } });
        },
        onError: (e) => {
          // A refused request is final for this key; a new try gets a new key.
          key.renew();
          if (!isApiError(e)) return setPinError('Something went wrong. Please try again.');
          switch (e.code) {
            case 'WRONG_PIN':
              setPin('');
              return setPinError(format('Wrong PIN. {left} tries left.', { left: String(e.details.left ?? '') }));
            case 'PIN_LOCKED':
              setPin('');
              return setPinError(
                format('Too many wrong PINs. Try again after {time}, or reset your PIN in Profile.', { time: timeOf(String(e.details.until)) }),
              );
            case 'EMAIL_NOT_CONFIRMED':
              return setPinError('Confirm your email first');
            case 'METHOD_OFF':
              return setPinError(format('Withdrawals to {method} are not available now. Change your withdrawal number in Profile.', { method: String(e.details.method ?? 'this method') }));
            case 'BELOW_MINIMUM':
              setStep('amount');
              return setError(format('The minimum withdrawal is {amount}.', { amount: formatUsd(minimum) }));
            case 'ABOVE_DAILY_LIMIT':
              setStep('amount');
              return setError(format('You can withdraw up to {amount} more today.', { amount: formatUsd((e.details.left as bigint) ?? 0n) }));
            case 'INSUFFICIENT_BALANCE':
              setStep('amount');
              return setError(format('You can withdraw at most {amount}.', { amount: formatUsd(available) }));
            default:
              return setPinError('Something went wrong. Please try again.');
          }
        },
      },
    );
  }

  if (!profile.emailConfirmed) {
    return (
      <View className="flex-1 gap-4 px-4 pt-3">
        <BackHeader title="Withdraw" />
        <NoticeBox tone="warning" title="Confirm your email first" body="For your safety, withdrawals open after you confirm your email address. Check your inbox for the 6-digit code." />
        <Button label="Confirm email" fullWidth onPress={() => router.push('/confirm-email')} />
      </View>
    );
  }

  if (!method || !number) {
    return (
      <View className="flex-1 gap-4 px-4 pt-3">
        <BackHeader title="Withdraw" />
        <NoticeBox tone="warning" title="Add a withdrawal number" body="Tell us which mobile money number your withdrawals should go to." />
        <Button label="Add withdrawal number" fullWidth onPress={() => router.push('/account/withdraw-number')} />
      </View>
    );
  }

  if (!profile.hasPin) {
    return (
      <View className="flex-1 gap-4 px-4 pt-3">
        <BackHeader title="Withdraw" />
        <NoticeBox tone="warning" title="Set your transaction PIN" body="Every withdrawal is confirmed with a 4-digit PIN. Set yours first." />
        <Button label="Set PIN" fullWidth onPress={() => router.push('/account/pin')} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerClassName="gap-4 px-4 pb-6 pt-3" keyboardShouldPersistTaps="handled">
          <BackHeader title="Withdraw" />

          <View className={cn('rounded-3xl border bg-surface p-4', error ? 'border-danger' : 'border-border')}>
            <Text className="font-sans-semibold text-xs text-muted">Enter amount</Text>
            {/* A real text field (border, pencil, cursor) so it's clear any amount can be typed. */}
            <Pressable
              onPress={() => input.current?.focus()}
              disabled={step !== 'amount'}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              className={cn(
                'mt-2 flex-row items-center rounded-2xl border-2 bg-bg px-4',
                error ? 'border-danger' : focused ? 'border-primary' : 'border-border',
              )}
            >
              <Text className="font-sans-extrabold text-[36px] text-muted">$</Text>
              <TextInput
                ref={input}
                value={text}
                onChangeText={(t) => {
                  setText(t.replace(/[^0-9.]/g, ''));
                  setError(undefined);
                }}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                selectTextOnFocus
                keyboardType="decimal-pad"
                accessibilityLabel="Amount in USD. Type any amount."
                editable={step === 'amount'}
                cursorColor={colors.primary}
                selectionColor={colors.primary}
                className="flex-1 py-2 pl-1 font-sans-extrabold text-[36px] text-ink"
                placeholder="0.00"
                placeholderTextColor={colors.muted}
              />
              {step === 'amount' ? (
                <View className="h-10 w-10 items-center justify-center rounded-xl bg-primary/15">
                  <Pencil size={18} color={colors.blue} />
                </View>
              ) : null}
            </Pressable>
            {step === 'amount' ? (
              <Text className="mt-1.5 font-sans text-[11px] text-muted">Tap the box to type any amount, or pick one below.</Text>
            ) : null}
            <View className="mt-2 flex-row justify-between">
              <Text className="font-sans text-[11px] text-muted">{format('Min {amount}', { amount: formatUsd(minimum) })}</Text>
              <Text className="font-sans text-[11px] text-muted">{format('Available {amount}', { amount: formatUsd(available) })}</Text>
            </View>
            {step === 'amount' && (
              <>
              <Text className="mt-3 font-sans-semibold text-[11px] text-muted">Quick amounts</Text>
              <View className="mt-1.5 flex-row gap-2 rounded-2xl border border-border bg-bg p-1">
                {[...picks.map((p) => ({ key: String(p), label: formatUsd(p, { whole: true }), value: p })), { key: 'max', label: 'Max', value: max }].map(
                  (q) => {
                    const active = amount === q.value;
                    return (
                      <Pressable
                        key={q.key}
                        onPress={() => {
                          setText(formatUsd(q.value).slice(1).replace(/,/g, ''));
                          setError(undefined);
                        }}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        className={cn('min-h-touch flex-1 items-center justify-center rounded-xl', active && 'border border-primary bg-primary/15')}
                      >
                        <Text className={cn('font-sans-bold text-[13px]', active ? 'text-ink' : 'text-muted')}>{q.label}</Text>
                      </Pressable>
                    );
                  },
                )}
              </View>
              </>
            )}
            {error ? (
              <Text className="mt-2 text-center font-sans-medium text-xs text-danger" accessibilityLiveRegion="polite">
                {error}
              </Text>
            ) : null}
          </View>

          <View className="gap-2">
            <Text className="px-1 font-sans-semibold text-xs text-muted">Send to</Text>
            {/* Changing the number happens in Profile → Withdrawal number. */}
            <Pressable
              onPress={() => router.push('/account/withdraw-number')}
              accessibilityRole="button"
              className="min-h-touch flex-row items-center gap-3 rounded-2xl border border-border bg-surface p-3.5"
            >
              <View className="h-9 w-9 items-center justify-center rounded-xl bg-success/20">
                <Text className="font-sans-extrabold text-sm text-success">{method.slice(0, 1)}</Text>
              </View>
              <View className="flex-1">
                <Text className="font-sans-bold text-[15px] text-ink">{`${method} · ${number}`}</Text>
                <Text className="font-sans text-xs text-muted">Default withdrawal number</Text>
              </View>
              <ChevronRight size={18} color={colors.muted} />
            </Pressable>
          </View>

          <View className="rounded-2xl border border-border bg-surface px-4 py-2">
            <View className="flex-row justify-between py-1.5">
              <Text className="font-sans text-[13px] text-muted">Amount</Text>
              <Text className="font-sans-bold text-[13px] text-ink">{amount ? formatUsd(amount) : '—'}</Text>
            </View>
            {/* Commission: admin % of the amount (CLAUDE.md §4.7). The member receives the rest. */}
            <View className="flex-row justify-between py-1.5">
              <Text className="font-sans text-[13px] text-muted">{format('Commission ({percent})', { percent: formatPercent(feePercent) })}</Text>
              <Text className="font-sans-bold text-[13px] text-danger">{fee !== null ? `-${formatUsd(fee)}` : '—'}</Text>
            </View>
            <View className="my-1 h-px bg-border" />
            <View className="flex-row justify-between py-1.5">
              <Text className="font-sans-bold text-[13px] text-ink">You receive</Text>
              <Text className="font-sans-bold text-base text-success">{receive !== null ? formatUsd(receive) : '—'}</Text>
            </View>
          </View>

          <View className="gap-1.5 px-1">
            <View className="flex-row items-center gap-2">
              <Clock size={13} color={colors.muted} />
              <Text className="font-sans text-xs text-muted">
                {format('Minimum {min} · daily limit {limit}', { min: formatUsd(minimum), limit: formatUsd(dailyLimit) })}
              </Text>
            </View>
            <View className="flex-row items-center gap-2">
              <Lock size={13} color={colors.muted} />
              <Text className="font-sans text-xs text-muted">Amount is locked until paid or rejected</Text>
            </View>
          </View>

          {/* Admin-editable setting in the real app (CLAUDE.md §4.7). */}
          <NoticeBox tone="warning" title={config.notes.withdraw} />

          {step === 'pin' && (
            <Input
              label="Transaction PIN"
              hint="Enter your 4-digit PIN to confirm."
              error={pinError}
              value={pin}
              onChangeText={(t) => setPin(t.replace(/\D/g, '').slice(0, 4))}
              keyboardType="number-pad"
              password
              mono
              autoFocus
              maxLength={4}
            />
          )}
        </ScrollView>

        <View className="border-t border-border px-4 py-3">
          {step === 'amount' ? (
            <Button label="Confirm with PIN" icon={Lock} fullWidth onPress={next} />
          ) : (
            <Button label="Send request" icon={Lock} fullWidth loading={request.isPending} onPress={send} />
          )}
        </View>
    </KeyboardAvoidingView>
  );
}
