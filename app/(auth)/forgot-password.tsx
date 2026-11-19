import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMutation } from '@tanstack/react-query';
import { Lock, Mail } from 'lucide-react-native';

import { AuthTitle } from '@/components/auth/AuthParts';
import { CodeInput, codeErrorText } from '@/components/auth/CodeInput';
import { DevCodeBox } from '@/components/auth/DevCodeBox';
import { BackHeader, Button, Input, NoticeBox } from '@/components/ui';
import { authApi, isApiError } from '@/lib/api';
import { emailSchema, fieldErrors, resetSchema } from '@/lib/validation';
import { format } from '@/lib/format';

/**
 * Forgot password (CLAUDE.md §4.1): email → 6-digit code + new password.
 * Step 1 always shows the same message, so nobody can learn which emails are registered.
 */
export default function ForgotPasswordScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string }>();

  const [email, setEmail] = useState(params.email ?? '');
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; code?: string; password?: string }>({});

  const request = useMutation({
    mutationFn: authApi.requestPasswordReset,
    onSuccess: (_v, to) => setSentTo(to),
  });

  const reset = useMutation({
    mutationFn: (v: { code: string; password: string }) => authApi.resetPassword(sentTo ?? '', v.code, v.password),
    onSuccess: () => router.replace({ pathname: '/log-in', params: { reset: '1' } }),
    onError: (e) => {
      if (isApiError(e)) setErrors({ code: codeErrorText(e.code, e.details?.left) });
    },
  });

  function sendCode() {
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) return setErrors({ email: parsed.error.issues[0]?.message });
    setErrors({});
    request.mutate(parsed.data);
  }

  function submitReset() {
    const parsed = resetSchema.safeParse({ code, password });
    if (!parsed.success) return setErrors(fieldErrors<'code' | 'password'>(parsed.error));
    setErrors({});
    reset.mutate(parsed.data);
  }

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={['top', 'bottom']}>
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerClassName="gap-5 px-4 pb-6 pt-3" keyboardShouldPersistTaps="handled">
          <BackHeader title="" />
          <AuthTitle title="Reset your password" body="Enter your email and we will send you a 6-digit code." />

          {sentTo === null ? (
            <Input
              label="Email"
              icon={Mail}
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoComplete="email"
              textContentType="emailAddress"
              autoCapitalize="none"
              autoCorrect={false}
              error={errors.email}
            />
          ) : (
            <View className="gap-4">
              <NoticeBox tone="info" title={format('If this email is registered, we sent a code to {email}. It is valid for 15 minutes.', { email: sentTo })} />
              <CodeInput value={code} onChange={setCode} error={errors.code} />
              <DevCodeBox purpose="reset" email={sentTo} version={request.submittedAt} />
              <Input
                label="New password"
                icon={Lock}
                value={password}
                onChangeText={setPassword}
                placeholder="At least 8 characters"
                password
                autoComplete="new-password"
                textContentType="newPassword"
                autoCapitalize="none"
                error={errors.password}
              />
            </View>
          )}
          {request.isError ? <NoticeBox tone="danger" title="Something went wrong. Please try again." /> : null}
        </ScrollView>

        <View className="gap-2 border-t border-border px-4 py-3">
          {sentTo === null ? (
            <Button label="Send code" fullWidth loading={request.isPending} onPress={sendCode} />
          ) : (
            <>
              <Button label="Set new password" fullWidth loading={reset.isPending} onPress={submitReset} />
              <Button
                label="Send a new code"
                variant="ghost"
                fullWidth
                loading={request.isPending}
                onPress={() => request.mutate(sentTo)}
              />
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
