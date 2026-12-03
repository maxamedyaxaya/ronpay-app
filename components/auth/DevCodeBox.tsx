import { Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { FlaskConical } from 'lucide-react-native';

import { authApi } from '@/lib/api';
import { useConfig } from '@/lib/api/hooks';
import { colors } from '@/lib/theme';

/**
 * TEST MODE (no email service connected yet). Confirm email: shows the member their own code.
 * Forgot password: the live API never shows the code (anyone could type someone else's email),
 * so this tells the member to ask support, who see it in the admin panel. With sample data or a
 * developer's computer the reset code is shown too. Shows nothing once real emails are sent.
 *
 * `version` changes whenever a new code is sent, so the box shows the newest one.
 */
export function DevCodeBox({ purpose, email, version }: { purpose: 'confirm' | 'reset'; email?: string; version?: number }) {
  const config = useConfig();
  const code = useQuery({
    queryKey: ['devCode', purpose, email, version],
    queryFn: () => authApi.devGetCode(purpose, email),
    staleTime: 0,
  });

  const askSupport = !code.data && purpose === 'reset' && config.data?.testMode && !code.isLoading;
  if (!code.data && !askSupport) return null;

  return (
    <View
      className="flex-row items-center gap-3 rounded-2xl border border-dashed border-violet/50 bg-violet/10 px-4 py-3"
      accessible
      accessibilityLabel={
        code.data ? `Test mode. Your code is ${code.data.split('').join(' ')}` : 'Test mode. Message support on WhatsApp to get your code.'
      }
    >
      <FlaskConical size={18} color={colors.violet} />
      <View className="flex-1">
        <Text className="font-sans-bold text-[11px] uppercase tracking-widest text-violet">Test mode</Text>
        {code.data ? (
          <Text className="font-sans text-[13px] text-ink">
            Your code is <Text className="font-mono-bold tracking-widest text-ink">{code.data}</Text>
          </Text>
        ) : (
          <Text className="font-sans text-[13px] text-ink">
            Emails aren’t switched on yet. Message support on WhatsApp and they’ll give you your code.
          </Text>
        )}
      </View>
    </View>
  );
}
