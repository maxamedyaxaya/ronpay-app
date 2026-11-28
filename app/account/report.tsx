import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Hash } from 'lucide-react-native';

import { FormScreen } from '@/components/account/FormScreen';
import { Button, Input, NoticeBox, Segmented } from '@/components/ui';
import { useReportProblem } from '@/lib/api/hooks';
import { cn } from '@/lib/cn';
import { colors } from '@/lib/theme';

type Kind = 'deposit' | 'withdrawal';

/** Profile → Report a payment problem. Saved for the admin's Support page (CLAUDE.md §4.10). */
export default function ReportProblemScreen() {
  const router = useRouter();
  const report = useReportProblem();
  const [kind, setKind] = useState<Kind>('deposit');
  const [reference, setReference] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string>();

  function submit() {
    const text = message.trim();
    if (text.length < 10) return setError('Describe the problem in a few words (at least 10 characters).');
    setError(undefined);
    report.mutate({ kind, reference: reference.trim() || undefined, message: text });
  }

  if (report.isSuccess) {
    return (
      <FormScreen title="Report a payment problem" footer={<Button label="Done" fullWidth onPress={() => router.back()} />}>
        <NoticeBox tone="success" title="We received your report" body="Our team will look at it and reply by email or WhatsApp, usually within 24 hours." />
      </FormScreen>
    );
  }

  return (
    <FormScreen
      title="Report a payment problem"
      footer={<Button label="Send report" fullWidth loading={report.isPending} onPress={submit} />}
    >
      <View className="gap-1.5">
        <Text className="font-sans-semibold text-xs text-muted">Problem with a</Text>
        <Segmented
          options={[
            { key: 'deposit', label: 'Deposit' },
            { key: 'withdrawal', label: 'Withdrawal' },
          ]}
          value={kind}
          onChange={setKind}
        />
      </View>
      <Input
        label="Transaction reference (optional)"
        icon={Hash}
        mono
        value={reference}
        onChangeText={setReference}
        placeholder="e.g. EV82K1"
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={40}
        hint="You find it in the payment SMS or in your Wallet history."
      />
      <View className="gap-1.5">
        <Text className="font-sans-semibold text-xs text-muted">What happened?</Text>
        <TextInput
          value={message}
          onChangeText={setMessage}
          multiline
          maxLength={1000}
          textAlignVertical="top"
          placeholder="e.g. I sent $5 by Zaad an hour ago but it is still pending."
          placeholderTextColor={colors.muted}
          accessibilityLabel="What happened?"
          className={cn('min-h-[140px] rounded-xl border bg-bg px-4 py-3 font-sans text-[15px] text-ink', error ? 'border-danger' : 'border-border')}
        />
        {error ? <Text className="font-sans-medium text-xs text-danger">{error}</Text> : null}
      </View>
      {report.isError ? <NoticeBox tone="danger" title="Something went wrong. Please try again." /> : null}
    </FormScreen>
  );
}
