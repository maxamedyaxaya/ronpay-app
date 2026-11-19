import { Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { FlaskConical } from 'lucide-react-native';

import { authApi } from '@/lib/api';
import { colors } from '@/lib/theme';

/**
 * TEST MODE ONLY. Shows the 6-digit code the pretend server "emailed", because no real email
 * is sent yet. Renders nothing in a release build (__DEV__ is false there).
 * Remove when a real email service is connected.
 *
 * `version` changes whenever a new code is sent, so the box shows the newest one.
 */
export function DevCodeBox({ purpose, email, version }: { purpose: 'confirm' | 'reset'; email?: string; version?: number }) {
  const code = useQuery({
    queryKey: ['devCode', purpose, email, version],
    queryFn: () => authApi.devGetCode(purpose, email),
    enabled: __DEV__,
    staleTime: 0,
  });
  if (!__DEV__ || !code.data) return null;

  return (
    <View
      className="flex-row items-center gap-3 rounded-2xl border border-dashed border-violet/50 bg-violet/10 px-4 py-3"
      accessible
      accessibilityLabel={`Test mode. Your code is ${code.data.split('').join(' ')}`}
    >
      <FlaskConical size={18} color={colors.violet} />
      <View className="flex-1">
        <Text className="font-sans-bold text-[11px] uppercase tracking-widest text-violet">Test mode</Text>
        <Text className="font-sans text-[13px] text-ink">
          Your code is <Text className="font-mono-bold tracking-widest text-ink">{code.data}</Text>
        </Text>
      </View>
    </View>
  );
}
