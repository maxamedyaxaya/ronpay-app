import { KeyRound } from 'lucide-react-native';

import { Input } from '@/components/ui';
import { useStrings } from '@/lib/i18n';

/** The 6-digit email code field (digits only, JetBrains Mono). */
export function CodeInput({ value, onChange, error }: { value: string; onChange: (v: string) => void; error?: string }) {
  const s = useStrings();
  return (
    <Input
      label={s.auth.code}
      icon={KeyRound}
      mono
      value={value}
      onChangeText={(v) => onChange(v.replace(/\D/g, '').slice(0, 6))}
      placeholder="000000"
      keyboardType="number-pad"
      autoComplete="one-time-code"
      textContentType="oneTimeCode"
      maxLength={6}
      error={error}
    />
  );
}

/** Turns a code error from the API into a message for the screen. */
export function codeErrorText(s: ReturnType<typeof useStrings>, code?: string, left?: unknown): string {
  if (code === 'CODE_EXPIRED') return s.auth.errCodeExpired;
  if (code === 'TOO_MANY_TRIES') return s.auth.errTooMany;
  if (code === 'INVALID_CODE' && typeof left === 'number') return s.auth.errCodeWrong.replace('{left}', String(left));
  if (code === 'INVALID_CODE') return s.auth.errTooMany;
  return s.common.errorGeneric;
}
