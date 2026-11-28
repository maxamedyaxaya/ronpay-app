import { useState } from 'react';
import { Pressable, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { Lock } from 'lucide-react-native';

import { FormScreen, PinInput } from '@/components/account/FormScreen';
import { Button, Input, NoticeBox, QueryState } from '@/components/ui';
import { isApiError, type Profile } from '@/lib/api';
import { useProfile, useResetPin, useSetPin } from '@/lib/api/hooks';
import { pinErrorText } from '@/lib/pin-errors';

type Mode = 'set' | 'change' | 'reset';
type Field = 'current' | 'password' | 'newPin' | 'confirm';

/**
 * Profile → Transaction PIN (CLAUDE.md §4.7: withdrawals need the PIN).
 * - No PIN yet: set one.  - Has a PIN: change it with the current PIN.
 * - Forgot PIN: set a new one with the account password (this also ends a PIN lock).
 */
export default function PinScreen() {
  const profile = useProfile();
  return <QueryState query={profile}>{(p) => <PinForm profile={p} />}</QueryState>;
}

function PinForm({ profile }: { profile: Profile }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(profile.hasPin ? 'change' : 'set');
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const setPin = useSetPin();
  const resetPin = useResetPin();
  const busy = setPin.isPending || resetPin.isPending;

  function submit() {
    const found: Partial<Record<Field, string>> = {};
    if (mode === 'change' && !/^\d{4}$/.test(current)) found.current = 'Enter your current 4-digit PIN.';
    if (mode === 'reset' && !password) found.password = 'Enter your account password.';
    if (!/^\d{4}$/.test(newPin)) found.newPin = 'The PIN has 4 digits.';
    else if (/^(\d)\1{3}$/.test(newPin)) found.newPin = 'Choose a PIN that is harder to guess.';
    else if (mode === 'change' && newPin === current) found.newPin = 'The new PIN must be different.';
    if (!found.newPin && confirm !== newPin) found.confirm = 'The two PINs don’t match.';
    setErrors(found);
    if (Object.keys(found).length) return;

    if (mode === 'reset') {
      resetPin.mutate(
        { password, newPin },
        {
          onError: (e) =>
            setErrors(
              isApiError(e) && e.code === 'INVALID_CREDENTIALS'
                ? { password: 'Wrong password.' }
                : { newPin: 'Something went wrong. Please try again.' },
            ),
        },
      );
    } else {
      setPin.mutate(
        { currentPin: mode === 'change' ? current : undefined, newPin },
        {
          onError: (e) => {
            setCurrent('');
            setErrors(pinErrorText(e) ? { current: pinErrorText(e) } : { newPin: 'Something went wrong. Please try again.' });
          },
        },
      );
    }
  }

  if (setPin.isSuccess || resetPin.isSuccess) {
    return (
      <FormScreen title="Transaction PIN" footer={<Button label="Done" fullWidth onPress={() => router.back()} />}>
        <NoticeBox tone="success" title={mode === 'set' ? 'PIN set' : 'PIN changed'} body="You will be asked for this PIN before every withdrawal." />
      </FormScreen>
    );
  }

  const title = mode === 'set' ? 'Set your PIN' : mode === 'change' ? 'Change your PIN' : 'Forgot PIN';

  return (
    <FormScreen
      title="Transaction PIN"
      subtitle={title}
      footer={<Button label={mode === 'set' ? 'Set PIN' : 'Save new PIN'} icon={Lock} fullWidth loading={busy} onPress={submit} />}
    >
      {mode === 'set' ? (
        <NoticeBox tone="info" title="Every withdrawal is confirmed with this 4-digit PIN" body="Don’t share it with anyone, not even RoomPay staff." />
      ) : null}
      {mode === 'reset' ? (
        <NoticeBox tone="info" title="Use your account password" body="Enter the password you log in with, then choose a new PIN." />
      ) : null}

      {mode === 'change' ? <PinInput label="Current PIN" value={current} onChange={setCurrent} error={errors.current} /> : null}
      {mode === 'reset' ? (
        <Input
          label="Account password"
          icon={Lock}
          password
          value={password}
          onChangeText={setPassword}
          autoCapitalize="none"
          autoComplete="current-password"
          error={errors.password}
        />
      ) : null}
      <PinInput label="New PIN" value={newPin} onChange={setNewPin} error={errors.newPin} />
      <PinInput label="Repeat new PIN" value={confirm} onChange={setConfirm} error={errors.confirm} />

      {mode === 'change' ? (
        <Pressable onPress={() => { setErrors({}); setMode('reset'); }} accessibilityRole="link" className="min-h-touch self-start justify-center">
          <Text className="font-sans-semibold text-[13px] text-blue">Forgot PIN?</Text>
        </Pressable>
      ) : null}
    </FormScreen>
  );
}
