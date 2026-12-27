import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Animated, BackHandler, Platform } from 'react-native';
import { isBackSwipe, scrollMemory } from './interaction.mjs';

export function useSectionMotion({
  path,
  root,
  scroll,
  motion,
  reduced,
  back,
  allowGesture,
  adminOffsetRef,
}) {
  const [memory] = useState(scrollMemory);
  const origin = useRef(null);
  const action = useRef(null);
  const route = useRef(null);
  useLayoutEffect(() => {
    action.current = back;
  });
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const handler = BackHandler.addEventListener('hardwareBackPress', () => action.current?.() ?? false);
    return () => handler.remove();
  }, []);
  useLayoutEffect(() => {
    origin.current = null;
    if (route.current === path) return;
    route.current = path;
    scroll.current?.scrollTo({ y: root ? memory.restore(path) : 0, animated: false });
  }, [path, memory, scroll, root]);
  useLayoutEffect(() => {
    motion.stopAnimation();
    if (reduced) {
      motion.setValue(1);
      return;
    }
    motion.setValue(0);
    const animation = Animated.timing(motion, {
      toValue: 1,
      duration: root ? 155 : 195,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [motion, path, reduced, root]);
  return {
    onScroll: (event) => {
      const y = event.nativeEvent.contentOffset.y;
      if (adminOffsetRef) adminOffsetRef.current = y;
      if (root && route.current === path) memory.remember(path, y);
    },
    ...(Platform.OS === 'ios' && allowGesture
      ? {
          onTouchStart: ({ nativeEvent: e }) => {
            origin.current = e.touches.length === 1 ? { pageX: e.pageX, pageY: e.pageY } : null;
          },
          onTouchMove: ({ nativeEvent: e }) => {
            if (e.touches.length !== 1) origin.current = null;
          },
          onTouchCancel: () => {
            origin.current = null;
          },
          onTouchEnd: ({ nativeEvent: e }) => {
            const start = origin.current;
            origin.current = null;
            if (isBackSwipe(start, e)) action.current?.();
          },
        }
      : {}),
  };
}
