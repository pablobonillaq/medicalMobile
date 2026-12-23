[English](README.md) | **Español**

# Medical Mobile

[![CI](https://github.com/pablobonillaq/medicalMobile/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/pablobonillaq/medicalMobile/actions/workflows/ci.yml)
[![E2E](https://github.com/pablobonillaq/medicalMobile/actions/workflows/e2e.yml/badge.svg?branch=main)](https://github.com/pablobonillaq/medicalMobile/actions/workflows/e2e.yml)
[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=pablobonillaq_medicalMobile&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=pablobonillaq_medicalMobile)
[![Coverage](https://sonarcloud.io/api/project_badges/measure?project=pablobonillaq_medicalMobile&metric=coverage)](https://sonarcloud.io/summary/new_code?id=pablobonillaq_medicalMobile)

App móvil para [Medical API](https://github.com/pablobonillaq/medical-api), compañera de [Medical Web](https://github.com/pablobonillaq/medical-web): los pacientes agendan y siguen sus citas, ven sus archivos y chatean con la recepción de la clínica; los médicos consultan su agenda, su horario y el expediente de sus pacientes. Para Android e iOS, accesible, en español e inglés, con temas claro y oscuro.

> **Estado:** en desarrollo. Fases 1 a 6 completadas (configuración base, sistema de diseño, idiomas, navegación, datos, autenticación, catálogo público, área del paciente y su expediente).

## Tecnologías

- **Framework:** React Native 0.89 (CLI, Nueva Arquitectura) con React 19 y TypeScript (estricto)
- **Navegación:** React Navigation (pestañas inferiores) con react-native-screens
- **Estado:** Redux Toolkit (slices, thunks) y redux-saga para los flujos de larga duración, como en Medical Web
- **Sesión:** token Bearer de la API en el Keychain (iOS) o el Keystore (Android), con react-native-keychain
- **Validación:** Zod, con los esquemas de Medical Web
- **Preferencias:** AsyncStorage, para el tema y el idioma elegidos
- **Archivos:** react-native-file-access para descargarlos con la sesión, @react-native-documents/viewer para abrirlos con el visor del teléfono, y @react-native-documents/picker y react-native-image-picker para elegirlos o tomar una foto
- **Pruebas:** Jest con React Native Testing Library y MSW, cobertura del 100%; de extremo a extremo con Maestro en Android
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

| Comando                   | Descripción                                                                            |
| ------------------------- | -------------------------------------------------------------------------------------- |
| `npm start`               | Inicia Metro, el empaquetador de JavaScript                                            |
| `npm run android`         | Compila y abre la app en un emulador o teléfono Android                                |
| `npm run ios`             | Compila y abre la app en un simulador de iOS (solo en Mac)                             |
| `npm run typecheck`       | Verifica los tipos con TypeScript                                                      |
| `npm run lint`            | Revisa el código con ESLint                                                            |
| `npm run format`          | Formatea el código con Prettier                                                        |
| `npm run check`           | Ejecuta typecheck, lint, la revisión de formato y las pruebas                          |
| `npm test`                | Ejecuta las pruebas                                                                    |
| `npm run test:coverage`   | Ejecuta las pruebas con el reporte de cobertura, que debe quedarse en 100%             |
| `npm run storybook`       | Abre Storybook en el puerto 6006                                                       |
| `npm run build-storybook` | Genera el sitio estático de Storybook (`storybook-static/`)                            |
| `npm run e2e`             | Ejecuta las pruebas de extremo a extremo (Maestro) en el emulador o teléfono conectado |

## Pruebas

Las pruebas están junto al código que prueban (`*.test.ts`, `*.test.tsx`) y usan Jest con React Native Testing Library: las pantallas se buscan por rol y por texto, como lo haría un lector de pantalla. La cobertura se mantiene en **100%** de líneas, ramas, funciones y sentencias, y `npm run test:coverage` falla si alguna baja (`coverageThreshold` en `jest.config.js`).

Las peticiones a la API las responde **MSW** (`mocks/`), como en Medical Web: una petición sin respuesta hace fallar la prueba, así ninguna prueba llega a un servidor real. La app usa MSW 2, porque MSW 3, la versión de Medical Web, se publica solo como módulos ES que Jest no puede cargar en React Native; la API es la misma, salvo que `http` y `HttpResponse` vienen de `msw` en lugar de `msw/http`. Las sagas se prueban con redux-saga-test-plan.

### Pruebas de extremo a extremo

Las pruebas de `e2e/` son flujos de **Maestro**: usan la app instalada en un emulador o teléfono Android como una persona, tocando la pantalla y escribiendo, y revisan los textos que se ven. Los controles se buscan por su `testID`, que no cambia con el idioma. Cada flujo empieza con la app como recién instalada y en español. Maestro prueba la app desde fuera, sin leer piezas internas de React Native, así que no depende de su versión (Detox, que sí las lee, todavía no es compatible con React Native 0.89).

En lugar de Medical API, responde una **API falsa** (`e2e/fake-api.mjs`), como en Medical Web: sin base de datos, con cuentas ficticias y solo lo que la app pide hoy. `npm run e2e` la inicia y la detiene, en el puerto 3000, y se niega a correr si ahí responde otro servidor (por ejemplo, Medical API).

```bash
# Con un emulador abierto (o un teléfono conectado) y sin Medical API corriendo
npm start            # Metro, en otra terminal
npm run android      # instala la app; la primera vez, y cuando cambie el código nativo
npm run e2e
```

Las pruebas usan el build de desarrollo, con el JavaScript de Metro; `npm run e2e` redirige los puertos 8081 (Metro) y 3000 (la API falsa) del teléfono a la computadora con `adb reverse`. Maestro se instala aparte, con Java 17 o más reciente ([instrucciones](https://docs.maestro.dev/maestro-cli/how-to-install-maestro-cli)). La captura y los registros de un flujo que falla quedan en `artifacts/`. Por ahora corren en Android; iOS se agregará con la publicación de la app.

### Integración continua

En cada push a `main` y en cada pull request, [GitHub Actions](.github/workflows/ci.yml) ejecuta la verificación de tipos, ESLint, la revisión de Prettier, las pruebas con cobertura y el build de Storybook. Después envía el reporte de cobertura a **SonarQube Cloud**, que evalúa el Quality Gate (bugs, vulnerabilidades, code smells, duplicación y cobertura del código nuevo). En cada push a `main`, [otro workflow](.github/workflows/e2e.yml) corre las pruebas de extremo a extremo en un emulador de Android; tarda más, por eso no corre en los pull requests.

## Librería de componentes

Los componentes de `src/components/ui/` tienen sus historias en Storybook, que los muestra en el navegador con React Native for Web. La barra de herramientas cambia entre el tema claro y el oscuro y entre español e inglés, y el panel de Accesibilidad ejecuta axe en cada historia. Los componentes usan props `aria-*` (`aria-busy`, `aria-checked`, `aria-hidden`) en lugar de `accessibilityState`, porque tanto React Native como React Native for Web los convierten en lo que leen los lectores de pantalla.

**Storybook:** https://pablobonillaq.github.io/medicalMobile/ (se publica en cada push a `main`).

```bash
npm run storybook   # http://localhost:6006
```

## Datos

Como en Medical Web, un store de Redux Toolkit guarda lo que comparten las pantallas, con thunks para una petición y su respuesta y sagas para los flujos de larga duración. `src/api/client.ts` tiene las mismas exportaciones que el cliente de Medical Web, así que sus slices funcionan aquí sin cambios; las diferencias son que la app llama a la API en su propia dirección en lugar de pasar por `/api`, y que envía su sesión como token Bearer en lugar de una cookie. Una saga revisa la API cada minuto, y antes después de una falla; se pausa mientras la app está en segundo plano, lo que ahorra batería y datos. Perder y recuperar la conexión se anuncia a los lectores de pantalla.

## Navegación

Una barra de pestañas abajo con **Inicio**, **Cuenta** y **Ajustes**, y **Citas** con la sesión de un paciente (`src/navigation/app-navigator.tsx`), en los colores del tema: React Navigation recibe los tokens de la app en lugar de sus temas propios. Cada pantalla muestra su propio título, así que las pestañas no tienen encabezado. VoiceOver nombra cada pestaña en el idioma de la app ("Inicio, pestaña 1 de 3"); en Android, TalkBack lo dice a partir del rol de pestaña. La pestaña Cuenta tiene su propia pila de pantallas (`account-navigator.tsx`): sin sesión, iniciar sesión y crear cuenta; con sesión, la cuenta y, para un paciente, su perfil y el registro de accesos a su expediente, que se abren con encabezado. React Navigation cambia entre ellas cuando la sesión empieza o termina, así que el botón de atrás nunca regresa a una pantalla de la sesión anterior. La pestaña Inicio tiene otra (`home-navigator.tsx`): la clínica, y desde ahí sus servicios y sus médicos, que se abren con un encabezado con su título y el botón de atrás. La pestaña Citas (`appointments-navigator.tsx`) abre de la misma forma cada cita, agendar una y cambiarla de fecha u hora.

## Catálogo

Los servicios de la clínica, con lo que dura cada uno, y sus médicos, con su especialidad, su cédula profesional y los servicios que ofrecen, como en Medical Web: los mismos esquemas de Zod (`src/catalog`, adaptados de ahí) dejan solo lo que muestran las pantallas. Cada servicio lleva a sus médicos, y los médicos se filtran por servicio sin pedir nada más a la API; un lector de pantalla oye cuántos quedan. Se leen una vez al abrir cada pantalla y de nuevo al deslizar hacia abajo; si la API falla, la pantalla lo dice con un botón para reintentar y conserva lo último que tenía. La clínica escribe su catálogo en español: con la app en inglés, esos textos se marcan como español para que los lectores de pantalla los pronuncien bien.

## Citas

Con la sesión de un paciente, la pestaña **Citas** muestra sus citas como en Medical Web: las próximas, la más cercana primero, y las anteriores, la más reciente primero y de 10 en 10. Cada cita es un botón que un lector de pantalla lee completo (fecha y hora, servicio, médico y estado) y abre su detalle: qué, con quién y cuándo, siempre a la hora de la clínica (Ciudad de México), sin importar dónde esté el teléfono. Desde ahí el paciente confirma su asistencia o cancela la cita, con un motivo opcional, en un diálogo que pide confirmación; con menos de 2 horas de anticipación, la app explica que hay que llamar a la clínica. Las reglas son las de Medical Web (`src/appointments/rules.ts`, copiado de ahí) y la API las vuelve a revisar. Al cerrar o expirar la sesión, la app olvida las citas leídas.

**Agendar cita** sigue los pasos de Medical Web en una sola pantalla: el servicio, después un médico que lo ofrece y el día, y al final uno de sus horarios libres, con notas opcionales para el médico. Cada paso aparece cuando el anterior tiene respuesta, y cambiar el servicio, el médico o el día olvida lo elegido después. En lugar de un calendario, los días se eligen una semana a la vez, desde hoy y hasta 90 días después (`day-picker.tsx`): cada día es un botón de opción con una etiqueta corta ("mar, 22 dic") y el lector de pantalla dice la fecha completa. Los horarios se piden a la API cada vez que cambia el día (`availability-slice.ts`), y si la persona cambia de día antes de que la API conteste, la respuesta anterior se descarta. **Cambiar fecha u hora** usa los mismos pasos con el mismo médico y servicio: empieza en el día de la cita y no ofrece su hora actual (`slot-picker.tsx`). Si alguien tomó el horario primero, la app lo explica y vuelve a pedir los horarios. Después de agendar o cambiar la cita, se abre su detalle con el aviso de que salió bien, y la lista ya la muestra en su lugar por fecha.

## Perfil

Desde **Cuenta**, un paciente abre **Mi perfil**: sus datos de contacto y cómo quiere recibir los recordatorios de sus citas, con los mismos campos y reglas que Medical Web (`src/patients/profile-schema.ts`, copiado de ahí). El teléfono se muestra con sus 10 dígitos, aunque la API lo guarda con +52. Al guardar, el formulario se vuelve a llenar con lo que devolvió la API. Desde ahí, **Ver quién consultó mi expediente** muestra quién del personal abrió o cambió su expediente, del más reciente al más antiguo y de 20 en 20, a la hora de la clínica: el nombre de los médicos y solo el rol del resto del personal, como lo devuelve la API. Al cerrar o expirar la sesión, la app olvida el perfil y los accesos.

## Expediente

Desde **Mi perfil**, el paciente abre su expediente como en Medical Web. **Mis antecedentes médicos** muestra lo que registró su médico: el tipo de sangre y cada resumen, o "Sin registrar", y cuándo y quién los cambió por última vez; solo el médico los cambia. **Mis archivos** lista los documentos de su expediente, del más reciente al más antiguo y de 10 en 10, cada uno con su tipo, tamaño, fecha, quién lo subió y si el médico ya lo revisó. **Abrir** descarga el archivo con la sesión a la caché privada de la app, con su id como nombre en lugar del nombre original (`src/medical-records/attachment-files.ts`), y lo abre con el visor del teléfono, desde donde se puede compartir. Si el teléfono no tiene una app para ese tipo de archivo o la descarga falla, la app lo explica.

Arriba de la lista, el paciente **sube un archivo** para que su médico lo revise: un PDF o una imagen del teléfono (**Elegir archivo**, con el selector del sistema) o una foto que toma en ese momento (**Tomar foto**), con su tipo de documento y una descripción opcional. La foto se guarda como JPEG de hasta 2048 px por lado, bien por debajo de los 10 MB de la API, y no queda en la galería. Las reglas de Medical Web (PDF, JPG, PNG o WebP de hasta 10 MB) se revisan en cuanto se elige el archivo, así que uno equivocado se explica antes de subirlo. La app no pide permiso de cámara en Android: usa la app de cámara del teléfono. En iOS, `Info.plist` explica para qué usa la cámara.

Al cerrar o expirar la sesión, o si al abrir la app la sesión ya terminó, se borran los archivos descargados (`attachment-files-saga.ts`).

## Ajustes

El tema y el idioma se eligen en **Ajustes** y se guardan en el teléfono con AsyncStorage (`src/preferences`), así que la app abre como se dejó. Al iniciar, la app lee lo guardado antes de mostrar la primera pantalla; un valor que ya no conoce se ignora, y si el almacenamiento falla abre con el tema y el idioma del teléfono, como la primera vez. AsyncStorage no está cifrado: ahí solo van preferencias, nunca la sesión, que va en el Keychain o el Keystore.

## Sesión

La app inicia sesión con `POST /auth/token` de la API, que devuelve el token en el cuerpo en lugar de una cookie. El token se guarda con react-native-keychain (`src/auth/session-storage.ts`): en el Keychain en iOS y, en Android, cifrado con una llave del Keystore; solo se puede leer con el teléfono desbloqueado y nunca pasa a un respaldo ni a otro teléfono. El store de Redux solo sabe quién inició sesión y hasta cuándo; el token lo tiene el cliente de la API, que lo envía como `Authorization: Bearer` en cada petición.

- **Al abrir la app:** lee la sesión guardada. Si ya expiró la borra; si no, `GET /auth/me` confirma que sigue siendo válida y trae la cuenta como está ahora. Un `401` (sesión inválida o cuenta desactivada) la termina; sin red, la app sigue con la guardada y la siguiente petición la revisa.
- **Iniciar sesión y crear cuenta:** los formularios usan los esquemas de Zod de Medical Web (`src/auth`, copiados de ahí), así que revisan los datos con las mismas reglas que la API antes de enviarlos, y el primer campo con un error recibe el foco. Al crear la cuenta, la app inicia sesión con ella; si eso falla, lleva a iniciar sesión con un aviso.
- **Cerrar sesión:** borra el token del teléfono. La API no puede revocar un JWT antes de que expire (1 hora), pero ninguna petición lo vuelve a enviar.
- **Solo pacientes y médicos:** una cuenta de recepción o de administración no se guarda en el teléfono, y la app explica que se usa en el sitio web de la clínica. Al abrir la app, una cuenta que cambió a uno de esos roles cierra la sesión.
- **Expiración:** 5 minutos antes de que termine la sesión, un aviso (un modal, que los lectores de pantalla no dejan hasta cerrarlo) dice a qué hora termina y ofrece iniciar sesión de nuevo (WCAG 2.2.1). Al terminar, la app borra el token, lleva a la pestaña Cuenta y lo explica. Una saga cuenta el tiempo en esperas de un minuto como máximo, cada una calculada de nuevo con el reloj: el teléfono detiene los temporizadores de la app en segundo plano, y así el aviso y el final llegan a tiempo cuando vuelve al frente. Si la API responde `401` a cualquier petición con la sesión (por ejemplo, porque desactivaron la cuenta), la sesión termina igual.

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
    ├── e2e.yml            # pruebas de extremo a extremo (Maestro) en un emulador de Android
    └── storybook.yml      # publica Storybook en GitHub Pages
.storybook/                # Storybook: React Native for Web, la barra de tema e idioma, axe
android/                   # el proyecto de Android (Gradle)
ios/                       # el proyecto de iOS (Xcode, CocoaPods)
src/
├── api/
│   └── client.ts          # apiRequest(), apiDownload() y ApiError: peticiones a la API, con el token de la sesión
├── app/
│   └── App.tsx            # raíz de la app: store, área segura, tema e idioma guardados, barra de estado y navegación
├── appointments/
│   ├── format.ts          # la fecha y la hora de una cita, a la hora de la clínica (copiado de Medical Web)
│   ├── rules.ts           # lo que el paciente puede hacer con una cita ahora (copiado de Medical Web)
│   └── types.ts           # las citas como las da la API (copiado de Medical Web)
├── auth/
│   ├── login-schema.ts    # las reglas del inicio de sesión (copiado de Medical Web)
│   ├── register-schema.ts # las reglas del registro, las mismas de la API (copiado de Medical Web)
│   ├── session-storage.ts # la sesión en el Keychain o el Keystore
│   └── types.ts           # el usuario y la sesión (copiado de Medical Web)
├── catalog/
│   ├── catalog.ts         # los esquemas de servicios y médicos (adaptado de Medical Web)
│   └── format.ts          # la duración de un servicio en el idioma de la app
├── components/
│   ├── api-status.tsx     # dice si el servicio está disponible, con un botón para reintentar
│   ├── appointment-card.tsx # una cita como botón que la abre: fecha, hora, servicio, médico y estado
│   ├── appointment-status-badge.tsx # el estado de una cita, en palabras y color (copiado de Medical Web)
│   ├── day-picker.tsx     # los días para elegir, una semana a la vez
│   ├── file-upload-form.tsx # subir un archivo al expediente: documento o foto, tipo y descripción
│   ├── list-status.tsx    # lo que dice una lista de la API mientras carga, si falla o si está vacía
│   ├── session-expiry-dialog.tsx # el aviso de que la sesión está por terminar
│   ├── slot-picker.tsx    # un día y uno de los horarios libres del médico, para agendar y para cambiar una cita
│   └── ui/                # componentes base accesibles: texto, botón, campo de texto, aviso, insignia, tarjeta, pantalla, grupo de opciones, interruptor, diálogo
├── config/
│   ├── clinic.ts          # la zona horaria de la clínica y la anticipación para cambiar una cita (copiado de Medical Web)
│   └── env.ts             # dónde encuentra la app a la API
├── i18n/
│   ├── config.ts          # los idiomas (copiado de Medical Web)
│   ├── dictionaries/      # los textos en español e inglés (copiados de Medical Web)
│   ├── i18n.tsx           # I18nProvider y useI18n(): el idioma en uso y sus textos
│   └── negotiate.ts       # elige el idioma del teléfono, o español (copiado de Medical Web)
├── medical-records/
│   ├── attachment-files.ts # descargar un archivo del expediente, abrirlo con el visor del teléfono y borrar los descargados
│   ├── attachment-rules.ts # las reglas de un archivo y cómo se muestra (adaptado de Medical Web)
│   ├── pick-file.ts       # elegir un documento del teléfono o tomar una foto
│   └── types.ts           # los antecedentes médicos y los archivos como los da la API (copiado de Medical Web)
├── navigation/
│   ├── account-navigator.tsx # la pestaña Cuenta: iniciar sesión y crear cuenta, o la cuenta
│   ├── appointments-navigator.tsx # la pestaña Citas: las citas del paciente, cada una, agendar y cambiar
│   ├── home-navigator.tsx # la pestaña Inicio: la clínica, sus servicios y sus médicos
│   └── app-navigator.tsx  # la barra de pestañas (Inicio, Citas, Cuenta, Ajustes) en los colores del tema
├── patients/
│   ├── profile-schema.ts  # las reglas del perfil (copiado de Medical Web)
│   └── types.ts           # el perfil y los accesos al expediente (copiado de Medical Web)
├── preferences/
│   └── preferences.ts     # el tema y el idioma elegidos, guardados en el teléfono (AsyncStorage)
├── screens/
│   ├── access-log-screen.tsx # quién del personal abrió o cambió el expediente del paciente
│   ├── account-screen.tsx # quién inició sesión, su perfil (pacientes) y cerrar sesión
│   ├── appointment-screen.tsx # una cita: su detalle, confirmar y cancelar
│   ├── appointments-screen.tsx # las citas próximas y las anteriores
│   ├── book-screen.tsx    # agendar una cita: servicio, médico y día, y horario
│   ├── doctors-screen.tsx # los médicos, filtrados por servicio
│   ├── home-screen.tsx    # la clínica, el estado del servicio y los accesos al catálogo y a la cuenta
│   ├── medical-history-screen.tsx # los antecedentes médicos del paciente
│   ├── my-files-screen.tsx # los archivos del expediente del paciente: subirlos y abrirlos
│   ├── profile-screen.tsx # el perfil del paciente: datos de contacto, recordatorios y accesos al expediente
│   ├── register-screen.tsx # crear una cuenta de paciente
│   ├── reschedule-screen.tsx # cambiar una cita de fecha u hora
│   ├── services-screen.tsx # los servicios y lo que dura cada uno
│   ├── settings-screen.tsx # el tema y el idioma
│   └── sign-in-screen.tsx # iniciar sesión
├── store/
│   ├── api-health-saga.ts # vigila la API, en pausa mientras la app está en segundo plano
│   ├── access-log-slice.ts # los accesos al expediente del paciente, por páginas
│   ├── api-status-slice.ts # el estado de la API y la revisión que pide la persona (copiado de Medical Web)
│   ├── attachment-files-saga.ts # borra los archivos descargados cuando termina la sesión
│   ├── appointment-changes-slice.ts # confirmar y cancelar una cita (copiado de Medical Web)
│   ├── availability-slice.ts # los horarios libres de un médico en un día
│   ├── booking-slice.ts   # agendar una cita (copiado de Medical Web)
│   ├── catalog-slice.ts   # los servicios y los médicos que dio la API
│   ├── hooks.ts           # useAppDispatch y useAppSelector con tipos (copiado de Medical Web)
│   ├── load-status.ts     # el estado de algo que se lee de la API
│   ├── my-appointments-slice.ts # las citas del paciente: próximas, anteriores por páginas y la abierta
│   ├── my-record-slice.ts # el expediente del paciente: antecedentes médicos, archivos por páginas y subirlos
│   ├── profile-slice.ts   # leer y guardar el perfil del paciente (adaptado de Medical Web)
│   ├── reschedule-slice.ts # cambiar una cita de fecha u hora (copiado de Medical Web)
│   ├── session-expiry-saga.ts # cuenta el tiempo de la sesión: el aviso y el final (adaptado de Medical Web)
│   ├── session-slice.ts   # iniciar, recuperar, cerrar y expirar la sesión, y crear cuenta (adaptado de Medical Web)
│   ├── store.ts           # makeStore(): los slices y las sagas
│   └── store-provider.tsx # un solo store mientras la app vive, que inicia y detiene sus sagas y termina la sesión ante un 401
├── test/
│   └── render.tsx         # renderWithProviders(): renderiza dentro de un store, el tema y el idioma
└── theme/
    ├── theme.tsx          # ThemeProvider y useTheme(): el tema del teléfono o el elegido
    └── tokens.ts          # colores (los de Medical Web), espacios, radios y el tamaño táctil mínimo
e2e/                       # flujos de extremo a extremo (Maestro) y la API falsa que les responde
index.js                   # registra la app en React Native
jest.setup.js              # mocks de lo que solo existe en un teléfono (márgenes del área segura, AsyncStorage, Keychain, archivos, visores, selector y cámara)
jest.setup-after-env.ts    # inicia la API falsa (MSW) y vacía lo guardado después de cada prueba
mocks/                     # las respuestas de la API falsa (MSW), con la forma de la API real
scripts/
├── e2e.mjs                # inicia la API falsa, redirige los puertos y corre los flujos de Maestro
└── gradlew.mjs            # ejecuta Gradle igual en Windows, macOS y Linux
sonar-project.properties   # SonarQube Cloud: código, pruebas y el reporte de cobertura
```

## Plan de desarrollo

1. ~~Configuración base: TypeScript, alias `@/`, ESLint, Prettier, Jest con 100% de cobertura, CI y conexión a la API~~ ✅
2. ~~Sistema de diseño e idiomas: tokens de Medical Web, temas claro y oscuro, componentes base accesibles, español e inglés~~ ✅
3. ~~Navegación y datos: React Navigation, Redux Toolkit con sagas, cliente de la API, MSW en las pruebas, ajustes guardados~~ ✅
4. ~~Autenticación: token Bearer en la API, Keychain/Keystore, inicio de sesión, registro, cierre de sesión y expiración~~ ✅
5. ~~Catálogo público: servicios y médicos~~ ✅
6. ~~Área del paciente: perfil, agendar, mis citas, registro de accesos~~ ✅
7. ~~Expediente del paciente: historial médico y archivos~~ ✅
8. Chat con recepción en tiempo real
9. Área del médico: agenda, horario semanal y días libres
10. Expediente para el médico: historial médico, notas clínicas y archivos
11. Publicación: íconos, pantalla de inicio, firma, builds de release y pruebas de extremo a extremo en iOS
