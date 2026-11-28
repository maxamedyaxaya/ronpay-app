import { useState } from 'react';
import { useRouter } from 'expo-router';
import { AtSign, Mail, User } from 'lucide-react-native';
import { z } from 'zod';

import { FormScreen } from '@/components/account/FormScreen';
import { Button, Input, NoticeBox, QueryState } from '@/components/ui';
import type { Profile } from '@/lib/api';
import { useProfile, useUpdateProfile } from '@/lib/api/hooks';
import { fieldErrors } from '@/lib/validation';

const schema = z.object({
  name: z.string().trim().min(2, 'Enter your full name').max(60, 'Enter your full name'),
  nickname: z.union([z.literal(''), z.string().trim().min(2, 'Nicknames have 2 to 20 characters').max(20, 'Nicknames have 2 to 20 characters')]),
});

/** Profile → Personal details: name and leaderboard nickname. Email is shown but not changeable yet. */
export default function PersonalDetailsScreen() {
  const profile = useProfile();
  return <QueryState query={profile}>{(p) => <DetailsForm profile={p} />}</QueryState>;
}

function DetailsForm({ profile }: { profile: Profile }) {
  const router = useRouter();
  const save = useUpdateProfile();
  const [name, setName] = useState(profile.name);
  const [nickname, setNickname] = useState(profile.nickname ?? '');
  const [errors, setErrors] = useState<{ name?: string; nickname?: string }>({});

  function submit() {
    const parsed = schema.safeParse({ name, nickname });
    if (!parsed.success) return setErrors(fieldErrors<'name' | 'nickname'>(parsed.error));
    setErrors({});
    save.mutate({ name: parsed.data.name, nickname: parsed.data.nickname.trim() || null });
  }

  return (
    <FormScreen
      title="Personal details"
      footer={
        save.isSuccess ? (
          <Button label="Done" fullWidth onPress={() => router.back()} />
        ) : (
          <Button label="Save changes" fullWidth loading={save.isPending} onPress={submit} />
        )
      }
    >
      <Input label="Full name" icon={User} value={name} onChangeText={setName} autoCapitalize="words" autoComplete="name" error={errors.name} />
      <Input
        label="Nickname (optional)"
        icon={AtSign}
        value={nickname}
        onChangeText={setNickname}
        placeholder="e.g. Maxi"
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={20}
        hint="Shown on the leaderboard instead of your name when you turn it on in Profile."
        error={errors.nickname}
      />
      <Input label="Email" icon={Mail} value={profile.email} editable={false} hint="Your email can’t be changed yet. Contact support if you need to." />

      {save.isSuccess ? <NoticeBox tone="success" title="Saved" body="Your details are up to date." /> : null}
      {save.isError ? <NoticeBox tone="danger" title="Something went wrong. Please try again." /> : null}
    </FormScreen>
  );
}
