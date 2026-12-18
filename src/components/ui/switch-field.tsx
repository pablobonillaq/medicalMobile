import { StyleSheet, Switch, View } from 'react-native'
import { useTheme } from '@/theme/theme'
import { MIN_TOUCH_SIZE, space } from '@/theme/tokens'
import { AppText } from './app-text'

type SwitchFieldProps = {
  label: string
  value: boolean
  onValueChange: (value: boolean) => void
  // For the end-to-end tests (e2e/)
  testID?: string
}

// An on/off choice with its label beside it, which can be pressed too. Screen readers hear a
// switch named by the label, and whether it is on. The track is the primary color when on and the
// input color (3:1 on the background) when off
export function SwitchField({ label, value, onValueChange, testID }: SwitchFieldProps) {
  const { colors } = useTheme()

  return (
    <View style={styles.row}>
      <AppText aria-hidden style={styles.label} onPress={() => onValueChange(!value)}>
        {label}
      </AppText>
      <Switch
        testID={testID}
        accessibilityLabel={label}
        value={value}
        onValueChange={onValueChange}
        trackColor={{ true: colors.primary, false: colors.input }}
        ios_backgroundColor={colors.input}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], minHeight: MIN_TOUCH_SIZE },
  label: { flex: 1 },
})
