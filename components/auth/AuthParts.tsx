import { Image, Pressable, Text, View } from 'react-native';

import logo from '@/assets/brand/ronpay-logo.png';
import { cn } from '@/lib/cn';
import { useStrings } from '@/lib/i18n';

/** The client's logo (assets/brand/ronpay-logo.png). */
export function AuthLogo({ size = 96, className }: { size?: number; className?: string }) {
  const s = useStrings();
  return (
    <Image
      source={logo}
      // Size comes from a prop, so it can't be a fixed class.
      style={{ width: size, height: size }}
      className={className}
      resizeMode="contain"
      accessibilityRole="image"
      accessibilityLabel={s.auth.logoA11y}
    />
  );
}

/** "Already have an account? Log in" — plain text plus a tappable link. */
export function TextLink({ text, link, onPress, className }: { text: string; link: string; onPress: () => void; className?: string }) {
  return (
    <View className={cn('flex-row items-center justify-center', className)}>
      <Text className="font-sans text-[13px] text-muted">{text} </Text>
      <Pressable onPress={onPress} accessibilityRole="link" hitSlop={12} className="min-h-touch justify-center">
        <Text className="font-sans-bold text-[13px] text-blue">{link}</Text>
      </Pressable>
    </View>
  );
}

/** Title + short line under it, at the top of each form screen. */
export function AuthTitle({ title, body }: { title: string; body: string }) {
  return (
    <View className="gap-1.5">
      <Text className="font-sans-extrabold text-[28px] text-ink" accessibilityRole="header">
        {title}
      </Text>
      <Text className="font-sans text-sm leading-5 text-muted">{body}</Text>
    </View>
  );
}
