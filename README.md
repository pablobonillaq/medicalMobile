**English** | [Español](README.es.md)

# Medical Mobile

[![CI](https://github.com/pablobonillaq/medicalMobile/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/pablobonillaq/medicalMobile/actions/workflows/ci.yml)
[![E2E](https://github.com/pablobonillaq/medicalMobile/actions/workflows/e2e.yml/badge.svg?branch=main)](https://github.com/pablobonillaq/medicalMobile/actions/workflows/e2e.yml)
[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=pablobonillaq_medicalMobile&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=pablobonillaq_medicalMobile)
[![Coverage](https://sonarcloud.io/api/project_badges/measure?project=pablobonillaq_medicalMobile&metric=coverage)](https://sonarcloud.io/summary/new_code?id=pablobonillaq_medicalMobile)

Mobile app for [Medical API](https://github.com/pablobonillaq/medical-api), the companion of [Medical Web](https://github.com/pablobonillaq/medical-web): patients book and follow their appointments, see their files and chat with the clinic's front desk; doctors check their agenda, schedule and their patients' records. For Android and iOS, accessible, in Spanish and English, with light and dark themes.

> **Status:** in development. Phases 1 to 6 completed (base setup, design system, languages, navigation, data, authentication, public catalog, patient area and their record).

## Tech stack

- **Framework:** React Native 0.89 (CLI, New Architecture) with React 19 and TypeScript (strict)
- **Navigation:** React Navigation (bottom tabs) with react-native-screens
- **State:** Redux Toolkit (slices, thunks) and redux-saga for long-running flows, as in Medical Web
- **Session:** the API's Bearer token in the Keychain (iOS) or the Keystore (Android), with react-native-keychain
- **Validation:** Zod, with Medical Web's schemas
- **Preferences:** AsyncStorage, for the chosen theme and language
- **Files:** react-native-file-access to download them with the session, @react-native-documents/viewer to open them in the phone's viewer, and @react-native-documents/picker and react-native-image-picker to choose them or take a photo
- **Tests:** Jest with React Native Testing Library and MSW, 100% coverage; end-to-end with Maestro on Android
- **Component library:** documented in Storybook (React Native for Web), with accessibility checks (axe)
- **Code quality:** ESLint (`@react-native/eslint-config`) and Prettier, with the same style as Medical Web, and SonarQube Cloud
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

| Command                   | Description                                                            |
| ------------------------- | ---------------------------------------------------------------------- |
| `npm start`               | Starts Metro, the JavaScript bundler                                   |
| `npm run android`         | Builds and opens the app on an Android emulator or phone               |
| `npm run ios`             | Builds and opens the app on an iOS simulator (Mac only)                |
| `npm run typecheck`       | Type-checks the code with TypeScript                                   |
| `npm run lint`            | Lints the code with ESLint                                             |
| `npm run format`          | Formats the code with Prettier                                         |
| `npm run check`           | Runs typecheck, lint, the format check and the tests                   |
| `npm test`                | Runs the tests                                                         |
| `npm run test:coverage`   | Runs the tests with the coverage report, which must stay at 100%       |
| `npm run storybook`       | Opens Storybook on port 6006                                           |
| `npm run build-storybook` | Builds the static Storybook site (`storybook-static/`)                 |
| `npm run e2e`             | Runs the end-to-end tests (Maestro) on the connected emulator or phone |

## Testing

Tests live next to the code they test (`*.test.ts`, `*.test.tsx`) and use Jest with React Native Testing Library: screens are found by role and text, as a screen reader would. Coverage is kept at **100%** of lines, branches, functions and statements, and `npm run test:coverage` fails if any of them drops (`coverageThreshold` in `jest.config.js`).

Requests to the API are answered by **MSW** (`mocks/`), as in Medical Web: a request with no answer fails the test, so no test reaches a real server. The app uses MSW 2, because MSW 3, the version in Medical Web, is published only as ES modules that Jest cannot load in React Native; the API is the same, except that `http` and `HttpResponse` come from `msw` instead of `msw/http`. Sagas are tested with redux-saga-test-plan.

### End-to-end tests

The tests in `e2e/` are **Maestro** flows: they use the app installed on an Android emulator or phone as a person does, tapping and typing, and check the texts on screen. The controls are found by their `testID`, which does not change with the language. Every flow starts with the app as freshly installed, in Spanish. Maestro tests the app from the outside, without reading React Native's internals, so it does not depend on its version (Detox, which does read them, is not compatible with React Native 0.89 yet).

Instead of Medical API, a **fake API** answers (`e2e/fake-api.mjs`), as in Medical Web: no database, fictitious accounts and only what the app asks for today. `npm run e2e` starts and stops it on port 3000, and refuses to run if another server answers there (Medical API, for example).

```bash
# With an emulator open (or a phone connected) and Medical API not running
npm start            # Metro, in another terminal
npm run android      # installs the app; the first time, and whenever the native code changes
npm run e2e
```

The tests use the debug build, with its JavaScript from Metro; `npm run e2e` forwards the phone's ports 8081 (Metro) and 3000 (the fake API) to the computer with `adb reverse`. Maestro is installed on its own, with Java 17 or newer ([instructions](https://docs.maestro.dev/maestro-cli/how-to-install-maestro-cli)). The screenshot and logs of a failed flow go to `artifacts/`. For now they run on Android; iOS will come with the app's release.

### Continuous integration

On every push to `main` and every pull request, [GitHub Actions](.github/workflows/ci.yml) runs the type check, ESLint, the Prettier check, the tests with coverage and the Storybook build. The coverage report is then sent to **SonarQube Cloud**, which checks the Quality Gate (bugs, vulnerabilities, code smells, duplication and coverage of new code). On every push to `main`, [another workflow](.github/workflows/e2e.yml) runs the end-to-end tests on an Android emulator; it takes longer, so it does not run on pull requests.

## Component library

The components in `src/components/ui/` have their stories in Storybook, which shows them in the browser through React Native for Web. The toolbar switches between the light and dark themes and between Spanish and English, and the Accessibility panel runs axe on every story. Components use `aria-*` props (`aria-busy`, `aria-checked`, `aria-hidden`) rather than `accessibilityState`, because both React Native and React Native for Web turn them into what screen readers read.

**Storybook:** https://pablobonillaq.github.io/medicalMobile/ (published on every push to `main`).

```bash
npm run storybook   # http://localhost:6006
```

## Data

As in Medical Web, a Redux Toolkit store holds what the screens share, with thunks for a request and its answer and sagas for long-running flows. `src/api/client.ts` has the same exports as Medical Web's client, so its slices work here unchanged; the differences are that the app calls the API at its own address instead of through `/api`, and that it sends its session as a Bearer token instead of a cookie. A saga checks the API every minute, and sooner after a failure; it pauses while the app is in the background, which saves battery and data. Losing and recovering the connection is announced to screen readers.

## Navigation

A tab bar at the bottom with **Home**, **Account** and **Settings**, and **Appointments** with a patient's session (`src/navigation/app-navigator.tsx`), in the theme's colors: React Navigation gets the app's tokens instead of its own themes. Each screen shows its own title, so the tabs have no header. VoiceOver names each tab in the app's language ("Home, tab, 1 of 3"); on Android, TalkBack says it from the tab role. The Account tab has its own stack of screens (`account-navigator.tsx`): signed out, signing in and creating an account; signed in, the account and, for a patient, their profile and the access log of their record, which open with a header. React Navigation switches between them when the session starts or ends, so the back button never returns to a screen of the previous session. The Home tab has another one (`home-navigator.tsx`): the clinic, and from it its services and its doctors, which open with a header with their title and the back button. The Appointments tab (`appointments-navigator.tsx`) opens each appointment, booking one and moving it to another date or time the same way.

## Catalog

The clinic's services, with how long each one lasts, and its doctors, with their specialty, license number and the services they offer, as in Medical Web: the same Zod schemas (`src/catalog`, adapted from it) keep only what the screens show. Each service leads to its doctors, and the doctors are filtered by service without asking the API anything else; a screen reader hears how many are left. They are read once when each screen opens and again on pull to refresh; if the API fails, the screen says so with a button to try again and keeps what it had. The clinic writes its catalog in Spanish: with the app in English, those texts are marked as Spanish so screen readers pronounce them right.

## Appointments

With a patient's session, the **Appointments** tab shows their appointments as Medical Web does: the upcoming ones, the nearest first, and the past ones, the latest first and 10 at a time. Each appointment is a button that a screen reader reads in full (date and time, service, doctor and status) and opens its details: what, with whom and when, always at the clinic's time (Mexico City), wherever the phone is. From there the patient confirms their attendance or cancels the appointment, with an optional reason, in a dialog that asks for confirmation; with less than 2 hours' notice, the app explains that they need to call the clinic. The rules are Medical Web's (`src/appointments/rules.ts`, copied from it) and the API checks them again. When the session is closed or expires, the app forgets the appointments it read.

**Book appointment** follows Medical Web's steps on a single screen: the service, then a doctor who offers it and the day, and finally one of their free times, with optional notes for the doctor. Each step appears once the one before it has an answer, and changing the service, the doctor or the day forgets what was chosen after it. Instead of a calendar, days are chosen a week at a time, from today to 90 days ahead (`day-picker.tsx`): each day is a radio button with a short label ("Tue, Dec 22") and the screen reader says the whole date. The times are asked of the API each time the day changes (`availability-slice.ts`), and if the person changes the day before the API answers, the earlier answer is dropped. **Change date or time** uses the same steps with the same doctor and service: it starts on the appointment's day and does not offer its current time (`slot-picker.tsx`). If someone took the time first, the app explains it and asks for the times again. After booking or moving the appointment, its details open with a notice that it went well, and the list already shows it in its place by date.

## Profile

From **Account**, a patient opens **My profile**: their contact details and how they want the reminders of their appointments, with the same fields and rules as Medical Web (`src/patients/profile-schema.ts`, copied from it). The phone shows its 10 digits, though the API keeps it with +52. After saving, the form is filled again with what the API gave back. From there, **See who opened my record** shows who of the staff opened or changed their record, the latest first and 20 at a time, at the clinic's time: the doctors' names and only the role of other staff, as the API gives them. When the session is closed or expires, the app forgets the profile and the access log.

## Record

From **My profile**, the patient opens their record as in Medical Web. **My medical history** shows what their doctor recorded: the blood type and each summary, or "Not recorded", and when and by whom it was last changed; only the doctor changes it. **My files** lists the documents of their record, the newest first and 10 at a time, each with its type, size, date, who uploaded it and whether the doctor reviewed it. **Open** downloads the file with the session to the app's private cache, named by its id instead of its original name (`src/medical-records/attachment-files.ts`), and opens it in the phone's viewer, from where it can be shared. If the phone has no app for that type of file or the download fails, the app explains it.

Above the list, the patient **uploads a file** for their doctor to review: a PDF or an image from the phone (**Choose file**, with the system's picker) or a photo taken right then (**Take photo**), with its document type and an optional description. The photo is saved as a JPEG of up to 2048 px on each side, well under the API's 10 MB, and is not kept in the gallery. Medical Web's rules (PDF, JPG, PNG or WebP up to 10 MB) are checked as soon as the file is chosen, so a wrong one is explained before uploading it. The app asks for no camera permission on Android: it uses the phone's camera app. On iOS, `Info.plist` explains what the camera is for.

When the session is closed or expires, or has already ended when the app opens, the downloaded files are deleted (`attachment-files-saga.ts`).

## Settings

The theme and the language are chosen in **Settings** and saved on the phone with AsyncStorage (`src/preferences`), so the app opens as it was left. At launch, the app reads what was saved before showing the first screen; a value it no longer knows is ignored, and if the storage fails it opens with the phone's theme and language, as the first time. AsyncStorage is not encrypted: only preferences go there, never the session, which goes to the Keychain or the Keystore.

## Session

The app signs in with the API's `POST /auth/token`, which returns the token in the body instead of a cookie. The token is kept with react-native-keychain (`src/auth/session-storage.ts`): in the Keychain on iOS and, on Android, encrypted with a key of the Keystore; it can only be read while the phone is unlocked and never goes to a backup or another phone. The Redux store only knows who is signed in and until when; the API client holds the token and sends it as `Authorization: Bearer` with every request.

- **When the app opens:** it reads the saved session. If it already expired it is deleted; otherwise `GET /auth/me` confirms it is still valid and brings the account as it is now. A `401` (invalid session or disabled account) ends it; without a network, the app goes on with the saved one and the next request checks it.
- **Signing in and creating an account:** the forms use Medical Web's Zod schemas (`src/auth`, copied from it), so they check the data with the same rules as the API before sending, and the first field with an error gets the focus. After creating the account the app signs in with it; if that fails, it goes to signing in with a notice.
- **Signing out:** deletes the token from the phone. The API cannot revoke a JWT before it expires (1 hour), but no request sends it again.
- **Patients and doctors only:** a front desk or administrator account is not kept on the phone, and the app explains that it is used on the clinic's website. When the app opens, an account that changed to one of those roles ends the session.
- **Expiry:** 5 minutes before the session ends, a warning (a modal, which screen readers stay inside until it closes) says when it ends and offers to sign in again (WCAG 2.2.1). When it ends, the app deletes the token, goes to the Account tab and says so. A saga counts the time in waits of a minute at most, each worked out again from the clock: the phone stops the app's timers in the background, and this way the warning and the end come on time when the app is back in front. If the API answers `401` to any request with the session (for example, because the account was disabled), the session ends too.

## Design system

The colors are Medical Web's tokens, with the same names and values (`src/theme/tokens.ts`), in a light and a dark theme: the phone's, or the one chosen in the app. Every text color passes 4.5:1 contrast and every border 3:1, in both themes (`tokens.test.ts`). The components in `src/components/ui` take their colors from the theme, never raw values:

- **Text sizes follow the system:** text grows with the font size chosen in the phone's settings, and screens scroll when it does not fit.
- **Touch targets:** at least 48 × 48, the Android guideline, which also covers iOS's 44.
- **Screen readers:** every control has a role and a name. Titles are headers, a loading button says it is busy, and errors are announced.

## Languages

Spanish and English, with the same texts as Medical Web (`src/i18n/dictionaries`, copied from it); the ones only the app uses are in its `mobile` section. The first time, the app opens in the phone's language when it is one of them, and in Spanish otherwise; after that, in the one chosen in Settings. Each language is named in itself, so anyone finds theirs.

## Code shared with Medical Web

What does not depend on the browser or Next.js (Zod schemas, types, texts in Spanish and English, Redux slices, date formats) is copied from Medical Web as each phase needs it. Both projects use the same Prettier style and the same `@/` alias for `src/`, so a copied file needs no changes. Each copied file says so at the top.

## Project structure

```
.github/
└── workflows/
    ├── ci.yml             # CI: types, lint, format, tests with coverage, Storybook and SonarQube
    ├── e2e.yml            # end-to-end tests (Maestro) on an Android emulator
    └── storybook.yml      # publishes Storybook to GitHub Pages
.storybook/                # Storybook: React Native for Web, the theme and language toolbar, axe
android/                   # the Android project (Gradle)
ios/                       # the iOS project (Xcode, CocoaPods)
src/
├── api/
│   └── client.ts          # apiRequest(), apiDownload() and ApiError: requests to the API, with the session token
├── app/
│   └── App.tsx            # root of the app: store, safe area, saved theme and language, status bar and navigation
├── appointments/
│   ├── format.ts          # an appointment's date and time, at the clinic's time (copied from Medical Web)
│   ├── rules.ts           # what the patient may do with an appointment now (copied from Medical Web)
│   └── types.ts           # appointments as the API gives them (copied from Medical Web)
├── auth/
│   ├── login-schema.ts    # the sign-in rules (copied from Medical Web)
│   ├── register-schema.ts # the sign-up rules, the same as the API's (copied from Medical Web)
│   ├── session-storage.ts # the session in the Keychain or the Keystore
│   └── types.ts           # the user and the session (copied from Medical Web)
├── catalog/
│   ├── catalog.ts         # the schemas of services and doctors (adapted from Medical Web)
│   └── format.ts          # a service's duration in the app's language
├── components/
│   ├── api-status.tsx     # says whether the service is available, with a button to try again
│   ├── appointment-card.tsx # an appointment as a button that opens it: date, time, service, doctor and status
│   ├── appointment-status-badge.tsx # an appointment's status, in words and color (copied from Medical Web)
│   ├── day-picker.tsx     # the days to choose from, a week at a time
│   ├── file-upload-form.tsx # uploading a file to the record: document or photo, type and description
│   ├── list-status.tsx    # what a list from the API says while loading, when it fails or when it is empty
│   ├── session-expiry-dialog.tsx # the warning that the session is about to end
│   ├── slot-picker.tsx    # a day and one of the doctor's free times, to book and to move an appointment
│   └── ui/                # accessible base components: text, button, text field, alert, badge, card, screen, choice group, switch, dialog
├── config/
│   ├── clinic.ts          # the clinic's time zone and the notice to change an appointment (copied from Medical Web)
│   └── env.ts             # where the app finds the API
├── i18n/
│   ├── config.ts          # the languages (copied from Medical Web)
│   ├── dictionaries/      # the texts in Spanish and English (copied from Medical Web)
│   ├── i18n.tsx           # I18nProvider and useI18n(): the language in use and its texts
│   └── negotiate.ts       # picks the phone's language, or Spanish (copied from Medical Web)
├── medical-records/
│   ├── attachment-files.ts # downloading a file of the record, opening it in the phone's viewer and deleting the downloaded ones
│   ├── attachment-rules.ts # a file's rules and how it is shown (adapted from Medical Web)
│   ├── pick-file.ts       # choosing a document on the phone or taking a photo
│   └── types.ts           # the medical history and the files as the API gives them (copied from Medical Web)
├── navigation/
│   ├── account-navigator.tsx # the Account tab: signing in and creating an account, or the account
│   ├── appointments-navigator.tsx # the Appointments tab: the patient's appointments, each one, booking and moving
│   ├── home-navigator.tsx # the Home tab: the clinic, its services and its doctors
│   └── app-navigator.tsx  # the tab bar (Home, Appointments, Account, Settings) in the theme's colors
├── patients/
│   ├── profile-schema.ts  # the profile's rules (copied from Medical Web)
│   └── types.ts           # the profile and the accesses to the record (copied from Medical Web)
├── preferences/
│   └── preferences.ts     # the chosen theme and language, saved on the phone (AsyncStorage)
├── screens/
│   ├── access-log-screen.tsx # who of the staff opened or changed the patient's record
│   ├── account-screen.tsx # who is signed in, their profile (patients) and signing out
│   ├── appointment-screen.tsx # one appointment: its details, confirming and cancelling
│   ├── appointments-screen.tsx # the upcoming and the past appointments
│   ├── book-screen.tsx    # booking an appointment: service, doctor and day, and time
│   ├── doctors-screen.tsx # the doctors, filtered by service
│   ├── home-screen.tsx    # the clinic, the service status and the ways to the catalog and the account
│   ├── medical-history-screen.tsx # the patient's medical history
│   ├── my-files-screen.tsx # the files of the patient's record: uploading and opening them
│   ├── profile-screen.tsx # the patient's profile: contact details, reminders and access to the record
│   ├── register-screen.tsx # creating a patient account
│   ├── reschedule-screen.tsx # moving an appointment to another date or time
│   ├── services-screen.tsx # the services and how long each one lasts
│   ├── settings-screen.tsx # the theme and the language
│   └── sign-in-screen.tsx # signing in
├── store/
│   ├── api-health-saga.ts # watches the API, paused while the app is in the background
│   ├── access-log-slice.ts # the accesses to the patient's record, by pages
│   ├── api-status-slice.ts # the API's status and the check asked for by the person (copied from Medical Web)
│   ├── attachment-files-saga.ts # deletes the downloaded files when the session ends
│   ├── appointment-changes-slice.ts # confirming and cancelling an appointment (copied from Medical Web)
│   ├── availability-slice.ts # a doctor's free times on a day
│   ├── booking-slice.ts   # booking an appointment (copied from Medical Web)
│   ├── catalog-slice.ts   # the services and the doctors the API gave
│   ├── hooks.ts           # typed useAppDispatch and useAppSelector (copied from Medical Web)
│   ├── load-status.ts     # the state of something read from the API
│   ├── my-appointments-slice.ts # the patient's appointments: upcoming, past by pages and the open one
│   ├── my-record-slice.ts # the patient's record: medical history, files by pages and uploading them
│   ├── profile-slice.ts   # reading and saving the patient's profile (adapted from Medical Web)
│   ├── reschedule-slice.ts # moving an appointment to another date or time (copied from Medical Web)
│   ├── session-expiry-saga.ts # counts the session's time: the warning and the end (adapted from Medical Web)
│   ├── session-slice.ts   # starting, restoring, ending and expiring the session, and signing up (adapted from Medical Web)
│   ├── store.ts           # makeStore(): the slices and the sagas
│   └── store-provider.tsx # one store for the life of the app, which starts and stops its sagas and ends the session on a 401
├── test/
│   └── render.tsx         # renderWithProviders(): renders inside a store, the theme and the language
└── theme/
    ├── theme.tsx          # ThemeProvider and useTheme(): the phone's theme or the chosen one
    └── tokens.ts          # colors (Medical Web's), spacing, radius and the minimum touch size
e2e/                       # end-to-end flows (Maestro) and the fake API that answers them
index.js                   # registers the app with React Native
jest.setup.js              # mocks for what only exists on a phone (safe area insets, AsyncStorage, Keychain, files, viewers, picker and camera)
jest.setup-after-env.ts    # starts the fake API (MSW) and empties what was saved after every test
mocks/                     # the fake API's answers (MSW), shaped like the real API
scripts/
├── e2e.mjs                # starts the fake API, forwards the ports and runs the Maestro flows
└── gradlew.mjs            # runs Gradle the same way on Windows, macOS and Linux
sonar-project.properties   # SonarQube Cloud: sources, tests and the coverage report
```

## Roadmap

1. ~~Base setup: TypeScript, `@/` alias, ESLint, Prettier, Jest with 100% coverage, CI and connection to the API~~ ✅
2. ~~Design system and languages: tokens from Medical Web, light and dark themes, accessible base components, Spanish and English~~ ✅
3. ~~Navigation and data: React Navigation, Redux Toolkit with sagas, API client, MSW in the tests, saved settings~~ ✅
4. ~~Authentication: Bearer token in the API, Keychain/Keystore, sign in, sign up, sign out and session expiry~~ ✅
5. ~~Public catalog: services and doctors~~ ✅
6. ~~Patient area: profile, booking, my appointments, access log~~ ✅
7. ~~Patient records: medical history and files~~ ✅
8. Chat with the front desk, in real time
9. Doctor area: agenda, weekly schedule and time off
10. Records for doctors: medical history, clinical notes and files
11. Release: icons, splash screen, signing, release builds and end-to-end tests on iOS
