import { Image, Linking, Pressable, Text, View } from 'react-native';

import whatsappLogo from '@/assets/whatsapp.png';

import { BackHeader } from './BackHeader';
import { NoticeBox } from './NoticeBox';

/**
 * Deposits or withdrawals paused by the admin (Settings): the screen says it isn't working right
 * now and offers a Contact admin button (WhatsApp support number). Official logo, never redrawn.
 */
export function PausedScreen({ title, what, whatsapp }: { title: string; what: string; whatsapp: string }) {
  return (
    <View className="gap-4 px-4 pt-3">
      <BackHeader title={title} />
      <NoticeBox tone="warning" title={`${what} are paused right now`} body="This page isn’t working at the moment. Please contact the admin, or try again later." />
      <Pressable
        onPress={() => void Linking.openURL(`https://wa.me/${whatsapp}`)}
        accessibilityRole="button"
        accessibilityLabel="Contact admin on WhatsApp"
        className="min-h-[52px] flex-row items-center justify-center gap-2 rounded-2xl bg-primary px-4 active:opacity-80"
      >
        <Image source={whatsappLogo} className="h-5 w-5" resizeMode="contain" accessibilityIgnoresInvertColors />
        <Text className="font-sans-bold text-[15px] text-white">Contact admin</Text>
      </Pressable>
    </View>
  );
}
