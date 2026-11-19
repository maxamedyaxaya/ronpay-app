import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Check, Gift, Lock, Mail, User } from 'lucide-react-native';

import { AuthTitle, TextLink } from '@/components/auth/AuthParts';
import { BackHeader, Button, Input, NoticeBox } from '@/components/ui';
import { authApi, isApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { INVITE_CODE_PATTERN, cleanInviteCode } from '@/lib/invite';
import { colors } from '@/lib/theme';
import { fieldErrors, signUpSchema } from '@/lib/validation';
import { format } from '@/lib/format';

type Field = 'name' | 'email' | 'password' | 'inviteCode';

const CODE_NOT_FOUND = 'No member has this code. Check it, or leave it empty.';

// Design reference: docs/RoonPay-UI-Design-v1.1.pdf, page 7 (middle), email instead of Google/phone.
// No email code at sign-up: the member goes straight into the app (CLAUDE.md §4.1).
// Invite code (§4.5.1): optional; filled in by itself when the member came from an invite link.
export default function SignUpScreen() {
  const router = useRouter();
  const signIn = useAuth((a) => a.signIn);
  const fromLink = useAuth((a) => a.pendingInvite);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [inviteCode, setInviteCode] = useState(cleanInviteCode(fromLink ?? ''));
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});

  // Opening another invite link while this screen is open fills in that code.
  const [linkSeen, setLinkSeen] = useState(fromLink);
  if (fromLink !== linkSeen) {
    setLinkSeen(fromLink);
    if (fromLink) setInviteCode(cleanInviteCode(fromLink));
  }

  const codeComplete = INVITE_CODE_PATTERN.test(inviteCode);

  // Who the code belongs to, checked as soon as all 6 characters are there.
  const inviter = useQuery({
    queryKey: ['inviter', inviteCode],
    queryFn: () => authApi.getInviter(inviteCode),
    enabled: codeComplete,
    retry: false,
  });
  const codeNotFound = codeComplete && inviter.isError;

  const signUp = useMutation({
    mutationFn: authApi.signUp,
    onSuccess: (session) => signIn(session),
    onError: (e) => {
      if (isApiError(e) && e.code === 'EMAIL_TAKEN') setErrors({ email: 'This email is already registered. Log in instead.' });
      if (isApiError(e) && e.code === 'INVITE_NOT_FOUND') setErrors({ inviteCode: CODE_NOT_FOUND });
    },
  });

  function submit() {
    const parsed = signUpSchema.safeParse({ name, email, password });
    const found: Partial<Record<Field, string>> = parsed.success ? {} : fieldErrors<Field>(parsed.error);
    // A filled-in code must belong to a member; an empty code is fine (no inviter).
    if (inviteCode && !codeComplete) found.inviteCode = 'Invite codes have 6 letters and numbers';
    else if (codeNotFound) found.inviteCode = CODE_NOT_FOUND;
    if (!parsed.success || found.inviteCode) return setErrors(found);
    if (inviteCode && !inviter.data) return; // still checking the code
    setErrors({});
    signUp.mutate({ ...parsed.data, inviteCode: inviteCode || undefined });
  }

  const otherError =
    signUp.isError && !(isApiError(signUp.error) && (signUp.error.code === 'EMAIL_TAKEN' || signUp.error.code === 'INVITE_NOT_FOUND'));
  const codeError = errors.inviteCode ?? (codeNotFound ? CODE_NOT_FOUND : undefined);

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={['top', 'bottom']}>
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerClassName="gap-5 px-4 pb-6 pt-3" keyboardShouldPersistTaps="handled">
          <BackHeader title="" />
          <AuthTitle title="Create your account" body="Join in seconds with your email." />


          <View className="gap-4">
            <Input
              label="Full name"
              icon={User}
              value={name}
              onChangeText={setName}
              placeholder="e.g. Maxamed Yaxaye"
              autoComplete="name"
              textContentType="name"
              autoCapitalize="words"
              error={errors.name}
            />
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
            <Input
              label="Password"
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
            <Input
              label="Invite code (optional)"
              icon={Gift}
              mono
              value={inviteCode}
              onChangeText={(v) => {
                setInviteCode(cleanInviteCode(v));
                setErrors((e) => ({ ...e, inviteCode: undefined }));
              }}
              placeholder="e.g. K7Q2MX"
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={6}
              hint={inviteCode ? undefined : 'Got a code from a friend? Enter it here.'}
              error={codeError}
            />
          </View>
          {inviter.data && codeComplete ? (
            <View
              className="flex-row items-center gap-3 rounded-2xl border border-success/30 bg-success/10 p-3.5"
              accessible
              accessibilityLabel={`${format('Invited by {name}', { name: inviter.data.name })}. ${format('You will join {name}’s team', { name: inviter.data.name.split(' ')[0] })}`}
            >
              <View className="h-10 w-10 items-center justify-center rounded-xl bg-border">
                <Text className="font-sans-bold text-[13px] text-ink">{inviter.data.initials}</Text>
              </View>
              <View className="flex-1">
                <Text className="font-sans-bold text-sm text-ink">{format('Invited by {name}', { name: inviter.data.name })}</Text>
                <Text className="font-sans text-xs text-muted">{format('You will join {name}’s team', { name: inviter.data.name.split(' ')[0] })}</Text>
              </View>
              <Check size={18} color={colors.success} />
            </View>
          ) : null}

          {otherError ? <NoticeBox tone="danger" title="Something went wrong. Please try again." /> : null}
        </ScrollView>

        <View className="gap-1 border-t border-border px-4 pt-3">
          <Button label="Create account" fullWidth loading={signUp.isPending || (codeComplete && inviter.isFetching)} onPress={submit} />
          <TextLink text="Already have an account?" link="Log in" onPress={() => router.replace('/log-in')} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
