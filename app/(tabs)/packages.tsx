import { useState } from 'react';
import { LayoutAnimation, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

import { Button, PackageCard, QueryState, ScreenHeader } from '@/components/ui';
import type { Config, OwnedPackage } from '@/lib/api';
import { both, useConfig, usePackages } from '@/lib/api/hooks';
import { formatUsd, percentOf } from '@/lib/money';
import type { TierKey } from '@/lib/theme';
import { format } from '@/lib/format';
import { TIER_NAMES } from '@/lib/labels';

// Design reference: docs/RoonPay-UI-Design-v1.1.pdf, page 10 (left), updated for the
// package-link rule in CLAUDE.md §4.5.2.
export default function PackagesScreen() {
  const config = useConfig();
  const packages = usePackages();
  return (
    <SafeAreaView className="flex-1 bg-bg" edges={['top']}>
      <QueryState query={both(config, packages)}>{([c, p]) => <PackagesBody config={c} mine={p} />}</QueryState>
    </SafeAreaView>
  );
}

function PackagesBody({ config, mine }: { config: Config; mine: OwnedPackage[] }) {
  const router = useRouter();
  const catalog = config.catalog;
  const [selected, setSelected] = useState<TierKey>('platinum');
  const owned = new Set(mine.map((p) => p.tier));

  const chosen = catalog.find((p) => p.tier === selected) ?? catalog[0];
  // Each tier has its own link reward % and slots (§4.5.2).
  const { rewardPercent: percent, slots } = chosen;
  const chosenPerSale = percentOf(chosen.price, percent);
  // A tier can be bought again only when every package of it is full (CLAUDE.md §4.4).
  const notFull = (tier: TierKey) => mine.find((m) => m.tier === tier && m.buyers.length < m.slots);
  const open = notFull(chosen.tier);

  const info = [
    { label: 'Slots', value: format('{slots} each', { slots }) },
    { label: 'Link reward', value: format('{percent}% of price', { percent }) },
    { label: 'Paid from', value: 'Wallet' },
  ];

  return (
    <>
      <ScrollView contentContainerClassName="gap-4 px-4 pb-6 pt-3" showsVerticalScrollIndicator={false}>
        <ScreenHeader title="Packages" subtitle="Every package gives you its own link to share and earn." />

        <View className="flex-row gap-2.5">
          {info.map((i) => (
            <View key={i.label} className="flex-1 rounded-2xl border border-border bg-surface px-3 py-2.5" accessible>
              <Text className="font-sans text-[11px] text-muted">{i.label}</Text>
              <Text className="mt-0.5 font-sans-bold text-[13px] text-ink" numberOfLines={1}>
                {i.value}
              </Text>
            </View>
          ))}
        </View>

        <View className="gap-2.5">
          {catalog.map((p) => {
            const perSale = percentOf(p.price, p.rewardPercent);
            return (
              <PackageCard
                key={p.tier}
                tier={p.tier}
                name={TIER_NAMES[p.tier]}
                price={formatUsd(p.price, { whole: true })}
                subtitle={format('Earn {amount} per sale on your link', { amount: formatUsd(perSale) })}
                activeLabel={owned.has(p.tier) ? (notFull(p.tier) ? 'Active' : 'Full') : undefined}
                selected={selected === p.tier}
                details={[
                  { label: 'Per sale', value: formatUsd(perSale) },
                  { label: 'Up to', value: formatUsd(perSale * BigInt(p.slots)) },
                ]}
                slotsPreview={{ count: p.slots, label: format('Your link gets {slots} slots', { slots: p.slots }) }}
                onPress={() => {
                  if (selected === p.tier) return;
                  LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                  setSelected(p.tier);
                }}
              />
            );
          })}
        </View>
      </ScrollView>

      {/* Summary of the chosen package, always visible above the tab bar. */}
      <View className="flex-row items-center gap-3 border-t border-border bg-bg px-4 py-3">
        <View className="flex-1">
          <Text className="font-sans text-xs text-muted">
            {format('{name} · {slots} slots', { name: TIER_NAMES[chosen.tier], slots })}
          </Text>
          <Text className="font-sans-semibold text-[13px] text-ink">
            {open
              ? format('Buy again when your link is full · {used}/{slots} used', { used: open.buyers.length, slots })
              : format('Earn up to {amount} from your link', { amount: formatUsd(chosenPerSale * BigInt(slots)) })}
          </Text>
        </View>
        <Button
          label={open ? 'Active' : format('Buy · {price}', { price: formatUsd(chosen.price, { whole: true }) })}
          disabled={!!open}
          onPress={() => router.push({ pathname: '/checkout', params: { tier: chosen.tier } })}
        />
      </View>
    </>
  );
}
