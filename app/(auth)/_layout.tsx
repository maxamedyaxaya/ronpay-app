import { Stack } from 'expo-router';

// Welcome is the first screen a logged-out member sees.
export const unstable_settings = { initialRouteName: 'welcome' };

export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
