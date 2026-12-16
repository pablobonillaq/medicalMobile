[English](README.md) | **Español**

# Medical Mobile

[![CI](https://github.com/pablobonillaq/medicalMobile/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/pablobonillaq/medicalMobile/actions/workflows/ci.yml)
[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=pablobonillaq_medicalMobile&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=pablobonillaq_medicalMobile)
[![Coverage](https://sonarcloud.io/api/project_badges/measure?project=pablobonillaq_medicalMobile&metric=coverage)](https://sonarcloud.io/summary/new_code?id=pablobonillaq_medicalMobile)

App móvil para [Medical API](https://github.com/pablobonillaq/medical-api), compañera de [Medical Web](https://github.com/pablobonillaq/medical-web): los pacientes agendan y siguen sus citas, ven sus archivos y chatean con la recepción de la clínica; los médicos consultan su agenda, su horario y el expediente de sus pacientes. Para Android e iOS, accesible, en español e inglés, con temas claro y oscuro.

> **Estado:** en desarrollo. Fases 1 a 3 completadas (configuración base, sistema de diseño, idiomas, navegación y datos). Fase 4 (autenticación) en curso: la API ya acepta el token Bearer de la app.

## Tecnologías

- **Framework:** React Native 0.89 (CLI, Nueva Arquitectura) con React 19 y TypeScript (estricto)
- **Navegación:** React Navigation (pestañas inferiores) con react-native-screens
- **Estado:** Redux Toolkit (slices, thunks) y redux-saga para los flujos de larga duración, como en Medical Web
- **Preferencias:** AsyncStorage, para el tema y el idioma elegidos
- **Pruebas:** Jest con React Native Testing Library y MSW, cobertura del 100%
- **Librería de componentes:** documentada en Storybook (React Native for Web), con revisiones de accesibilidad (axe)
- **Calidad de código:** ESLint (`@react-native/eslint-config`) y Prettier, con el mismo estilo que Medical Web, y SonarQube Cloud
- **Integración continua:** GitHub Actions

## Requisitos

- Node.js 22.11 o más reciente
- Para Android: JDK 17 y Android Studio (el SDK y un emulador, o un teléfono con depuración USB)
- Para iOS: una Mac con Xcode, Ruby y CocoaPods
- [Medical API](https://github.com/pablobonillaq/medical-api) corriendo localmente (puerto 3000)

Consulta la [preparación del entorno](https://reactnative.dev/docs/set-up-your-environment) de React Native para cada plataforma.

## Instalación

```bash
git clone <url-del-repositorio>
cd medicalMobile
npm install
npm start               # Metro, en su propia terminal
```

En otra terminal:

```bash
# Android: el emulador o el teléfono llega a la API de esta computadora como localhost
adb reverse tcp:3000 tcp:3000
npm run android

# iOS (en una Mac): el simulador ya llega a localhost
bundle install           # la primera vez
cd ios && bundle exec pod install && cd ..
npm run ios
```

La primera pantalla dice si la app llega a la API ("Servicio disponible").

### Dónde encuentra la app a la API

`src/config/env.ts`: `http://localhost:3000` durante el desarrollo, y la dirección de producción en un build de release. `adb reverse` hay que ejecutarlo de nuevo cada vez que se inicia el emulador o se conecta el teléfono.

## Scripts

| Comando                   | Descripción                                                                |
| ------------------------- | -------------------------------------------------------------------------- |
| `npm start`               | Inicia Metro, el empaquetador de JavaScript                                |
| `npm run android`         | Compila y abre la app en un emulador o teléfono Android                    |
| `npm run ios`             | Compila y abre la app en un simulador de iOS (solo en Mac)                 |
| `npm run typecheck`       | Verifica los tipos con TypeScript                                          |
| `npm run lint`            | Revisa el código con ESLint                                                |
| `npm run format`          | Formatea el código con Prettier                                            |
| `npm run check`           | Ejecuta typecheck, lint, la revisión de formato y las pruebas              |
| `npm test`                | Ejecuta las pruebas                                                        |
| `npm run test:coverage`   | Ejecuta las pruebas con el reporte de cobertura, que debe quedarse en 100% |
| `npm run storybook`       | Abre Storybook en el puerto 6006                                           |
| `npm run build-storybook` | Genera el sitio estático de Storybook (`storybook-static/`)                |

## Pruebas

Las pruebas están junto al código que prueban (`*.test.ts`, `*.test.tsx`) y usan Jest con React Native Testing Library: las pantallas se buscan por rol y por texto, como lo haría un lector de pantalla. La cobertura se mantiene en **100%** de líneas, ramas, funciones y sentencias, y `npm run test:coverage` falla si alguna baja (`coverageThreshold` en `jest.config.js`).

Las peticiones a la API las responde **MSW** (`mocks/`), como en Medical Web: una petición sin respuesta hace fallar la prueba, así ninguna prueba llega a un servidor real. La app usa MSW 2, porque MSW 3, la versión de Medical Web, se publica solo como módulos ES que Jest no puede cargar en React Native; la API es la misma, salvo que `http` y `HttpResponse` vienen de `msw` en lugar de `msw/http`. Las sagas se prueban con redux-saga-test-plan.

### Integración continua

En cada push a `main` y en cada pull request, [GitHub Actions](.github/workflows/ci.yml) ejecuta la verificación de tipos, ESLint, la revisión de Prettier, las pruebas con cobertura y el build de Storybook. Después envía el reporte de cobertura a **SonarQube Cloud**, que evalúa el Quality Gate (bugs, vulnerabilidades, code smells, duplicación y cobertura del código nuevo).

## Librería de componentes

Los componentes de `src/components/ui/` tienen sus historias en Storybook, que los muestra en el navegador con React Native for Web. La barra de herramientas cambia entre el tema claro y el oscuro y entre español e inglés, y el panel de Accesibilidad ejecuta axe en cada historia. Los componentes usan props `aria-*` (`aria-busy`, `aria-checked`, `aria-hidden`) en lugar de `accessibilityState`, porque tanto React Native como React Native for Web los convierten en lo que leen los lectores de pantalla.

**Storybook:** https://pablobonillaq.github.io/medicalMobile/ (se publica en cada push a `main`).

```bash
npm run storybook   # http://localhost:6006
```

## Datos

Como en Medical Web, un store de Redux Toolkit guarda lo que comparten las pantallas, con thunks para una petición y su respuesta y sagas para los flujos de larga duración. `src/api/client.ts` tiene las mismas exportaciones que el cliente de Medical Web, así que sus slices funcionan aquí sin cambios; la diferencia es que la app llama a la API en su propia dirección en lugar de pasar por `/api`. Una saga revisa la API cada minuto, y antes después de una falla; se pausa mientras la app está en segundo plano, lo que ahorra batería y datos. Perder y recuperar la conexión se anuncia a los lectores de pantalla.

## Navegación

Una barra de pestañas abajo con **Inicio** y **Ajustes** (`src/navigation/app-navigator.tsx`), en los colores del tema: React Navigation recibe los tokens de la app en lugar de sus temas propios. Cada pantalla muestra su propio título, así que las pestañas no tienen encabezado. VoiceOver nombra cada pestaña en el idioma de la app ("Inicio, pestaña 1 de 2"); en Android, TalkBack lo dice a partir del rol de pestaña.

## Ajustes

El tema y el idioma se eligen en **Ajustes** y se guardan en el teléfono con AsyncStorage (`src/preferences`), así que la app abre como se dejó. Al iniciar, la app lee lo guardado antes de mostrar la primera pantalla; un valor que ya no conoce se ignora, y si el almacenamiento falla abre con el tema y el idioma del teléfono, como la primera vez. AsyncStorage no está cifrado: ahí solo van preferencias, nunca la sesión, que irá en el Keychain o el Keystore.

## Sistema de diseño

Los colores son los tokens de Medical Web, con los mismos nombres y valores (`src/theme/tokens.ts`), en un tema claro y uno oscuro: el del teléfono o el que se elija en la app. Cada color de texto pasa un contraste de 4.5:1 y cada borde 3:1, en los dos temas (`tokens.test.ts`). Los componentes de `src/components/ui` toman sus colores del tema, nunca valores sueltos:

- **Tamaño del texto del sistema:** el texto crece con el tamaño de letra elegido en los ajustes del teléfono, y las pantallas se desplazan cuando no cabe.
- **Zonas táctiles:** de al menos 48 × 48, la guía de Android, que también cubre los 44 de iOS.
- **Lectores de pantalla:** cada control tiene rol y nombre. Los títulos son encabezados, un botón que carga dice que está ocupado y los errores se anuncian.

## Idiomas

Español e inglés, con los mismos textos que Medical Web (`src/i18n/dictionaries`, copiados de ahí); los que solo usa la app están en su sección `mobile`. La primera vez, la app abre en el idioma del teléfono cuando es uno de ellos, y en español si no; después, en el que se eligió en Ajustes. Cada idioma se nombra en sí mismo, para que cualquiera encuentre el suyo.

## Código compartido con Medical Web

Lo que no depende del navegador ni de Next.js (esquemas de Zod, tipos, textos en español e inglés, slices de Redux, formatos de fecha) se copia de Medical Web conforme cada fase lo necesita. Los dos proyectos usan el mismo estilo de Prettier y el mismo alias `@/` para `src/`, así que un archivo copiado no necesita cambios. Cada archivo copiado lo indica al inicio.

## Estructura del proyecto

```
.github/
└── workflows/
    ├── ci.yml             # CI: tipos, lint, formato, pruebas con cobertura, Storybook y SonarQube
    └── storybook.yml      # publica Storybook en GitHub Pages
.storybook/                # Storybook: React Native for Web, la barra de tema e idioma, axe
android/                   # el proyecto de Android (Gradle)
ios/                       # el proyecto de iOS (Xcode, CocoaPods)
src/
├── api/
│   └── client.ts          # apiRequest() y ApiError: peticiones JSON a la API (las exportaciones del cliente de Medical Web)
├── app/
│   └── App.tsx            # raíz de la app: store, área segura, tema e idioma guardados, barra de estado y navegación
├── components/
│   ├── api-status.tsx     # dice si el servicio está disponible, con un botón para reintentar
│   └── ui/                # componentes base accesibles: texto, botón, campo de texto, aviso, insignia, tarjeta, pantalla, grupo de opciones
├── config/
│   └── env.ts             # dónde encuentra la app a la API
├── i18n/
│   ├── config.ts          # los idiomas (copiado de Medical Web)
│   ├── dictionaries/      # los textos en español e inglés (copiados de Medical Web)
│   ├── i18n.tsx           # I18nProvider y useI18n(): el idioma en uso y sus textos
│   └── negotiate.ts       # elige el idioma del teléfono, o español (copiado de Medical Web)
├── navigation/
│   └── app-navigator.tsx  # la barra de pestañas (Inicio, Ajustes) en los colores del tema
├── preferences/
│   └── preferences.ts     # el tema y el idioma elegidos, guardados en el teléfono (AsyncStorage)
├── screens/
│   ├── home-screen.tsx    # la clínica y el estado del servicio
│   └── settings-screen.tsx # el tema y el idioma
├── store/
│   ├── api-health-saga.ts # vigila la API, en pausa mientras la app está en segundo plano
│   ├── api-status-slice.ts # el estado de la API y la revisión que pide la persona (copiado de Medical Web)
│   ├── hooks.ts           # useAppDispatch y useAppSelector con tipos (copiado de Medical Web)
│   ├── store.ts           # makeStore(): los slices y las sagas
│   └── store-provider.tsx # un solo store mientras la app vive, que inicia y detiene sus sagas
├── test/
│   └── render.tsx         # renderWithProviders(): renderiza dentro de un store, el tema y el idioma
└── theme/
    ├── theme.tsx          # ThemeProvider y useTheme(): el tema del teléfono o el elegido
    └── tokens.ts          # colores (los de Medical Web), espacios, radios y el tamaño táctil mínimo
index.js                   # registra la app en React Native
jest.setup.js              # mocks de lo que solo existe en un teléfono (márgenes del área segura, AsyncStorage)
jest.setup-after-env.ts    # inicia la API falsa (MSW) y vacía lo guardado después de cada prueba
mocks/                     # las respuestas de la API falsa (MSW), con la forma de la API real
sonar-project.properties   # SonarQube Cloud: código, pruebas y el reporte de cobertura
```

## Plan de desarrollo

1. ~~Configuración base: TypeScript, alias `@/`, ESLint, Prettier, Jest con 100% de cobertura, CI y conexión a la API~~ ✅
2. ~~Sistema de diseño e idiomas: tokens de Medical Web, temas claro y oscuro, componentes base accesibles, español e inglés~~ ✅
3. ~~Navegación y datos: React Navigation, Redux Toolkit con sagas, cliente de la API, MSW en las pruebas, ajustes guardados~~ ✅
4. Autenticación: token Bearer en la API, Keychain/Keystore, inicio de sesión, registro, cierre de sesión y expiración
5. Catálogo público: servicios y médicos
6. Área del paciente: perfil, agendar, mis citas, registro de accesos
7. Expediente del paciente: historial médico y archivos
8. Chat con recepción en tiempo real
9. Área del médico: agenda, horario semanal y días libres
10. Expediente para el médico: historial médico, notas clínicas y archivos
11. Publicación: íconos, pantalla de inicio, firma, builds de release y pruebas de extremo a extremo
