// Where the Express API runs. In development, on this computer: the iOS simulator reaches it as
// localhost, and Android (emulator or phone) does too after `adb reverse tcp:3000 tcp:3000`.
// The production address is set when the app is prepared for release
export const apiUrl = (dev: boolean) =>
  dev ? 'http://localhost:3000' : 'https://api.clinica.example'

export const API_URL = apiUrl(__DEV__)
