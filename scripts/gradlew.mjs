// Runs the Android project's Gradle wrapper with the given arguments, on Windows (gradlew.bat)
// and on macOS or Linux (./gradlew), so the same npm scripts work everywhere. One command line
// through the shell, as Windows needs for .bat files
import { spawnSync } from 'node:child_process'

const gradlew = process.platform === 'win32' ? 'gradlew.bat' : './gradlew'
const { status } = spawnSync([gradlew, ...process.argv.slice(2)].join(' '), {
  cwd: 'android',
  stdio: 'inherit',
  shell: true,
})
process.exit(status ?? 1)
