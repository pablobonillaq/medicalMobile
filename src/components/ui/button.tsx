import { ActivityIndicator, Pressable, StyleSheet, Text, type PressableProps } from 'react-native'
import { useTheme } from '@/theme/theme'
import { MIN_TOUCH_SIZE, radius, space } from '@/theme/tokens'

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost'

type ButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  children: string
  variant?: Variant
  // While an action runs: shows a spinner and ignores presses
  loading?: boolean
  // Read by screen readers after the text while loading, e.g. "guardando"
  loadingLabel?: string
}

// A button with at least the platforms' touch size. While loading it stays focusable, so screen
// reader users keep their place, and says it is busy
export function Button({
  children,
  variant = 'primary',
  loading = false,
  loadingLabel = 'cargando',
  disabled = false,
  onPress,
  ...props
}: ButtonProps) {
  const { colors } = useTheme()
  const background = {
    primary: colors.primary,
    secondary: colors.surface,
    danger: colors.danger,
    ghost: 'transparent',
  }[variant]
  const foreground = {
    primary: colors.primaryForeground,
    secondary: colors.foreground,
    danger: colors.dangerForeground,
    ghost: colors.foreground,
  }[variant]

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={loading ? `${children}, ${loadingLabel}` : children}
      // aria-* rather than accessibilityState: React Native and React Native for Web (Storybook)
      // both turn them into what screen readers read
      aria-disabled={disabled}
      aria-busy={loading}
      disabled={disabled}
      onPress={(event) => {
        if (!loading) onPress?.(event)
      }}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: background },
        variant === 'secondary' && { borderWidth: 1, borderColor: colors.input },
        (pressed || disabled) && styles.dimmed,
      ]}
      {...props}
    >
      {/* The spinner is only seen: the button already says it is busy */}
      {loading && <ActivityIndicator color={foreground} aria-hidden />}
      <Text style={[styles.text, { color: foreground }]}>{children}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  button: {
    minHeight: MIN_TOUCH_SIZE,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[2],
    paddingHorizontal: space[4],
    borderRadius: radius.md,
  },
  text: { fontSize: 16, fontWeight: '500' },
  dimmed: { opacity: 0.7 },
})
