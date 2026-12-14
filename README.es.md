# Medical Mobile

[English](README.md)

App móvil para [Medical API](https://github.com/pablobonillaq/medical-api), compañera de [Medical Web](https://github.com/pablobonillaq/medical-web): los pacientes agendan y siguen sus citas, ven sus archivos y chatean con la recepción de la clínica; los médicos consultan su agenda, su horario y el expediente de sus pacientes. Para Android e iOS, accesible, en español e inglés, con temas claro y oscuro.

> **Estado:** en desarrollo. Fase 1 (configuración base) en curso.

## Tecnologías

- **Framework:** React Native 0.89 (CLI, Nueva Arquitectura) con React 19 y TypeScript (estricto)
- **Pruebas:** Jest con React Native Testing Library, cobertura del 100%
- **Calidad de código:** ESLint (`@react-native/eslint-config`) y Prettier, con el mismo estilo que Medical Web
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

| Comando                 | Descripción                                                                |
| ----------------------- | -------------------------------------------------------------------------- |
| `npm start`             | Inicia Metro, el empaquetador de JavaScript                                |
| `npm run android`       | Compila y abre la app en un emulador o teléfono Android                    |
| `npm run ios`           | Compila y abre la app en un simulador de iOS (solo en Mac)                 |
| `npm run typecheck`     | Verifica los tipos con TypeScript                                          |
| `npm run lint`          | Revisa el código con ESLint                                                |
| `npm run format`        | Formatea el código con Prettier                                            |
| `npm run check`         | Ejecuta typecheck, lint, la revisión de formato y las pruebas              |
| `npm test`              | Ejecuta las pruebas                                                        |
| `npm run test:coverage` | Ejecuta las pruebas con el reporte de cobertura, que debe quedarse en 100% |

## Pruebas

Las pruebas están junto al código que prueban (`*.test.ts`, `*.test.tsx`) y usan Jest con React Native Testing Library: las pantallas se buscan por rol y por texto, como lo haría un lector de pantalla. La cobertura se mantiene en **100%** de líneas, ramas, funciones y sentencias, y `npm run test:coverage` falla si alguna baja (`coverageThreshold` en `jest.config.js`).

### Integración continua

En cada push a `main` y en cada pull request, [GitHub Actions](.github/workflows/ci.yml) ejecuta la verificación de tipos, ESLint, la revisión de Prettier y las pruebas con cobertura.

## Código compartido con Medical Web

Lo que no depende del navegador ni de Next.js (esquemas de Zod, tipos, textos en español e inglés, slices de Redux, formatos de fecha) se copia de Medical Web conforme cada fase lo necesita. Los dos proyectos usan el mismo estilo de Prettier y el mismo alias `@/` para `src/`, así que un archivo copiado no necesita cambios. Cada archivo copiado lo indica al inicio.

## Estructura del proyecto

```
.github/
└── workflows/ci.yml       # CI: tipos, lint, formato y pruebas con cobertura
android/                   # el proyecto de Android (Gradle)
ios/                       # el proyecto de iOS (Xcode, CocoaPods)
src/
├── api/
│   └── health.ts          # getApiStatus(): si la API y su base de datos responden
├── app/
│   └── App.tsx            # raíz de la app: área segura, barra de estado y la primera pantalla
├── components/
│   └── api-status.tsx     # dice si el servicio está disponible
└── config/
    └── env.ts             # dónde encuentra la app a la API
index.js                   # registra la app en React Native
jest.setup.js              # mocks de lo que solo existe en un teléfono (márgenes del área segura)
```

## Plan de desarrollo

1. Configuración base: TypeScript, alias `@/`, ESLint, Prettier, Jest con 100% de cobertura, CI y conexión a la API
2. Sistema de diseño e idiomas: tokens de Medical Web, temas claro y oscuro, componentes base accesibles, español e inglés
3. Navegación y datos: React Navigation, Redux Toolkit con sagas, cliente de la API, MSW en las pruebas
4. Autenticación: token Bearer en la API, Keychain/Keystore, inicio de sesión, registro, cierre de sesión y expiración
5. Catálogo público: servicios y médicos
6. Área del paciente: perfil, agendar, mis citas, registro de accesos
7. Expediente del paciente: historial médico y archivos
8. Chat con recepción en tiempo real
9. Área del médico: agenda, horario semanal y días libres
10. Expediente para el médico: historial médico, notas clínicas y archivos
11. Publicación: íconos, pantalla de inicio, firma, builds de release y pruebas de extremo a extremo
