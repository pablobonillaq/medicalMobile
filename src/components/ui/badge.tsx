import { StyleSheet, Text, View } from 'react-native'
import { useTheme } from '@/theme/theme'
import { radius } from '@/theme/tokens'

type Variant = 'neutral' | 'primary' | 'success' | 'warning' | 'danger'

// lang: the language of the text when it is not the app's, for screen readers (the catalog)
type BadgeProps = { children: string; variant?: Variant; lang?: string }

export function Badge({ children, variant = 'neutral', lang }: BadgeProps) {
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
      <Text accessibilityLanguage={lang} style={[styles.text, { color }]}>
        {children}
      </Text>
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
