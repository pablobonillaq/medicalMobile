import { Pressable, StyleSheet, View } from 'react-native'
import { useTheme } from '@/theme/theme'
import { MIN_TOUCH_SIZE, radius, space } from '@/theme/tokens'
import { AppText } from './app-text'

type Option<Value extends string> = {
  value: Value
  label: string
  lang?: string
  // What screen readers say when the label is short, e.g. the whole date of "lun 28"
  accessibilityLabel?: string
  testID?: string
}

type ChoiceGroupProps<Value extends string> = {
  label: string
  options: Option<Value>[]
  value: Value
  onChange: (value: Value) => void
}

// One choice among a few, side by side (theme, language). Screen readers hear a group of radio
// buttons with its name, and which one is selected; the selected one is also filled in the
// primary color
export function ChoiceGroup<Value extends string>({
  label,
  options,
  value,
  onChange,
}: ChoiceGroupProps<Value>) {
  const { colors } = useTheme()

  return (
    <View style={styles.group}>
      <AppText variant="label" importantForAccessibility="no">
        {label}
      </AppText>
      <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.options}>
        {options.map((option) => {
          const selected = option.value === value
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              aria-checked={selected}
              accessibilityLanguage={option.lang}
              accessibilityLabel={option.accessibilityLabel}
              testID={option.testID}
              onPress={() => onChange(option.value)}
              style={[
                styles.option,
                {
                  borderColor: selected ? colors.primary : colors.input,
                  backgroundColor: selected ? colors.primary : colors.surface,
                },
              ]}
            >
              <AppText
                style={[
                  styles.text,
                  { color: selected ? colors.primaryForeground : colors.foreground },
                ]}
              >
                {option.label}
              </AppText>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  group: { gap: space[2] },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  option: {
    minHeight: MIN_TOUCH_SIZE,
    justifyContent: 'center',
    paddingHorizontal: space[4],
    borderWidth: 1,
    borderRadius: radius.md,
  },
  text: { fontWeight: '500' },
})
