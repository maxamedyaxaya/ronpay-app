import { useEffect, useState } from 'react';
import { Image, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import whatsappLogo from '@/assets/whatsapp.png';
import { AuthTitle } from '@/components/auth/AuthParts';
import { CodeInput, codeErrorText } from '@/components/auth/CodeInput';
import { Button, NoticeBox, QueryState } from '@/components/ui';
import { authApi, isApiError } from '@/lib/api';
import { useConfig, useProfile } from '@/lib/api/hooks';
import { useAuth } from '@/lib/auth';
import { codeSchema } from '@/lib/validation';
import { format } from '@/lib/format';

const RESEND_SECONDS = 60;

/**
 * Confirm email with the 6-digit code. Until then this is the only screen a member can open
 * (CLAUDE.md §4.1); once confirmed, the root layout opens Home by itself.
 */
export default function ConfirmEmailScreen() {
  const profile = useProfile();
  return (
    <SafeAreaView className="flex-1 bg-bg" edges={['top', 'bottom']}>
      <View className="flex-1">
        <QueryState query={profile}>{(p) => (p.emailConfirmed ? null : <ConfirmForm email={p.email} />)}</QueryState>
      </View>
      {profile.isPending ? null : <Help />}
    </SafeAreaView>
  );
}

/** Ways out when no code arrives or the email was typed wrong. */
function Help() {
  const whatsapp = useConfig().data?.settings.supportWhatsApp;
  const signOut = useAuth((a) => a.signOut);
  return (
    <View className="flex-row flex-wrap items-center justify-center gap-x-6 px-4 pb-2">
      {whatsapp ? (
        <Pressable onPress={() => void Linking.openURL(`https://wa.me/${whatsapp}`)} accessibilityRole="button" accessibilityLabel="Contact admin on WhatsApp" className="min-h-touch flex-row items-center gap-2">
          <Image source={whatsappLogo} className="h-5 w-5" resizeMode="contain" accessibilityIgnoresInvertColors />
          <Text className="font-sans-semibold text-sm text-ink">Contact admin</Text>
        </Pressable>
      ) : null}
      <Pressable onPress={() => void signOut()} accessibilityRole="button" className="min-h-touch justify-center">
        <Text className="font-sans-semibold text-sm text-muted">Wrong email? Log out</Text>
      </Pressable>
    </View>
  );
}

function ConfirmForm({ email }: { email: string }) {
  const queryClient = useQueryClient();

  const [code, setCode] = useState('');
  const [error, setError] = useState<string>();
  // Starts at 0: the server knows when the last code was sent and answers with the seconds left.
  const [wait, setWait] = useState(0);
  const [resent, setResent] = useState(false);
  const [sendFailed, setSendFailed] = useState(false);

  // Countdown before "Send a new code" can be tapped again.
  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const confirm = useMutation({
    mutationFn: authApi.confirmEmail,
    onSuccess: () => queryClient.invalidateQueries(),
    onError: (e) => setError(isApiError(e) ? codeErrorText(e.code, e.details?.left) : 'Something went wrong. Please try again.'),
  });

  const resend = useMutation({
    mutationFn: authApi.sendEmailCode,
    onMutate: () => {
      setResent(false);
      setSendFailed(false);
    },
    onSuccess: () => {
      setResent(true);
      setError(undefined);
      setWait(RESEND_SECONDS);
    },
    onError: (e) => {
      const seconds = isApiError(e) ? e.details?.seconds : undefined;
      if (typeof seconds === 'number') setWait(seconds);
      else setSendFailed(true);
    },
  });

  function submit() {
    const parsed = codeSchema.safeParse(code);
    if (!parsed.success) return setError(parsed.error.issues[0]?.message);
    setError(undefined);
    confirm.mutate(parsed.data);
  }

  return (
    <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerClassName="gap-5 px-4 pb-6 pt-8" keyboardShouldPersistTaps="handled">
        <AuthTitle title="Confirm your email" body={format('Enter the 6-digit code we sent to {email}. If you don’t see it, check your spam folder.', { email })} />
        <CodeInput value={code} onChange={setCode} error={error} />
        {resent ? <NoticeBox tone="info" title="A new code is on its way." /> : null}
        {sendFailed ? <NoticeBox tone="danger" title="We couldn’t send a code. Try again, or contact the admin." /> : null}
      </ScrollView>

      <View className="gap-2 border-t border-border px-4 py-3">
        <Button label="Confirm email" fullWidth loading={confirm.isPending || confirm.isSuccess} onPress={submit} />
        <Button
          label={wait > 0 ? format('Send a new code in {seconds}s', { seconds: String(wait) }) : 'Send a new code'}
          variant="ghost"
          fullWidth
          disabled={wait > 0}
          loading={resend.isPending}
          onPress={() => resend.mutate()}
        />
      </View>
    </KeyboardAvoidingView>
  );
}
