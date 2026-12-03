import { Image, Text, View } from 'react-native';
import { Bell } from 'lucide-react-native';

import whatsappLogo from '@/assets/whatsapp.png';
import { IconButton } from '@/components/ui';
import { colors } from '@/lib/theme';

export type HomeHeaderProps = {
  initials: string;
  name: string;
  unread: boolean;
  onNotifications?: () => void;
  /** Opens a WhatsApp chat with the admin (support number from settings). */
  onContact?: () => void;
};

export function HomeHeader({ initials, name, unread, onNotifications, onContact }: HomeHeaderProps) {
  return (
    <View className="flex-row items-center gap-3">
      <View className="h-[46px] w-[46px] items-center justify-center rounded-2xl bg-border" accessibilityElementsHidden>
        <Text className="font-sans-bold text-[15px] text-blue">{initials}</Text>
      </View>
      <View className="flex-1">
        <Text className="font-sans text-[13px] text-muted">Welcome</Text>
        <Text className="font-sans-bold text-lg text-ink" numberOfLines={1}>
          {name}
        </Text>
      </View>
      {onContact ? (
        <IconButton accessibilityLabel="Contact admin on WhatsApp" onPress={onContact}>
          {/* Official WhatsApp logo asset (CLAUDE.md §7: never redraw it). */}
          <Image source={whatsappLogo} className="h-6 w-6" resizeMode="contain" accessibilityIgnoresInvertColors />
        </IconButton>
      ) : null}
      <IconButton
        accessibilityLabel={unread ? 'Notifications, you have unread messages' : 'Notifications'}
        onPress={onNotifications}
        badge={unread}
      >
        <Bell size={20} color={colors.ink} />
      </IconButton>
    </View>
  );
}
