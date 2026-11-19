import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Check, Lock, Mail, User } from 'lucide-react-native';

import { AuthTitle, TextLink } from '@/components/auth/AuthParts';
import { BackHeader, Button, Input, NoticeBox } from '@/components/ui';
import { authApi, isApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { format, useStrings } from '@/lib/i18n';
import { colors } from '@/lib/theme';
import { fieldErrors, signUpSchema } from '@/lib/validation';

type Field = 'name' | 'email' | 'password';

// Design reference: docs/RoonPay-UI-Design-v1.1.pdf, page 7 (middle), email instead of Google/phone.
// No code at sign-up: the member goes straight into the app (CLAUDE.md §4.1).
export default function SignUpScreen() {
  const s = useStrings();
  const router = useRouter();
  const signIn = useAuth((a) => a.signIn);
  const inviteCode = useAuth((a) => a.pendingInvite);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});

  // Who invited this member (from the invite link they opened).
  const inviter = useQuery({
    queryKey: ['inviter', inviteCode],
    queryFn: () => authApi.getInviter(inviteCode ?? ''),
    enabled: Boolean(inviteCode),
    retry: false,
  });

  const signUp = useMutation({
    mutationFn: authApi.signUp,
    onSuccess: (session) => signIn(session),
    onError: (e) => {
      if (isApiError(e) && e.code === 'EMAIL_TAKEN') setErrors({ email: s.auth.errEmailTaken });
    },
  });

  function submit() {
    const parsed = signUpSchema.safeParse({ name, email, password });
    if (!parsed.success) return setErrors(fieldErrors<Field>(parsed.error));
    setErrors({});
    signUp.mutate({ ...parsed.data, inviteCode: inviter.data ? (inviteCode ?? undefined) : undefined });
  }

  const otherError = signUp.isError && !(isApiError(signUp.error) && signUp.error.code === 'EMAIL_TAKEN');

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={['top', 'bottom']}>
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerClassName="gap-5 px-4 pb-6 pt-3" keyboardShouldPersistTaps="handled">
          <BackHeader title="" />
          <AuthTitle title={s.auth.signUpTitle} body={s.auth.signUpBody} />

          {inviter.data ? (
            <View
              className="flex-row items-center gap-3 rounded-2xl border border-success/30 bg-success/10 p-3.5"
              accessible
              accessibilityLabel={`${format(s.auth.invitedBy, { name: inviter.data.name })}. ${format(s.auth.invitedBody, { name: inviter.data.name.split(' ')[0] })}`}
            >
              <View className="h-10 w-10 items-center justify-center rounded-xl bg-border">
                <Text className="font-sans-bold text-[13px] text-ink">{inviter.data.initials}</Text>
              </View>
              <View className="flex-1">
                <Text className="font-sans-bold text-sm text-ink">{format(s.auth.invitedBy, { name: inviter.data.name })}</Text>
                <Text className="font-sans text-xs text-muted">{format(s.auth.invitedBody, { name: inviter.data.name.split(' ')[0] })}</Text>
              </View>
              <Check size={18} color={colors.success} />
            </View>
          ) : inviter.isError ? (
            <NoticeBox tone="warning" title={s.auth.errInviteNotFound} />
          ) : null}

          <View className="gap-4">
            <Input
              label={s.auth.fullName}
              icon={User}
              value={name}
              onChangeText={setName}
              placeholder={s.auth.fullNamePlaceholder}
              autoComplete="name"
              textContentType="name"
              autoCapitalize="words"
              error={errors.name}
            />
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
            <Input
              label={s.auth.password}
              icon={Lock}
              value={password}
              onChangeText={setPassword}
              placeholder={s.auth.passwordPlaceholder}
              password
              autoComplete="new-password"
              textContentType="newPassword"
              autoCapitalize="none"
              error={errors.password}
            />
          </View>
          {otherError ? <NoticeBox tone="danger" title={s.common.errorGeneric} /> : null}
        </ScrollView>

        <View className="gap-1 border-t border-border px-4 pt-3">
          <Button label={s.auth.createAccount} fullWidth loading={signUp.isPending} onPress={submit} />
          <TextLink text={s.auth.haveAccount} link={s.auth.logIn} onPress={() => router.replace('/log-in')} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
