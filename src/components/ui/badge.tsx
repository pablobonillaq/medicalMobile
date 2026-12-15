import { StyleSheet, Text, View } from 'react-native'
import { useTheme } from '@/theme/theme'
import { radius } from '@/theme/tokens'

type Variant = 'neutral' | 'primary' | 'success' | 'warning' | 'danger'

type BadgeProps = { children: string; variant?: Variant }

// Short labels such as an appointment status. The text says the status; the color only helps
export function Badge({ children, variant = 'neutral' }: BadgeProps) {
  const { colors } = useTheme()
  const color = {
    neutral: colors.foreground,
    primary: colors.primary,
    success: colors.success,
    warning: colors.warning,
    danger: colors.danger,
  }[variant]

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: colors.surface,
          borderColor: variant === 'neutral' ? colors.input : color,
        },
      ]}
    >
      <Text style={[styles.text, { color }]}>{children}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 2,
  },
  text: { fontSize: 12, lineHeight: 16, fontWeight: '500' },
})
