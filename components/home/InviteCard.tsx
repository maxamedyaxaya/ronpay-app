import { Pressable, Text, View } from 'react-native';
import { QrCode, Share2 } from 'lucide-react-native';

import { Button, CopyRow } from '@/components/ui';

export type InviteCardProps = {
  reward: string;
  /** The member's own invite code (shown with a Copy button). */
  code?: string;
  onShare?: () => void;
  onShowQr?: () => void;
  onMyTeam?: () => void;
};

export function InviteCard({ reward, code, onShare, onShowQr, onMyTeam }: InviteCardProps) {
  return (
    <View className="rounded-3xl border border-border bg-surface p-4">
      <View className="flex-row items-center justify-between">
        <Text className="font-sans-bold text-base text-ink" accessibilityRole="header">
          Invite & earn
        </Text>
        <Pressable onPress={onMyTeam} accessibilityRole="link" hitSlop={12} className="min-h-touch justify-center">
          <Text className="font-sans-semibold text-sm text-blue">My team</Text>
        </Pressable>
      </View>

      <View className="mt-1 flex-row items-center gap-4 rounded-2xl border border-success/30 bg-success/10 px-4 py-3.5">
        <Text className="font-sans-extrabold text-[22px] text-success">{reward}</Text>
        <Text className="flex-1 font-sans text-[13px] leading-[18px] text-ink/85">for every friend who joins with your link or code and buys a package</Text>
      </View>

      {code ? (
        <View className="mt-2">
          <CopyRow label="Your invite code" value={code} mono divider={false} />
        </View>
      ) : null}

      <View className="mt-2 flex-row gap-3">
        <Button label="Share link" icon={Share2} className="flex-1" onPress={onShare} />
        <Button label="Show QR" icon={QrCode} variant="outline" className="flex-1" onPress={onShowQr} />
      </View>
    </View>
  );
}
