import { Hexagon, Home, User, Users, Wallet } from 'lucide-react-native';
import { Tabs } from 'expo-router/tabs';

import { BottomTabBar, type TabItem } from '@/components/ui';

export default function TabsLayout() {

  // Keys are the route file names in app/(tabs).
  const items: TabItem[] = [
    { key: 'index', label: 'Home', icon: Home },
    { key: 'packages', label: 'Packages', icon: Hexagon },
    { key: 'team', label: 'Team', icon: Users },
    { key: 'wallet', label: 'Wallet', icon: Wallet },
    { key: 'profile', label: 'Profile', icon: User },
  ];

  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={({ state, navigateToTab }) => {
        const active = state.routes[state.index]?.name ?? 'index';
        return (
          <BottomTabBar
            items={items}
            activeKey={active}
            onSelect={(name) => {
              const route = state.routes.find((r) => r.name === name);
              if (route) navigateToTab(route.key);
            }}
          />
        );
      }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="packages" />
      <Tabs.Screen name="team" />
      <Tabs.Screen name="wallet" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
