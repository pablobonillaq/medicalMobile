import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'

// A surface that groups related content
export function Card({ children }: { children: ReactNode }) {
  const { colors } = useTheme()
  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  card: { gap: space[3], padding: space[4], borderWidth: 1, borderRadius: radius.md },
})
