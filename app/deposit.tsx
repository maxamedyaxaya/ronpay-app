import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Upload, X } from 'lucide-react-native';

import { BackHeader, Button, CopyRow, Input, NoticeBox, QueryState, Select } from '@/components/ui';
import { isApiError, type DepositAccounts } from '@/lib/api';
import { useConfig, useIdempotencyKey, useSubmitDeposit } from '@/lib/api/hooks';
import { formatUsd, parseUsd } from '@/lib/money';
import { colors } from '@/lib/theme';
import { format } from '@/lib/format';

/** One list for every method: `mobile:zaad`, `bank:salaam`, … */
type MethodKey = `mobile:${string}` | `bank:${string}`;

// Design reference: docs/RoonPay-UI-Design-v1.1.pdf, page 13 (middle). Rules: CLAUDE.md §4.3.
// The deposit stays pending until an admin approves it.
export default function DepositScreen() {
  const config = useConfig();
  return (
    <SafeAreaView className="flex-1 bg-bg" edges={['top', 'bottom']}>
      <QueryState query={config}>{(c) => <DepositBody accounts={c.depositAccounts} />}</QueryState>
    </SafeAreaView>
  );
}

function DepositBody({ accounts }: { accounts: DepositAccounts }) {
  const router = useRouter();
  const submitDeposit = useSubmitDeposit();
  const key = useIdempotencyKey();

  const [method, setMethod] = useState<MethodKey>(`mobile:${accounts.mobile[0].key}`);
  const [amount, setAmount] = useState('');
  const [payer, setPayer] = useState('');
  const [reference, setReference] = useState('');
  const [receipt, setReceipt] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ amount?: string; payer?: string; reference?: string }>({});
  const [sent, setSent] = useState<{ amount: bigint; method: string } | null>(null);

  const [kindPart, keyPart] = method.split(':');
  const kind = kindPart === 'bank' ? 'bank' : 'mobile';
  const m = accounts.mobile.find((x) => x.key === keyPart) ?? accounts.mobile[0];
  const b = accounts.banks.find((x) => x.key === keyPart) ?? accounts.banks[0];
  const bankName = (key: string, name: string) => (key === 'other' ? 'Other bank' : name);
  const methodName = kind === 'mobile' ? m.name : bankName(b.key, b.name);

  async function pickReceipt() {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
    if (!res.canceled && res.assets[0]) setReceipt(res.assets[0].uri);
  }

  function submit() {
    const units = parseUsd(amount);
    const next = {
      amount: units ? undefined : 'Enter an amount, for example 25.00',
      payer: payer.trim() ? undefined : 'Enter the number or name you paid from',
      reference: reference.trim() ? undefined : 'Enter the transaction reference',
    };
    setErrors(next);
    if (!units || next.payer || next.reference) return;
    submitDeposit.mutate(
      { req: { method, amount: units, payer, reference, receiptUri: receipt ?? undefined }, key: key.get() },
      {
        onSuccess: () => {
          key.renew();
          setSent({ amount: units, method: methodName });
        },
        onError: (e) => {
          key.renew();
          if (isApiError(e) && e.code === 'DUPLICATE_REFERENCE') setErrors({ reference: 'This reference was already sent. Check your wallet history.' });
        },
      },
    );
  }

  if (sent) {
    return (
      <>
        <View className="flex-1 gap-4 px-4 pt-3">
          <BackHeader title="Deposit" />
          <NoticeBox
            tone="success"
            title="Deposit sent for review"
            body={format('{amount} by {method} is pending. We will notify you when it is approved.', { amount: formatUsd(sent.amount), method: sent.method })}
          />
        </View>
        <View className="border-t border-border px-4 py-3">
          <Button label="Back to Home" fullWidth onPress={() => router.replace('/')} />
        </View>
      </>
    );
  }

  return (
    <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerClassName="gap-4 px-4 pb-6 pt-3" keyboardShouldPersistTaps="handled">
          <BackHeader title="Deposit" />

          <Select<MethodKey>
            label="Payment method"
            value={method}
            onChange={setMethod}
            options={[
              ...accounts.mobile.map((x) => ({ key: `mobile:${x.key}` as MethodKey, label: x.name, badge: x.name.slice(0, 1), group: 'Mobile money' })),
              ...accounts.banks.map((x) => ({ key: `bank:${x.key}` as MethodKey, label: bankName(x.key, x.name), badge: x.short, group: 'Bank transfer' })),
            ]}
          />

          <View className="rounded-2xl border border-border bg-surface px-4 pb-1 pt-3">
            <Text className="font-sans-bold text-[11px] uppercase tracking-widest text-blue">
              {kind === 'mobile' ? 'Send to this number' : 'Transfer to this account'}
            </Text>
            {kind === 'mobile' ? (
              <>
                <CopyRow label="Merchant number" value={m.merchant} mono />
                <CopyRow label="Name" value={m.merchantName} divider={false} />
              </>
            ) : (
              <>
                <View className="border-b border-border py-2.5">
                  <Text className="font-sans text-[11px] text-muted">Bank</Text>
                  <Text className="font-sans-bold text-[15px] text-ink">{bankName(b.key, b.name)}</Text>
                </View>
                <CopyRow label="Account name" value={b.accountName} />
                <CopyRow label="Account number" value={b.accountNumber} mono />
                <View className="py-2.5">
                  <Text className="font-sans text-[11px] text-muted">Branch</Text>
                  <Text className="font-sans-bold text-[15px] text-ink">{b.branch}</Text>
                </View>
              </>
            )}
          </View>

          <View className="flex-row gap-3">
            <Input
              className="flex-1"
              label="Amount (USD)"
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              placeholder="25.00"
              error={errors.amount}
            />
            <Input
              className="flex-1"
              label={kind === 'mobile' ? 'Your phone number' : 'Your name on the account'}
              value={payer}
              onChangeText={setPayer}
              keyboardType={kind === 'mobile' ? 'phone-pad' : 'default'}
              placeholder={kind === 'mobile' ? '063 000 0000' : 'e.g. Maxamed Yaxaye'}
              error={errors.payer}
            />
          </View>
          <Input
            label="Transaction reference"
            value={reference}
            onChangeText={setReference}
            mono
            autoCapitalize="characters"
            placeholder={kind === 'mobile' ? 'From your payment SMS' : 'Bank transfer reference'}
            error={errors.reference}
          />

          {receipt ? (
            <View className="flex-row items-center gap-3 rounded-2xl border border-border bg-surface p-2.5">
              <Image source={{ uri: receipt }} className="h-12 w-12 rounded-xl" accessibilityIgnoresInvertColors />
              <Pressable onPress={pickReceipt} accessibilityRole="button" className="min-h-touch flex-1 justify-center">
                <Text className="font-sans-semibold text-[13px] text-ink">Receipt attached · tap to change</Text>
              </Pressable>
              <Pressable
                onPress={() => setReceipt(null)}
                accessibilityRole="button"
                accessibilityLabel="Remove receipt"
                className="min-h-touch min-w-touch items-center justify-center"
              >
                <X size={18} color={colors.muted} />
              </Pressable>
            </View>
          ) : (
            <Pressable
              onPress={pickReceipt}
              accessibilityRole="button"
              className="min-h-touch flex-row items-center justify-center gap-2 rounded-2xl border border-dashed border-border py-3.5 active:opacity-80"
            >
              <Upload size={16} color={colors.muted} />
              <Text className="font-sans-semibold text-[13px] text-muted">Attach receipt (optional)</Text>
            </Pressable>
          )}

          {/* Admin-editable setting in the real app (CLAUDE.md §4.3). */}
          <NoticeBox tone="warning" title="Deposits are confirmed in less than 30 minutes after our team checks your payment." />
          {submitDeposit.isError && !(isApiError(submitDeposit.error) && submitDeposit.error.code === 'DUPLICATE_REFERENCE') ? (
            <NoticeBox tone="danger" title="Something went wrong. Please try again." />
          ) : null}
        </ScrollView>

        <View className="border-t border-border px-4 py-3">
          <Button label="I have sent the money" fullWidth loading={submitDeposit.isPending} onPress={submit} />
        </View>
    </KeyboardAvoidingView>
  );
}
