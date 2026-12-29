import { Redirect } from 'expo-router';
import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';

/**
 * Any address with no open screen goes to the right start screen instead of "Unmatched Route".
 * The app starts at "/" (Home), which is closed while logged out, so a fresh install lands here.
 */
export default function NotFound() {
  const status = useAuth((a) => a.status);
  const signedIn = status === 'signedIn';
  const profile = useQuery({ queryKey: ['profile'], queryFn: api.getProfile, enabled: signedIn });

  if (!signedIn) return <Redirect href="/welcome" />;
  return <Redirect href={profile.data?.emailConfirmed === true ? '/' : '/confirm-email'} />;
}
