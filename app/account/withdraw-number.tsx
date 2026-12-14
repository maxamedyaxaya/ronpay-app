import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Phone } from 'lucide-react-native';

import { FormScreen, PinInput } from '@/components/account/FormScreen';
import { Button, Input, NoticeBox, QueryState, Select } from '@/components/ui';
import type { Config, MobileMethod, Profile } from '@/lib/api';
import { both, useConfig, useProfile, useSetWithdrawNumber } from '@/lib/api/hooks';
import { pinErrorText } from '@/lib/pin-errors';
import { phonePlaceholder } from '@/lib/labels';

/**
 * Profile → Withdrawal number (CLAUDE.md §4.7: paid to mobile money, to the member's chosen number).
 * Saving needs the PIN, and the member gets a security notice, so nobody can quietly redirect payouts.
 */
export default function WithdrawNumberScreen() {
  const profile = useProfile();
  const config = useConfig();
  return <QueryState query={both(profile, config)}>{([p, c]) => <NumberForm profile={p} config={c} />}</QueryState>;
}

function NumberForm({ profile, config }: { profile: Profile; config: Config }) {
  const router = useRouter();
  const save = useSetWithdrawNumber();
  // The admin's list of methods members can be paid to (§4.7).
  const methods = config.withdrawMethods;
  const current = methods.find((m) => m.name === profile.withdrawMethod)?.key ?? methods[0]?.key ?? '';

  const [method, setMethod] = useState<MobileMethod>(current);
  const [number, setNumber] = useState(profile.withdrawNumber ?? '');
  const [pin, setPin] = useState('');
  const [errors, setErrors] = useState<{ number?: string; pin?: string }>({});

  if (!profile.hasPin) {
    return (
      <FormScreen title="Withdrawal number" footer={<Button label="Set PIN" fullWidth onPress={() => router.replace('/account/pin')} />}>
        <NoticeBox tone="warning" title="Set your transaction PIN first" body="Changing where your money goes is confirmed with your 4-digit PIN." />
      </FormScreen>
    );
  }

  function submit() {
    const digits = number.replace(/\D/g, '');
    const found: typeof errors = {};
    if (digits.length < 7 || digits.length > 15) found.number = 'Enter the full mobile money number.';
    if (!/^\d{4}$/.test(pin)) found.pin = 'Enter your 4-digit PIN.';
    setErrors(found);
    if (found.number || found.pin) return;
    save.mutate(
      { method, number, pin },
      {
        // Stay on the form (owner's request, Dec 2026): a note says it's saved and the number can be changed again.
        onSuccess: () => setPin(''),
        onError: (e) => {
          setPin('');
          setErrors({ pin: pinErrorText(e) ?? 'Something went wrong. Please try again.' });
        },
      },
    );
  }

  // Editing again hides the "saved" note.
  const edit = <T,>(set: (v: T) => void) => (v: T) => {
    if (save.isSuccess) save.reset();
    set(v);
  };

  return (
    <FormScreen
      title="Withdrawal number"
      subtitle="Where your withdrawals are sent"
      footer={<Button label="Save number" fullWidth loading={save.isPending} onPress={submit} />}
    >
      {save.isSuccess ? (
        <NoticeBox tone="success" title="Withdrawal number saved" body={`Withdrawals will now go to ${save.data.withdrawMethod} · ${save.data.withdrawNumber}.`} />
      ) : null}
      <Select
        label="Mobile money"
        value={method}
        options={methods.map((m) => ({ key: m.key, label: m.name, badge: m.name.slice(0, 1) }))}
        onChange={edit(setMethod)}
      />
      <Input
        label="Number"
        icon={Phone}
        value={number}
        onChangeText={edit(setNumber)}
        placeholder={phonePlaceholder(methods.find((x) => x.key === method)?.name)}
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        maxLength={20}
        hint="Use the number registered with this mobile money service, in your name."
        error={errors.number}
      />
      <PinInput label="Transaction PIN" value={pin} onChange={edit(setPin)} error={errors.pin} hint="Confirm the change with your 4-digit PIN." />
    </FormScreen>
  );
}
