import { useState, type Ref } from 'react'
import {
  StyleSheet,
  TextInput,
  View,
  type TextInputInstance,
  type TextInputProps,
} from 'react-native'
import { useTheme } from '@/theme/theme'
import { MIN_TOUCH_SIZE, radius, space } from '@/theme/tokens'
import { AppText } from './app-text'

type TextFieldProps = Omit<TextInputProps, 'style'> & {
  label: string
  hint?: string
  error?: string
  // To move the focus to the box, e.g. to the first field with an error
  ref?: Ref<TextInputInstance>
}

// A labeled text box. Screen readers hear the label as its name and the error (first) and the
// hint as its description; the error is also announced when it appears. The border is the
// input color, 3:1 on the background, and the danger color when there is an error
export function TextField({ label, hint, error, ref, onFocus, onBlur, ...props }: TextFieldProps) {
  const { colors } = useTheme()
  const [focused, setFocused] = useState(false)
  const description = [error && `Error: ${error}`, hint].filter(Boolean).join(' ')

  return (
    <View style={styles.field}>
      <AppText variant="label" importantForAccessibility="no">
        {label}
      </AppText>
      <TextInput
        ref={ref}
        accessibilityLabel={label}
        accessibilityHint={description || undefined}
        placeholderTextColor={colors.mutedForeground}
        style={[
          styles.input,
          {
            color: colors.foreground,
            backgroundColor: colors.surface,
            borderColor: error ? colors.danger : focused ? colors.ring : colors.input,
          },
          focused && styles.focused,
        ]}
        {...props}
        onFocus={(event) => {
          setFocused(true)
          onFocus?.(event)
        }}
        onBlur={(event) => {
          setFocused(false)
          onBlur?.(event)
        }}
      />
      {error && (
        <AppText accessibilityLiveRegion="polite" style={{ color: colors.danger }}>
          {error}
        </AppText>
      )}
      {hint && <AppText variant="muted">{hint}</AppText>}
    </View>
  )
}

const styles = StyleSheet.create({
  field: { gap: space[1] },
  input: {
    minHeight: MIN_TOUCH_SIZE,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: space[3],
    fontSize: 16,
  },
  // A thicker border while typing: the focus is visible without relying on color alone
  focused: { borderWidth: 2 },
})
