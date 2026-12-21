import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { BackHeader, Button, CopyRow, Input, NoticeBox, PausedScreen, QueryState, Select } from '@/components/ui';
import { isApiError, type DepositAccounts } from '@/lib/api';
import { useConfig, useIdempotencyKey, useSubmitDeposit } from '@/lib/api/hooks';
import { format } from '@/lib/format';
import { formatUsd, parseUsd } from '@/lib/money';
import { phonePlaceholder } from '@/lib/labels';

/** One list for every method: `mobile:zaad`, `bank:salaam`, … */
type MethodKey = `mobile:${string}` | `bank:${string}`;

// Design reference: docs/RoonPay-UI-Design-v1.1.pdf, page 13 (middle). Rules: CLAUDE.md §4.3.
// The deposit stays pending until an admin approves it.
export default function DepositScreen() {
  const config = useConfig();
  return (
    <SafeAreaView className="flex-1 bg-bg" edges={['top', 'bottom']}>
      <QueryState query={config}>
        {(c) =>
          // Paused by the admin (Settings), or no account to pay to: no form, only Contact admin.
          c.features.deposits === false || c.depositAccounts.mobile.length + c.depositAccounts.banks.length === 0 ? (
            <PausedScreen title="Deposit" what="Deposits" whatsapp={c.settings.supportWhatsApp} />
          ) : (
            <DepositBody accounts={c.depositAccounts} minimum={c.deposit.minimum} note={c.notes.deposit} />
          )
        }
      </QueryState>
    </SafeAreaView>
  );
}

function DepositBody({ accounts, minimum, note }: { accounts: DepositAccounts; minimum: bigint; note: string }) {
  const router = useRouter();
  const submitDeposit = useSubmitDeposit();
  const key = useIdempotencyKey();

  // The admin can have only mobile money or only banks: start on the first method that exists.
  const methods: MethodKey[] = [...accounts.mobile.map((x) => `mobile:${x.key}` as const), ...accounts.banks.map((x) => `bank:${x.key}` as const)];
  const [chosen, setMethod] = useState<MethodKey>(methods[0]);
  const method = methods.includes(chosen) ? chosen : methods[0];
  const [amount, setAmount] = useState('');
  const [payer, setPayer] = useState('');
  const [payerAccount, setPayerAccount] = useState('');
  const [reference, setReference] = useState('');
  const [errors, setErrors] = useState<{ amount?: string; payer?: string; payerAccount?: string; reference?: string }>({});

  const [kindPart, keyPart] = method.split(':');
  const kind = kindPart === 'bank' ? 'bank' : 'mobile';
  const m = accounts.mobile.find((x) => x.key === keyPart) ?? accounts.mobile[0];
  const b = accounts.banks.find((x) => x.key === keyPart) ?? accounts.banks[0];
  const bankName = (key: string, name: string) => (key === 'other' ? 'Other bank' : name);

  function submit() {
    const units = parseUsd(amount);
    const next = {
      amount: !units ? 'Enter an amount, for example 25.00' : units < minimum ? format('The minimum deposit is {amount}.', { amount: formatUsd(minimum) }) : undefined,
      payer: payer.trim() ? undefined : 'Enter the number or name you paid from',
      payerAccount: kind === 'bank' && payerAccount.replace(/s/g, '').length < 4 ? 'Enter the account number you paid from' : undefined,
      reference: reference.trim() ? undefined : 'Enter the transaction reference',
    };
    setErrors(next);
    if (!units || next.amount || next.payer || next.payerAccount || next.reference) return;
    submitDeposit.mutate(
      { req: { method, amount: units, payer, payerAccount: kind === 'bank' ? payerAccount : undefined, reference }, key: key.get() },
      {
        onSuccess: ({ id }) => {
          key.renew();
          // The receipt, like a payment app shows after paying.
          router.replace({ pathname: '/tx/[id]', params: { id, fresh: '1' } });
        },
        onError: (e) => {
          key.renew();
          if (isApiError(e) && e.code === 'DUPLICATE_REFERENCE') setErrors({ reference: 'This reference was already sent. Check your wallet history.' });
          if (isApiError(e) && e.code === 'BELOW_MINIMUM') setErrors({ amount: format('The minimum deposit is {amount}.', { amount: formatUsd((e.details.minimum as bigint) ?? minimum) }) });
        },
      },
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
              hint={format('Minimum {amount}', { amount: formatUsd(minimum) })}
              error={errors.amount}
            />
            <Input
              className="flex-1"
              label={kind === 'mobile' ? 'Your phone number' : 'Your name on the account'}
              value={payer}
              onChangeText={setPayer}
              keyboardType={kind === 'mobile' ? 'phone-pad' : 'default'}
              placeholder={kind === 'mobile' ? phonePlaceholder(m.name) : 'Name on the bank account'}
              error={errors.payer}
            />
          </View>
          {kind === 'bank' ? (
            <Input
              label="Your account number"
              value={payerAccount}
              onChangeText={setPayerAccount}
              mono
              keyboardType="number-pad"
              placeholder="The account you paid from"
              hint="So our team can find your transfer quickly."
              maxLength={34}
              error={errors.payerAccount}
            />
          ) : null}
          <Input
            label="Transaction reference"
            value={reference}
            onChangeText={setReference}
            mono
            autoCapitalize="characters"
            placeholder={kind === 'mobile' ? 'From your payment SMS' : 'Bank transfer reference'}
            error={errors.reference}
          />

          {/* The admin's message (CLAUDE.md §4.3). */}
          <NoticeBox tone="warning" title={note} />
          {submitDeposit.isError && !(isApiError(submitDeposit.error) && (submitDeposit.error.code === 'DUPLICATE_REFERENCE' || submitDeposit.error.code === 'BELOW_MINIMUM')) ? (
            <NoticeBox tone="danger" title="Something went wrong. Please try again." />
          ) : null}
        </ScrollView>

        <View className="border-t border-border px-4 py-3">
          <Button label="I have sent the money" fullWidth loading={submitDeposit.isPending} onPress={submit} />
        </View>
    </KeyboardAvoidingView>
  );
}
