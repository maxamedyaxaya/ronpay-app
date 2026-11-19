import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { AuthTitle } from '@/components/auth/AuthParts';
import { CodeInput, codeErrorText } from '@/components/auth/CodeInput';
import { BackHeader, Button, NoticeBox } from '@/components/ui';
import { authApi, isApiError } from '@/lib/api';
import { useProfile } from '@/lib/api/hooks';
import { format, useStrings } from '@/lib/i18n';
import { codeSchema } from '@/lib/validation';

const RESEND_SECONDS = 60;

/** Confirm email with the 6-digit code (CLAUDE.md §4.1). Needed before the first withdrawal. */
export default function ConfirmEmailScreen() {
  const s = useStrings();
  const router = useRouter();
  const queryClient = useQueryClient();
  const profile = useProfile().data;

  const [code, setCode] = useState('');
  const [error, setError] = useState<string>();
  const [wait, setWait] = useState(RESEND_SECONDS);
  const [resent, setResent] = useState(false);

  // Countdown before "Send a new code" can be tapped again.
  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const confirm = useMutation({
    mutationFn: authApi.confirmEmail,
    onSuccess: () => queryClient.invalidateQueries(),
    onError: (e) => setError(isApiError(e) ? codeErrorText(s, e.code, e.details?.left) : s.common.errorGeneric),
  });

  const resend = useMutation({
    mutationFn: authApi.sendEmailCode,
    onSuccess: () => {
      setResent(true);
      setError(undefined);
      setWait(RESEND_SECONDS);
    },
    onError: (e) => {
      const seconds = isApiError(e) ? e.details?.seconds : undefined;
      if (typeof seconds === 'number') setWait(seconds);
    },
  });

  function submit() {
    const parsed = codeSchema.safeParse(code);
    if (!parsed.success) return setError(parsed.error.issues[0]?.message);
    setError(undefined);
    confirm.mutate(parsed.data);
  }

  const done = profile?.emailConfirmed || confirm.isSuccess;

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={['top', 'bottom']}>
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerClassName="gap-5 px-4 pb-6 pt-3" keyboardShouldPersistTaps="handled">
          <BackHeader title="" />
          {done ? (
            <NoticeBox tone="success" title={s.auth.confirmedTitle} body={s.auth.confirmedBody} />
          ) : (
            <>
              <AuthTitle title={s.auth.confirmTitle} body={format(s.auth.confirmBody, { email: profile?.email ?? '' })} />
              <CodeInput value={code} onChange={setCode} error={error} />
              {resent ? <NoticeBox tone="info" title={s.auth.resent} /> : null}
            </>
          )}
        </ScrollView>

        <View className="gap-2 border-t border-border px-4 py-3">
          {done ? (
            <Button label={s.common.backHome} fullWidth onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
          ) : (
            <>
              <Button label={s.auth.confirmButton} fullWidth loading={confirm.isPending} onPress={submit} />
              <Button
                label={wait > 0 ? format(s.auth.resendIn, { seconds: String(wait) }) : s.auth.resend}
                variant="ghost"
                fullWidth
                disabled={wait > 0}
                loading={resend.isPending}
                onPress={() => resend.mutate()}
              />
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
