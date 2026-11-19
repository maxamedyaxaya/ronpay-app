import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { KeyRound } from 'lucide-react-native';

import { BackHeader, Input } from '@/components/ui';

/** Frame for the Profile sub-screens: back header, scrolling content, fixed footer (buttons). */
export function FormScreen({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <SafeAreaView className="flex-1 bg-bg" edges={['top', 'bottom']}>
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerClassName="gap-5 px-4 pb-6 pt-3" keyboardShouldPersistTaps="handled">
          <BackHeader title={title} subtitle={subtitle} />
          {children}
        </ScrollView>
        {footer ? <View className="gap-2 border-t border-border px-4 py-3">{footer}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** A 4-digit PIN field (digits only, hidden, with show/hide). */
export function PinInput({ label, value, onChange, error, hint }: { label: string; value: string; onChange: (v: string) => void; error?: string; hint?: string }) {
  return (
    <Input
      label={label}
      icon={KeyRound}
      mono
      password
      value={value}
      onChangeText={(v) => onChange(v.replace(/\D/g, '').slice(0, 4))}
      placeholder="••••"
      keyboardType="number-pad"
      maxLength={4}
      error={error}
      hint={hint}
    />
  );
}
