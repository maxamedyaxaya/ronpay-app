import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ChevronDown, ChevronUp } from 'lucide-react-native';

import { FormScreen } from '@/components/account/FormScreen';
import { NoticeBox, QueryState, Segmented } from '@/components/ui';
import type { Config } from '@/lib/api';
import { useConfig } from '@/lib/api/hooks';
import { formatUsd } from '@/lib/money';
import { colors } from '@/lib/theme';

type Tab = 'faq' | 'terms' | 'privacy';

/** Profile → FAQ, Terms & Privacy. Amounts come from the admin settings, so answers stay correct. */
export default function HelpScreen() {
  const config = useConfig();
  return <QueryState query={config}>{(c) => <HelpBody config={c} />}</QueryState>;
}

function faq(c: Config): { q: string; a: string }[] {
  const s = c.settings;
  return [
    {
      q: 'How do I add money?',
      a: 'Tap Deposit, choose mobile money or bank, send the money to the account shown, then enter the amount and the transaction reference. An admin checks it and your wallet is credited, usually in less than 30 minutes.',
    },
    {
      q: 'How do I buy a package?',
      a: 'Packages are paid from your wallet balance. If your balance is too low, make a deposit first. You can own several packages.',
    },
    {
      q: 'How does the invite reward work?',
      a: `Share your invite link or code. When a friend signs up with it and buys their first package, you earn ${formatUsd(s.inviteReward)}. It is paid once per friend.`,
    },
    {
      q: 'What is a package link?',
      a: `Every package you buy has its own link with ${s.packageLinkSlots} slots. When someone buys the same package through it, you earn ${s.packageLinkRewardPercent}% of its price. When all slots are used, the link stops working.`,
    },
    {
      q: 'How does the daily reward work?',
      a: 'If you own at least one package, you can claim one daily reward each day. The weekly total is set by the admin and split into 7 days.',
    },
    {
      q: 'How do I withdraw?',
      a: `Confirm your email, add your withdrawal number and set a PIN in Profile. The minimum is ${formatUsd(c.withdraw.minimum)} and there is no fee. Withdrawals are reviewed and sent within 24 hours.`,
    },
    {
      q: 'I forgot my PIN. What now?',
      a: 'Go to Profile → Transaction PIN → Forgot PIN, and set a new PIN with your account password.',
    },
  ];
}

// PLACEHOLDER: the owner must replace these with the real Terms and Privacy Policy.
const TERMS = [
  'These Terms are a placeholder and will be replaced by the official RoomPay Terms of Use.',
  'By using RoomPay you agree to give true information, to use only payment accounts in your own name, and not to create more than one account.',
  'Rewards are paid according to the rules shown in the app. RoomPay may hold rewards from accounts that break these rules.',
];
const PRIVACY = [
  'This Privacy Policy is a placeholder and will be replaced by the official RoomPay Privacy Policy.',
  'RoomPay keeps your name, email, withdrawal number and payment history to run your account and pay you.',
  'We never share your PIN or password, and staff will never ask for them.',
];

function HelpBody({ config }: { config: Config }) {
  const [tab, setTab] = useState<Tab>('faq');
  const [open, setOpen] = useState<number | null>(0);

  return (
    <FormScreen title="FAQ, Terms & Privacy">
      <Segmented
        options={[
          { key: 'faq', label: 'FAQ' },
          { key: 'terms', label: 'Terms' },
          { key: 'privacy', label: 'Privacy' },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === 'faq' ? (
        <View className="overflow-hidden rounded-3xl border border-border bg-surface">
          {faq(config).map((item, i, all) => {
            const expanded = open === i;
            return (
              <View key={item.q} className={i < all.length - 1 ? 'border-b border-border' : undefined}>
                <Pressable
                  onPress={() => setOpen(expanded ? null : i)}
                  accessibilityRole="button"
                  accessibilityState={{ expanded }}
                  className="min-h-touch flex-row items-center gap-3 px-4 py-3.5"
                >
                  <Text className="flex-1 font-sans-bold text-[15px] text-ink">{item.q}</Text>
                  {expanded ? <ChevronUp size={18} color={colors.muted} /> : <ChevronDown size={18} color={colors.muted} />}
                </Pressable>
                {expanded ? <Text className="px-4 pb-4 font-sans text-sm leading-5 text-muted">{item.a}</Text> : null}
              </View>
            );
          })}
        </View>
      ) : (
        <>
          <NoticeBox tone="warning" title="Placeholder text" body="The official document will replace this text before launch." />
          <View className="gap-3 rounded-3xl border border-border bg-surface p-4">
            {(tab === 'terms' ? TERMS : PRIVACY).map((p) => (
              <Text key={p} className="font-sans text-sm leading-5 text-ink/85">
                {p}
              </Text>
            ))}
          </View>
        </>
      )}
    </FormScreen>
  );
}
