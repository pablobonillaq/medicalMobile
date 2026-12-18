// The end-to-end tests: starts the fake API (e2e/fake-api.mjs), forwards the phone's ports 8081
// (Metro) and 3000 (the API) to this computer, as the app expects in development, runs the Maestro
// flows of e2e/ and stops the API. Extra arguments go to `maestro test`
import { spawn, spawnSync } from 'node:child_process'
import path from 'node:path'

// One command line through the shell: Windows needs it for maestro.bat
const run = (...parts) => spawnSync(parts.join(' '), { stdio: 'inherit', shell: true }).status

// adb from the Android SDK, as Android Studio installs it, or the one in the PATH
const sdk = process.env.ANDROID_HOME ?? process.env.ANDROID_SDK_ROOT
const adb = sdk ? `"${path.join(sdk, 'platform-tools', 'adb')}"` : 'adb'

// Waits until the fake API answers, and checks that it is the fake one (X-Fake-Api), so the
// tests never sign up accounts in medical-api
const waitForFakeApi = async (fakeApi) => {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    if (fakeApi.exitCode !== null) throw new Error('The fake API could not start (see above)')
    const response = await fetch('http://localhost:3000/health').catch(() => undefined)
    if (response?.headers.get('x-fake-api')) return
    if (response) throw new Error('Port 3000 answers, but it is not the fake API: stop medical-api')
    await new Promise((resolve) => setTimeout(resolve, 200))
  }
  throw new Error('The fake API did not answer in 10 seconds')
}

const fakeApi = spawn(process.execPath, ['e2e/fake-api.mjs'], { stdio: 'inherit' })
let status = 1
try {
  await waitForFakeApi(fakeApi)
  for (const port of [8081, 3000]) {
    if (run(adb, 'reverse', `tcp:${port}`, `tcp:${port}`) !== 0) {
      throw new Error('adb found no emulator or phone: open one first (adb devices lists them)')
    }
  }
  // A screenshot and the logs of each failed flow go to artifacts/
  status = run('maestro', 'test', 'e2e', '--debug-output', 'artifacts', ...process.argv.slice(2))
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
} finally {
  fakeApi.kill()
}
process.exit(status ?? 1)
