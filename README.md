# Medical Mobile

[Español](README.es.md)

Mobile app for [Medical API](https://github.com/pablobonillaq/medical-api), the companion of [Medical Web](https://github.com/pablobonillaq/medical-web): patients book and follow their appointments, see their files and chat with the clinic's front desk; doctors check their agenda, schedule and their patients' records. For Android and iOS, accessible, in Spanish and English, with light and dark themes.

> **Status:** in development. Phase 1 (base setup) completed. Phase 2 (design system and languages) in progress.

## Tech stack

- **Framework:** React Native 0.89 (CLI, New Architecture) with React 19 and TypeScript (strict)
- **Tests:** Jest with React Native Testing Library, 100% coverage
- **Code quality:** ESLint (`@react-native/eslint-config`) and Prettier, with the same style as Medical Web
- **Continuous integration:** GitHub Actions

## Requirements

- Node.js 22.11 or newer
- For Android: JDK 17 and Android Studio (SDK and an emulator, or a phone with USB debugging)
- For iOS: a Mac with Xcode, Ruby and CocoaPods
- [Medical API](https://github.com/pablobonillaq/medical-api) running locally (port 3000)

See React Native's [environment setup](https://reactnative.dev/docs/set-up-your-environment) for each platform.

## Getting started

```bash
git clone <repository-url>
cd medicalMobile
npm install
npm start               # Metro, in its own terminal
```

In another terminal:

```bash
# Android: the emulator or phone reaches the API on this computer as localhost
adb reverse tcp:3000 tcp:3000
npm run android

# iOS (on a Mac): the simulator already reaches localhost
bundle install           # the first time
cd ios && bundle exec pod install && cd ..
npm run ios
```

The first screen says whether the app can reach the API ("Servicio disponible").

### Where the app finds the API

`src/config/env.ts`: `http://localhost:3000` while developing, and the production address in a release build. `adb reverse` has to be run again each time the emulator starts or the phone is plugged in.

## Scripts

| Command                 | Description                                                      |
| ----------------------- | ---------------------------------------------------------------- |
| `npm start`             | Starts Metro, the JavaScript bundler                             |
| `npm run android`       | Builds and opens the app on an Android emulator or phone         |
| `npm run ios`           | Builds and opens the app on an iOS simulator (Mac only)          |
| `npm run typecheck`     | Type-checks the code with TypeScript                             |
| `npm run lint`          | Lints the code with ESLint                                       |
| `npm run format`        | Formats the code with Prettier                                   |
| `npm run check`         | Runs typecheck, lint, the format check and the tests             |
| `npm test`              | Runs the tests                                                   |
| `npm run test:coverage` | Runs the tests with the coverage report, which must stay at 100% |

## Testing

Tests live next to the code they test (`*.test.ts`, `*.test.tsx`) and use Jest with React Native Testing Library: screens are found by role and text, as a screen reader would. Coverage is kept at **100%** of lines, branches, functions and statements, and `npm run test:coverage` fails if any of them drops (`coverageThreshold` in `jest.config.js`).

### Continuous integration

On every push to `main` and every pull request, [GitHub Actions](.github/workflows/ci.yml) runs the type check, ESLint, the Prettier check and the tests with coverage.

## Design system

The colors are Medical Web's tokens, with the same names and values (`src/theme/tokens.ts`), in a light and a dark theme: the phone's, or the one chosen in the app. Every text color passes 4.5:1 contrast and every border 3:1, in both themes (`tokens.test.ts`). The components in `src/components/ui` take their colors from the theme, never raw values:

- **Text sizes follow the system:** text grows with the font size chosen in the phone's settings, and screens scroll when it does not fit.
- **Touch targets:** at least 48 × 48, the Android guideline, which also covers iOS's 44.
- **Screen readers:** every control has a role and a name. Titles are headers, a loading button says it is busy, and errors are announced.

## Languages

Spanish and English, with the same texts as Medical Web (`src/i18n/dictionaries`, copied from it). The app opens in the phone's language when it is one of them, and in Spanish otherwise. Each language is named in itself, so anyone finds theirs.

## Code shared with Medical Web

What does not depend on the browser or Next.js (Zod schemas, types, texts in Spanish and English, Redux slices, date formats) is copied from Medical Web as each phase needs it. Both projects use the same Prettier style and the same `@/` alias for `src/`, so a copied file needs no changes. Each copied file says so at the top.

## Project structure

```
.github/
└── workflows/ci.yml       # CI: types, lint, format and tests with coverage
android/                   # the Android project (Gradle)
ios/                       # the iOS project (Xcode, CocoaPods)
src/
├── api/
│   └── health.ts          # getApiStatus(): whether the API and its database answer
├── app/
│   └── App.tsx            # root of the app: safe area, theme, language and status bar
├── components/
│   ├── api-status.tsx     # says whether the service is available
│   └── ui/                # accessible base components: text, button, text field, alert, badge, card, screen, choice group
├── config/
│   └── env.ts             # where the app finds the API
├── i18n/
│   ├── config.ts          # the languages (copied from Medical Web)
│   ├── dictionaries/      # the texts in Spanish and English (copied from Medical Web)
│   ├── i18n.tsx           # I18nProvider and useI18n(): the language in use and its texts
│   └── negotiate.ts       # picks the phone's language, or Spanish (copied from Medical Web)
├── screens/
│   └── home-screen.tsx    # the clinic, the service status, and the theme and language
├── test/
│   └── render.tsx         # renderWithProviders(): renders inside the theme and the language
└── theme/
    ├── theme.tsx          # ThemeProvider and useTheme(): the phone's theme or the chosen one
    └── tokens.ts          # colors (Medical Web's), spacing, radius and the minimum touch size
index.js                   # registers the app with React Native
jest.setup.js              # mocks for what only exists on a phone (safe area insets)
```

## Roadmap

1. ~~Base setup: TypeScript, `@/` alias, ESLint, Prettier, Jest with 100% coverage, CI and connection to the API~~ ✅
2. Design system and languages: tokens from Medical Web, light and dark themes, accessible base components, Spanish and English
3. Navigation and data: React Navigation, Redux Toolkit with sagas, API client, MSW in the tests
4. Authentication: Bearer token in the API, Keychain/Keystore, sign in, sign up, sign out and session expiry
5. Public catalog: services and doctors
6. Patient area: profile, booking, my appointments, access log
7. Patient records: medical history and files
8. Chat with the front desk, in real time
9. Doctor area: agenda, weekly schedule and time off
10. Records for doctors: medical history, clinical notes and files
11. Release: icons, splash screen, signing, release builds and end-to-end tests
