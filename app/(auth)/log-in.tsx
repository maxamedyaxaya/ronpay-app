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
import { fieldErrors, logInSchema } from '@/lib/validation';

type Field = 'email' | 'password';

// Design reference: docs/RoonPay-UI-Design-v1.1.pdf, page 7 (right), email instead of Google/phone.
export default function LogInScreen() {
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
          <AuthTitle title="Welcome back" body="Log in to see your earnings and team." />
          {reset ? <NoticeBox tone="success" title="Password changed" body="For your safety you were logged out on all devices. Log in with your new password." /> : null}

          <View className="gap-4">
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
            <View className="gap-1">
              <Input
                label="Password"
                icon={Lock}
                value={password}
                onChangeText={setPassword}
                placeholder="Your password"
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
                <Text className="font-sans-semibold text-[13px] text-blue">Forgot password?</Text>
              </Pressable>
            </View>
          </View>

          {wrong ? <NoticeBox tone="danger" title="Email or password is incorrect." /> : logIn.isError ? <NoticeBox tone="danger" title="Something went wrong. Please try again." /> : null}
        </ScrollView>

        <View className="gap-1 border-t border-border px-4 pt-3">
          <Button label="Log in" fullWidth loading={logIn.isPending} onPress={submit} />
          <TextLink text="New to RoomPay?" link="Create account" onPress={() => router.replace('/sign-up')} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
