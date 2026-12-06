import { Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'

import { AuroraBackground } from '@/components/auth/AuroraBackground'
import { AuthLogo } from '@/components/auth/AuthParts'
import { Button } from '@/components/ui'

export default function WelcomeScreen() {
  const router = useRouter()

  return (
    <View className='flex-1 bg-bg'>
      <AuroraBackground />
      <SafeAreaView className='flex-1' edges={['top', 'bottom']}>
        <View className='flex-1 justify-center gap-10 px-6'>
          <View className='items-center gap-4'>
            <AuthLogo size={132} />
            <View className='items-center gap-1'>
              <Text className='font-sans-extrabold text-[34px] text-ink'>
                RoomPay
              </Text>
              <Text className='font-sans-bold text-[11px] tracking-[3px] text-ink/70'>
                INVITE · EARN · GROW
              </Text>
            </View>
            <Text className='max-w-[300px] text-center font-sans text-[15px] leading-[22px] text-ink/85'>
              Share your invite link and earn $ every time a friend joins and
              buys a package.
            </Text>
          </View>

          <View className='gap-3'>
            <Button
              label='Create account'
              fullWidth
              onPress={() => router.push('/sign-up')}
            />
            <Button
              label='Log in'
              variant='stroke'
              fullWidth
              onPress={() => router.push('/log-in')}
            />
          </View>
        </View>
        <Text className='px-6 pb-2 text-center font-sans text-[11px] text-muted'>
          By continuing you agree to the Terms and Privacy Policy.
        </Text>
      </SafeAreaView>
    </View>
  )
}
