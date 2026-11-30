# Trendy Lokura – Frontend

Interfaz web de **Trendy Lokura**, una cadena de tiendas de cosméticos con sedes en varias ciudades de Colombia. Proyecto de semestre de Bases de Datos (Universidad Distrital).

La aplicación consume la API REST del backend: https://github.com/devinalzate/TrendyLokuraBackend

> **Estado:** las cuatro pantallas (Inicio, Sedes, Empleados y Productos) están implementadas; falta probarlas contra el backend real. La spec de pantallas, el objetivo y las especificaciones ya se revisaron con el equipo (ver `docs/`). Las secciones marcadas como *Pendiente* se completan a medida que avanza el desarrollo.

## Stack tecnológico

| Tecnología | Uso |
|---|---|
| Angular 22.3 | Framework del frontend |
| Bootstrap 5.3 y ng-bootstrap 21 | Estilos y componentes visuales |
| Vite (incluido en Angular) | Build y servidor de desarrollo |
| Vitest | Pruebas |

Detalle y versiones en [`docs/stack.md`](docs/stack.md).

## Requisitos

- **Node.js 24 LTS** (Angular 22 exige `^22.22.3`, `^24.15.0` o `>=26`). El archivo `.nvmrc` indica la versión y `.npmrc` tiene `engine-strict=true`, así que `npm install` falla con un Node que no sirve.
  - En Windows: `winget install OpenJS.NodeJS.24`.
- **npm 11** (viene con Node 24).
- Angular CLI global: **opcional**. Los comandos de abajo usan el CLI del proyecto. Si lo quieres global: `npm install -g @angular/cli@22.3.0`.

## Probar en local

```bash
git clone https://github.com/devinalzate/TrendyLokuraFrontend.git
cd TrendyLokuraFrontend
npm install      # instala exactamente lo de package-lock.json
npm start        # servidor de desarrollo en http://localhost:4200
```

Antes de usar la app, levantar el backend (ver su README) y revisar `apiUrl` en `src/environments/` si el backend no está en el puerto por defecto.

| Comando | Qué hace |
|---|---|
| `npm start` | Servidor de desarrollo (`ng serve`), con recarga automática. |
| `npm test` | Pruebas unitarias con Vitest (`ng test`). Para una sola pasada: `npm test -- --watch=false`. |
| `npm run build` | Build de producción en `dist/trendy-lokura-frontend/`. |

> `npm install` muestra avisos de `install-scripts` (esbuild, lmdb, msgpackr-extract, @parcel/watcher). npm 11 no ejecuta esos scripts sin aprobación; no hace falta aprobarlos: el build y las pruebas funcionan igual.

## Configuración de entorno (`environment.ts`)

No se usa `.env`: la configuración va en los archivos de entorno nativos de Angular, dentro de `src/environments/`. Ninguno tiene secretos, así que ambos se suben al repositorio.

| Archivo | Se usa en |
|---|---|
| `environment.development.ts` | `npm start` (configuración `development`) |
| `environment.ts` | `npm run build` (configuración `production`) |

Angular reemplaza uno por otro según la configuración (`fileReplacements` en `angular.json`). En el código siempre se importa `environment.ts`.

| Valor | Descripción | Valor por defecto |
|---|---|---|
| `apiUrl` | URL base de la API del backend | `http://localhost:8080/api` |

### Conexión con el backend (CORS)

El backend corre en otro origen (`http://localhost:8080`), así que el navegador bloquea las peticiones si el backend no permite el origen del front. Hay dos opciones:

- Que el backend configure **CORS** para el origen del front.
- En desarrollo, usar un **proxy** del servidor de desarrollo.

*Pendiente:* opción elegida y su configuración.

## Build

```bash
npm run build
```

El resultado queda en `dist/trendy-lokura-frontend/` (no se sube al repositorio).

## Despliegue

Fuera del alcance del proyecto: la aplicación se ejecuta en local.

## Estructura del repositorio

```
TrendyLokuraFrontend/
├── README.md              Este archivo
├── context.md             Contexto del proyecto (modelo, contrato, decisiones)
├── CLAUDE.md              Instrucciones para asistentes de IA
├── package.json           Dependencias y scripts (npm start, test, build)
├── angular.json           Configuración del CLI (build, serve, test, entornos)
├── .nvmrc / .npmrc        Versión de Node y engine-strict
├── public/                Archivos estáticos (favicon)
├── src/
│   ├── main.ts            Arranque de la aplicación
│   ├── index.html
│   ├── styles.css         Estilos globales (Bootstrap se carga desde angular.json)
│   ├── environments/      environment.ts y environment.development.ts
│   └── app/
│       ├── app.*          Layout (barra y menú lateral), rutas y configuración
│       ├── core/
│       │   ├── api/       Modelos, servicios de los 9 recursos, datos en memoria y operaciones de varios pasos
│       │   ├── errores/   Interceptor HTTP y servicio de alertas
│       │   └── calculos/  Regla de la sede, conteos, rankings y paginación (con pruebas)
│       ├── shared/        Alertas, paginador, confirmación, inicial, validadores
│       └── features/      inicio, sedes, empleados, productos
└── docs/                  Documentación
    ├── objetivo.md        Objetivo principal del proyecto
    ├── especificaciones.md  Requisitos y restricciones
    ├── spec.md            Pantallas, funciones, endpoints por pantalla y paleta de colores
    ├── stack.md           Stack tecnológico y versiones
    ├── practicas.md       Prácticas y convenciones de código y de git
    └── backend/
        └── contrato-endpoints-v2.md  Contrato de la API (fuente de verdad del backend)
```

Convenciones en [`docs/practicas.md`](docs/practicas.md).

### Dónde buscar cada cosa

| Necesito… | Ir a |
|---|---|
| Entender el proyecto y el modelo de datos | [`context.md`](context.md) |
| Saber qué hace cada pantalla y qué endpoints usa | [`docs/spec.md`](docs/spec.md) |
| Ver un endpoint, sus campos o sus errores | [`docs/backend/contrato-endpoints-v2.md`](docs/backend/contrato-endpoints-v2.md) |
| Conocer las convenciones del equipo | [`docs/practicas.md`](docs/practicas.md) |
| Ver la tecnología y sus versiones | [`docs/stack.md`](docs/stack.md) |
