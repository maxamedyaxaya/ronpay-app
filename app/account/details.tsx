import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Mail, User } from 'lucide-react-native';
import { z } from 'zod';

import { FormScreen } from '@/components/account/FormScreen';
import { Button, Input, NoticeBox, QueryState } from '@/components/ui';
import type { Profile } from '@/lib/api';
import { useProfile, useUpdateProfile } from '@/lib/api/hooks';
import { fieldErrors } from '@/lib/validation';

const schema = z.object({
  name: z.string().trim().min(2, 'Enter your full name').max(60, 'Enter your full name'),
});

/** Profile → Personal details: the member's name. Email is shown but not changeable yet. */
export default function PersonalDetailsScreen() {
  const profile = useProfile();
  return <QueryState query={profile}>{(p) => <DetailsForm profile={p} />}</QueryState>;
}

function DetailsForm({ profile }: { profile: Profile }) {
  const router = useRouter();
  const save = useUpdateProfile();
  const [name, setName] = useState(profile.name);
  const [errors, setErrors] = useState<{ name?: string }>({});

  function submit() {
    const parsed = schema.safeParse({ name });
    if (!parsed.success) return setErrors(fieldErrors<'name'>(parsed.error));
    setErrors({});
    save.mutate({ name: parsed.data.name });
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
      <Input label="Email" icon={Mail} value={profile.email} editable={false} hint="Your email can’t be changed yet. Contact support if you need to." />

      {save.isSuccess ? <NoticeBox tone="success" title="Saved" body="Your details are up to date." /> : null}
      {save.isError ? <NoticeBox tone="danger" title="Something went wrong. Please try again." /> : null}
    </FormScreen>
  );
}
