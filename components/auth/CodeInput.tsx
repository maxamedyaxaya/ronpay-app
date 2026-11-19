import { KeyRound } from 'lucide-react-native';

import { Input } from '@/components/ui';

/** The 6-digit email code field (digits only, JetBrains Mono). */
export function CodeInput({ value, onChange, error }: { value: string; onChange: (v: string) => void; error?: string }) {
  return (
    <Input
      label="6-digit code"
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
export function codeErrorText(code?: string, left?: unknown): string {
  if (code === 'CODE_EXPIRED') return 'This code has expired. Ask for a new one.';
  if (code === 'TOO_MANY_TRIES') return 'Too many wrong tries. Ask for a new code.';
  if (code === 'INVALID_CODE' && typeof left === 'number') return 'Wrong code. {left} tries left.'.replace('{left}', String(left));
  if (code === 'INVALID_CODE') return 'Too many wrong tries. Ask for a new code.';
  return 'Something went wrong. Please try again.';
}
