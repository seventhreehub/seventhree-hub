import React, { forwardRef } from 'react';
import { TouchableOpacity } from 'react-native';

// Preserve custom radio/tab/link semantics and touch geometry, including nested actions.
export default forwardRef(function Action({ disabled, accessibilityState, style, ...props }, ref) {
  const locked = !!(disabled || accessibilityState?.disabled || accessibilityState?.busy);
  return (
    <TouchableOpacity
      ref={ref}
      activeOpacity={0.64}
      hitSlop={3}
      accessibilityRole={props.onPress ? 'button' : undefined}
      {...props}
      disabled={locked}
      accessibilityState={{ ...accessibilityState, disabled: locked }}
      style={locked ? [style, { opacity: 0.58 }] : style}
    />
  );
});
