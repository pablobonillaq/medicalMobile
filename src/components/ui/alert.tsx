import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'
import { AppText } from './app-text'

type Variant = 'info' | 'success' | 'warning' | 'danger'

type AlertProps = {
  variant?: Variant
  title?: string
  children?: ReactNode
  // For messages that appear after an action: screen readers announce them. "assertive" (an
  // alert, it interrupts) only for errors; "polite" waits for what is being read to end
  announce?: 'polite' | 'assertive'
}

// A message in a box with a colored edge, as in medical-web. The title carries the color: every
// one of these colors passes 4.5:1 on the surface
export function Alert({ variant = 'info', title, children, announce }: AlertProps) {
  const { colors } = useTheme()
  const color = {
    info: colors.primary,
    success: colors.success,
    warning: colors.warning,
    danger: colors.danger,
  }[variant]

  return (
    // One element for screen readers: the title and the message are read together
    <View
      accessible
      accessibilityRole={announce === 'assertive' ? 'alert' : undefined}
      accessibilityLiveRegion={announce}
      style={[
        styles.alert,
        { backgroundColor: colors.surface, borderColor: colors.border, borderLeftColor: color },
      ]}
    >
      {title && <AppText style={[styles.title, { color }]}>{title}</AppText>}
      {typeof children === 'string' ? <AppText>{children}</AppText> : children}
    </View>
  )
}

const styles = StyleSheet.create({
  alert: {
    gap: space[1],
    padding: space[4],
    borderWidth: 1,
    borderLeftWidth: 4,
    borderRadius: radius.md,
  },
  title: { fontWeight: '600' },
})
