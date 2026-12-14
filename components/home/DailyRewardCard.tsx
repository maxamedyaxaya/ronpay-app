import { Pressable, Text, View } from 'react-native';
import { Check, Gift } from 'lucide-react-native';

import { Button, HexBadge } from '@/components/ui';
import { cn } from '@/lib/cn';
import { colors } from '@/lib/theme';
import { format } from '@/lib/format';
import { DAYS_SHORT } from '@/lib/labels';

export type DailyRewardCardProps = {
  weeklyTotal: string;
  dailyAmount: string;
  /** 0 = Monday … 6 = Sunday. */
  todayIndex: number;
  claimedToday: boolean;
  /** Days of the member's current 7-day cycle already claimed (0 = Day 1 … 6 = Day 7). */
  claimedDays: number[];
  /** False when the member has no active package (CLAUDE.md §4.6). */
  canClaim: boolean;
  /** Earlier days of this cycle that can still be claimed (admin rule, §4.6). */
  missedClaimable?: number[];
  /** Day 1 – Day 7 amounts, to show what a missed day pays. */
  dayAmounts?: string[];
  claiming?: boolean;
  onClaim?: () => void;
  /** Claim an earlier day of this cycle (0 = Day 1). */
  onClaimDay?: (day: number) => void;
};

export function DailyRewardCard({
  weeklyTotal,
  dailyAmount,
  todayIndex,
  claimedToday,
  claimedDays,
  canClaim,
  missedClaimable = [],
  dayAmounts,
  claiming,
  onClaim,
  onClaimDay,
}: DailyRewardCardProps) {
  const days = DAYS_SHORT;

  return (
    <View className="rounded-3xl border border-border bg-surface p-4">
      <View className="flex-row items-center gap-3">
        <View className="h-11 w-11 items-center justify-center rounded-xl bg-gold/15">
          <Gift size={20} color={colors.gold} />
        </View>
        <View className="flex-1">
          <Text className="font-sans-bold text-[17px] text-ink">Daily reward</Text>
          <Text className="font-sans text-[13px] text-muted">{format('7-day reward · {amount}', { amount: weeklyTotal })}</Text>
        </View>
        <Text className="font-sans-bold text-sm text-ink">{format('Day {day} / 7', { day: todayIndex + 1 })}</Text>
      </View>

      <View className="mt-4 flex-row justify-between px-1">
        {days.map((d, i) => {
          const done = claimedDays.includes(i);
          const today = i === todayIndex && !claimedToday;
          // A missed day that can still be claimed: tap it (§4.6).
          const missed = missedClaimable.includes(i);
          return (
            <Pressable
              key={d}
              className="items-center gap-1.5 active:opacity-70"
              disabled={!missed || claiming}
              onPress={() => onClaimDay?.(i)}
              accessibilityRole={missed ? 'button' : undefined}
              accessibilityLabel={`${d}: ${done ? 'claimed' : today ? 'ready to claim' : missed ? `missed, tap to claim ${dayAmounts?.[i] ?? ''}` : i < todayIndex ? 'not claimed' : 'coming'}`}
            >
              {/* A claimed day gets a check mark on the gold hexagon. */}
              <HexBadge tone={done || today || missed ? 'gold' : 'blue'} variant={done ? 'filled' : today || missed ? 'outline' : 'empty'} size={34}>
                {done ? <Check size={17} color={colors.bg} strokeWidth={3.2} /> : null}
              </HexBadge>
              <Text
                className={cn(
                  'text-xs',
                  done || today || missed ? 'font-sans-semibold text-gold' : 'font-sans text-muted',
                )}
              >
                {d}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {missedClaimable.length > 0 ? (
        <Text className="mt-3 text-center font-sans text-xs text-gold">
          {format(missedClaimable.length === 1 ? 'You missed 1 day. Tap it to claim it.' : 'You missed {count} days. Tap a day to claim it.', { count: missedClaimable.length })}
        </Text>
      ) : null}

      <Button
        label={claimedToday ? 'Claimed today · come back tomorrow' : canClaim ? format('Claim today’s reward · {amount}', { amount: dailyAmount }) : 'No reward today'}
        variant="gold"
        disabled={claimedToday || !canClaim}
        loading={claiming}
        onPress={onClaim}
        fullWidth
        className="mt-4"
      />
    </View>
  );
}
