import {
  ScrollView,
  Share,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import QRCode from 'react-native-qrcode-svg';
import { Share2 } from 'lucide-react-native';

import {
  BackHeader,
  Button,
  CopyRow,
  NoticeBox,
  PackageCard,
  QueryState,
} from "@/components/ui";
import { isApiError, type OwnedPackage } from '@/lib/api';
import { useMyInviteCode, usePackage } from '@/lib/api/hooks';
import { shortDate } from '@/lib/dates';
import { cn } from '@/lib/cn';
import { formatUsd, percentOf } from '@/lib/money';
import { colors } from '@/lib/theme';
import { format } from '@/lib/format';
import { TIER_NAMES } from '@/lib/labels';

function SectionTitle({ children }: { children: string }) {
  return (
    <Text
      className="mt-2 font-sans-bold text-[17px] text-ink"
      accessibilityRole="header"
    >
      {children}
    </Text>
  );
}

// One owned package with its package link (CLAUDE.md §4.5.2). Opened from the Home slider and
// Team → My package links. This screen only shows money; it never moves it.
export default function PackageDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const pkg = usePackage(id);


  if (isApiError(pkg.error) && pkg.error.code === "NOT_FOUND") {
    return (
      <SafeAreaView className="flex-1 bg-bg" edges={["top", "bottom"]}>
        <View className="gap-4 px-4 pt-3">
          <BackHeader title="Package details" />
          <NoticeBox tone="warning" title="This package was not found." />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={["top", "bottom"]}>
      <QueryState query={pkg}>
        {(p) => <PackageBody p={p} />}
      </QueryState>
    </SafeAreaView>
  );
}

function PackageBody({ p }: { p: OwnedPackage }) {
  const router = useRouter();
  // Buyers can type this code at checkout instead of opening the link (§4.5.2).
  const code = useMyInviteCode().data;
  const { width: screen } = useWindowDimensions();
  // This link keeps the % and slots it was bought with (§4.5.2).
  const { rewardPercent: percent, slots: total } = p;
  const tier = TIER_NAMES[p.tier];
  const used = Math.min(p.buyers.length, total);
  const full = used >= total;
  const perSale = percentOf(p.price, percent);
  const earned = perSale * BigInt(used);
  const max = perSale * BigInt(total);
  const price = formatUsd(p.price, { whole: true });

  const share = () =>
    Share.share({
      message: format('Join me on RoomPay and get the {name} package: {url}', { name: tier, url: p.url }),
    }).catch(() => undefined);

  const stats = [
    { label: 'Per sale', value: formatUsd(perSale), tone: "text-ink" },
    { label: 'Earned so far', value: formatUsd(earned), tone: "text-success" },
    { label: 'Still possible', value: formatUsd(max - earned), tone: "text-ink" },
    { label: 'Up to', value: formatUsd(max), tone: "text-gold" },
  ];

  return (
    <ScrollView
      contentContainerClassName="gap-4 px-4 pb-6 pt-3"
      showsVerticalScrollIndicator={false}
    >
      <BackHeader
        title="Package details"
        subtitle={format('Bought {date}', { date: shortDate(p.boughtAt) })}
      />

      <PackageCard
        variant="owned"
        width={screen - 32}
        tier={p.tier}
        name={tier}
        price={price}
        priceLabel="Price"
        reward={{ label: 'Per referral', value: formatUsd(perSale) }}
        maxTotal={{ label: 'Up to', value: formatUsd(max) }}
        activeLabel="Active"
        slots={{
          used,
          total,
          label: 'Package link slots',
          status: full
            ? 'Full'
            : format('{count} left', { count: total - used }),
        }}
      />

      {/* Package link: share, copy and QR while slots are left. */}
      {full ? (
        <>
          <NoticeBox
            tone="warning"
            title="This link is full"
            body={format('All {total} slots are used. Buy {tier} again to get a new link with {total} new slots.', { total, tier })}
          />
          <Button
            label={format('Buy {tier} again · {price}', { tier, price })}
            fullWidth
            onPress={() =>
              router.push({ pathname: "/checkout", params: { tier: p.tier } })
            }
          />
        </>
      ) : (
        <View className="gap-3 rounded-3xl border border-border bg-surface p-4">
          <View className="gap-1">
            <Text className="font-sans-bold text-[15px] text-ink">
              Your package link
            </Text>
            <Text className="font-sans text-[13px] text-muted">
              {format('When someone buys {tier} through this link or with your code, you earn {amount}.', { tier, amount: formatUsd(perSale) })}
            </Text>
          </View>
          {code ? <CopyRow label="Code" value={code} mono divider={false} /> : null}
          <CopyRow
            label="Link"
            value={p.url.replace("https://", "")}
            mono
            numberOfLines={1}
            divider={false}
          />
          <View className="items-center gap-2 py-1">
            <View
              className="rounded-2xl bg-white p-3"
              accessible
              accessibilityRole="image"
              accessibilityLabel={format('QR code for your {tier} package link', { tier })}
            >
              <QRCode
                value={p.url}
                size={168}
                color={colors.bg}
                backgroundColor={colors.white}
              />
            </View>
            <Text className="font-sans text-xs text-muted">Scan to open</Text>
          </View>
          <Button label="Share link" icon={Share2} fullWidth onPress={share} />
        </View>
      )}

      <SectionTitle>Earnings from this link</SectionTitle>
      <View className="flex-row flex-wrap gap-2.5">
        {stats.map((st) => (
          <View
            key={st.label}
            className="min-w-[45%] flex-1 rounded-2xl border border-border bg-surface px-3.5 py-3"
            accessible
          >
            <Text className="font-sans text-[11px] text-muted">{st.label}</Text>
            <Text className={cn("mt-0.5 font-sans-extrabold text-lg", st.tone)}>
              {st.value}
            </Text>
          </View>
        ))}
      </View>

      <View className="mt-2 flex-row items-baseline justify-between">
        <Text
          className="font-sans-bold text-[17px] text-ink"
          accessibilityRole="header"
        >
          Slots
        </Text>
        <Text className="font-sans text-xs text-muted">
          {format('{used} of {total} used', { used, total })}
        </Text>
      </View>
      <View className="rounded-3xl border border-border bg-surface px-4">
        {Array.from({ length: total }, (_, i) => {
          const b = p.buyers[i];
          return (
            <View
              key={i}
              className={cn(
                "flex-row items-center gap-3 py-3",
                i < total - 1 && "border-b border-border",
              )}
              accessible
              accessibilityLabel={[
                format('Slot {n}', { n: i + 1 }),
                b
                  ? `${b.name}, ${shortDate(b.at)}, +${formatUsd(perSale)}`
                  : 'Open',
              ].join(", ")}
            >
              <View
                className={cn(
                  "h-10 w-10 items-center justify-center rounded-xl",
                  b ? "bg-border" : "border border-dashed border-border",
                )}
              >
                <Text
                  className={cn(
                    "font-sans-bold text-[13px]",
                    b ? "text-ink" : "text-muted",
                  )}
                >
                  {b ? b.initials : i + 1}
                </Text>
              </View>
              <View className="flex-1 gap-0.5">
                <Text
                  className={cn(
                    "font-sans-semibold text-[15px]",
                    b ? "text-ink" : "text-muted",
                  )}
                  numberOfLines={1}
                >
                  {b ? b.name : 'Open'}
                </Text>
                <Text className="font-sans text-xs text-muted">
                  {b
                    ? `${format('Slot {n}', { n: i + 1 })} · ${shortDate(b.at)}`
                    : 'Waiting for a buyer'}
                </Text>
              </View>
              {b && (
                <Text className="font-sans-bold text-[15px] text-success">
                  {formatUsd(perSale, { sign: true })}
                </Text>
              )}
            </View>
          );
        })}
      </View>

      <SectionTitle>How this link works</SectionTitle>
      <View className="gap-2.5 rounded-3xl border border-border bg-surface p-4">
        {[
          format('Someone opens your link and buys the {tier} package.', { tier }),
          format('You get {percent}% of the price ({amount}) for each sale.', { percent, amount: formatUsd(perSale) }),
          format('Each sale uses one slot. After {total} sales the link stops working.', { total }),
          'You can’t use your own link.',
        ].map((line, i) => (
          <View key={i} className="flex-row gap-3">
            <View className="h-6 w-6 items-center justify-center rounded-full bg-primary/20">
              <Text className="font-sans-bold text-[11px] text-blue">
                {i + 1}
              </Text>
            </View>
            <Text className="flex-1 font-sans text-[13px] leading-[19px] text-ink">
              {line}
            </Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
