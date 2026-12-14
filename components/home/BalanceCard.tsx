import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Plus, ReceiptText } from 'lucide-react-native';

import { Button, HexPattern } from '@/components/ui';
import { colors, withAlpha } from '@/lib/theme';

export type BalanceCardProps = {
  available: string;
  totalEarned: string;
  onDeposit?: () => void;
  onHistory?: () => void;
};

const HIDDEN = '••••';

/**
 * Blue → violet gradient card at the top of Home. Same height as the Wallet card (owner's request,
 * Dec 2026): one line under the balance instead of the two small boxes.
 */
export function BalanceCard({ available, totalEarned, onDeposit, onHistory }: BalanceCardProps) {
  const [hidden, setHidden] = useState(false);

  return (
    <View className="overflow-hidden rounded-3xl p-5">
      <LinearGradient
        colors={[colors.primary, colors.violet]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {/* Darkens the bottom-right corner, so it ends in a deep purple like the design. */}
      <LinearGradient
        colors={[withAlpha(colors.bg, 0), withAlpha(colors.bg, 0.3)]}
        start={{ x: 0.3, y: 0.3 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View className="absolute -right-10 -top-10" pointerEvents="none">
        <HexPattern width={170} height={170} opacity={0.15} />
      </View>

      <View className="flex-row items-center justify-between">
        <Text className="font-sans-medium text-sm text-white/90">Available balance</Text>
        <Pressable
          onPress={() => setHidden((h) => !h)}
          accessibilityRole="button"
          className="-my-2 justify-center"
          // Small pill so the card stays as short as Wallet's; the touch area is still 44 px tall.
          hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
        >
          <View className="rounded-lg bg-white/15 px-3 py-1">
            <Text className="font-sans-semibold text-xs text-white">{hidden ? 'Show' : 'Hide'}</Text>
          </View>
        </Pressable>
      </View>

      <View
        className="mt-1 flex-row items-end gap-1.5"
        accessible
        accessibilityLabel={`${'Available balance'}: ${hidden ? 'Hidden' : available}`}
      >
        <Text className="font-sans-extrabold text-[40px] leading-[48px] text-white">{hidden ? HIDDEN : available}</Text>
        <Text className="mb-2 font-sans-semibold text-sm text-white/85">USD</Text>
      </View>
      <Text className="font-sans text-xs text-white/80">{`Total earned ${hidden ? HIDDEN : totalEarned}`}</Text>

      <View className="mt-5 flex-row gap-3">
        <Button label="Deposit" icon={Plus} variant="light" className="flex-1" onPress={onDeposit} />
        <Button label="History" icon={ReceiptText} variant="glass" className="flex-1" onPress={onHistory} />
      </View>
    </View>
  );
}
