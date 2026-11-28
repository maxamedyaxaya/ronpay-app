import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Image, Linking, Pressable, ScrollView, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';

import type { Poster } from '@/lib/api';
import { cn } from '@/lib/cn';

const SECONDS_PER_POSTER = 5;

/**
 * Home posters (images the admin uploads and orders). Swipe between them; they also move on by
 * themselves every few seconds. A poster with a link opens it when tapped: an app path such as
 * "/packages", or a web address.
 */
export function PosterCarousel({ posters }: { posters: Poster[] }) {
  const router = useRouter();
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const [touching, setTouching] = useState(false);

  // Move to the next poster on a timer, paused while the member's finger is on it.
  useEffect(() => {
    if (posters.length < 2 || !width || touching) return;
    const t = setInterval(() => {
      setIndex((i) => {
        const next = (i + 1) % posters.length;
        scroller.current?.scrollTo({ x: next * width, animated: true });
        return next;
      });
    }, SECONDS_PER_POSTER * 1000);
    return () => clearInterval(t);
  }, [posters.length, width, touching]);

  if (posters.length === 0) return null;

  const open = (link?: string) => {
    if (!link) return;
    if (link.startsWith('/')) router.push(link as Href);
    else void Linking.openURL(link);
  };

  return (
    <View className="gap-2.5" onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <ScrollView
        ref={scroller}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onTouchStart={() => setTouching(true)}
        onTouchEnd={() => setTouching(false)}
        onMomentumScrollEnd={(e) => width && setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        className="overflow-hidden rounded-3xl"
        accessibilityRole="adjustable"
      >
        {posters.map((p) => (
          <Pressable
            key={p.id}
            onPress={() => open(p.link)}
            disabled={!p.link}
            accessibilityRole={p.link ? 'button' : 'image'}
            accessibilityLabel={p.title}
            // Width is measured at runtime (one poster per page); 2:1 like the admin's upload size.
            style={{ width }}
            className="aspect-[2/1] overflow-hidden rounded-3xl border border-border bg-surface active:opacity-90"
          >
            <Image source={{ uri: p.imageUrl }} className="h-full w-full" resizeMode="cover" accessibilityIgnoresInvertColors />
          </Pressable>
        ))}
      </ScrollView>

      {posters.length > 1 ? (
        <View className="flex-row justify-center gap-1.5" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {posters.map((p, i) => (
            <View key={p.id} className={cn('h-1.5 rounded-full', i === index ? 'w-5 bg-primary' : 'w-1.5 bg-border')} />
          ))}
        </View>
      ) : null}
    </View>
  );
}
