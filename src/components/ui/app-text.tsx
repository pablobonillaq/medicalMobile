import { StyleSheet, Text, type TextProps } from 'react-native'
import { useTheme } from '@/theme/theme'

const VARIANTS = StyleSheet.create({
  title: { fontSize: 28, lineHeight: 34, fontWeight: '600' },
  heading: { fontSize: 20, lineHeight: 26, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 24 },
  muted: { fontSize: 16, lineHeight: 24 },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '500' },
})

export type TextVariant = keyof typeof VARIANTS

type AppTextProps = TextProps & { variant?: TextVariant }

// Text in the colors of the theme. It grows with the font size the person chose in the system
// (React Native scales it by default), so layouts must let it wrap. Titles and headings are
// headers for screen readers, which can jump between them
export function AppText({ variant = 'body', style, ...props }: AppTextProps) {
  const { colors } = useTheme()
  const header = variant === 'title' || variant === 'heading'

  return (
    <Text
      accessibilityRole={header ? 'header' : undefined}
      style={[
        VARIANTS[variant],
        { color: variant === 'muted' ? colors.mutedForeground : colors.foreground },
        style,
      ]}
      {...props}
    />
  )
}
