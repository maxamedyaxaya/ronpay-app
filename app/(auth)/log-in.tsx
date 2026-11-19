import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMutation } from '@tanstack/react-query';
import { Lock, Mail } from 'lucide-react-native';

import { AuthTitle, TextLink } from '@/components/auth/AuthParts';
import { BackHeader, Button, Input, NoticeBox } from '@/components/ui';
import { authApi, isApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useStrings } from '@/lib/i18n';
import { fieldErrors, logInSchema } from '@/lib/validation';

type Field = 'email' | 'password';

// Design reference: docs/RoonPay-UI-Design-v1.1.pdf, page 7 (right), email instead of Google/phone.
export default function LogInScreen() {
  const s = useStrings();
  const router = useRouter();
  const signIn = useAuth((a) => a.signIn);
  // After a password reset we land here with a note.
  const { reset } = useLocalSearchParams<{ reset?: string }>();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});

  const logIn = useMutation({
    mutationFn: (v: { email: string; password: string }) => authApi.logIn(v.email, v.password),
    onSuccess: (session) => signIn(session),
  });

  function submit() {
    const parsed = logInSchema.safeParse({ email, password });
    if (!parsed.success) return setErrors(fieldErrors<Field>(parsed.error));
    setErrors({});
    logIn.mutate(parsed.data);
  }

  const wrong = isApiError(logIn.error) && logIn.error.code === 'INVALID_CREDENTIALS';

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={['top', 'bottom']}>
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerClassName="gap-5 px-4 pb-6 pt-3" keyboardShouldPersistTaps="handled">
          <BackHeader title="" />
          <AuthTitle title={s.auth.logInTitle} body={s.auth.logInBody} />
          {reset ? <NoticeBox tone="success" title={s.auth.resetDoneTitle} body={s.auth.resetDoneBody} /> : null}

          <View className="gap-4">
            <Input
              label={s.auth.email}
              icon={Mail}
              value={email}
              onChangeText={setEmail}
              placeholder={s.auth.emailPlaceholder}
              keyboardType="email-address"
              autoComplete="email"
              textContentType="emailAddress"
              autoCapitalize="none"
              autoCorrect={false}
              error={errors.email}
            />
            <View className="gap-1">
              <Input
                label={s.auth.password}
                icon={Lock}
                value={password}
                onChangeText={setPassword}
                placeholder={s.auth.yourPassword}
                password
                autoComplete="current-password"
                textContentType="password"
                autoCapitalize="none"
                error={errors.password}
              />
              <Pressable
                onPress={() => router.push({ pathname: '/forgot-password', params: { email } })}
                accessibilityRole="link"
                className="min-h-touch self-end justify-center"
              >
                <Text className="font-sans-semibold text-[13px] text-blue">{s.auth.forgot}</Text>
              </Pressable>
            </View>
          </View>

          {wrong ? <NoticeBox tone="danger" title={s.auth.errCredentials} /> : logIn.isError ? <NoticeBox tone="danger" title={s.common.errorGeneric} /> : null}
        </ScrollView>

        <View className="gap-1 border-t border-border px-4 pt-3">
          <Button label={s.auth.logIn} fullWidth loading={logIn.isPending} onPress={submit} />
          <TextLink text={s.auth.newHere} link={s.auth.createAccount} onPress={() => router.replace('/sign-up')} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
