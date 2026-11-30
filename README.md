# Trendy Lokura – Frontend

Interfaz web de **Trendy Lokura**, una cadena de tiendas de cosméticos con sedes en varias ciudades de Colombia. Proyecto de semestre de Bases de Datos (Universidad Distrital).

La aplicación consume la API REST del backend: https://github.com/devinalzate/TrendyLokuraBackend

> **Estado (2026-11-29):** las cuatro pantallas (Inicio, Sedes, Empleados y Productos) están integradas en `main` y probadas contra el backend real (contrato v3). La spec, el objetivo y las especificaciones están en `docs/`.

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

El backend (repositorio TrendyLokuraBackend) permite los orígenes de `CORS_ALLOWED_ORIGINS` en su `.env`. Hay que incluir `http://localhost:4200`, el origen de `npm start`. Los pasos para levantar el backend con Docker están en [`docs/plan-ramas.md`](docs/plan-ramas.md), sección 6.4.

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
│   └── app/               Componente raíz, rutas y configuración
└── docs/                  Documentación
    ├── objetivo.md        Objetivo principal del proyecto
    ├── especificaciones.md  Requisitos y restricciones
    ├── spec.md            Pantallas, funciones, endpoints por pantalla y paleta de colores
    ├── stack.md           Stack tecnológico y versiones
    ├── practicas.md       Prácticas y convenciones de código y de git
    ├── plan-ramas.md      Plan de implementación por ramas y ajustes al contrato v3
    └── backend/
        ├── contrato-endpoints-v2.md  Contrato anterior (referencia histórica)
        └── contrato-endpoints-v3.md  Contrato de la API (fuente de verdad del backend)
```

Dentro de `src/app/` el código se organiza así (ver [`docs/practicas.md`](docs/practicas.md)):

```
src/app/
├── core/
│   ├── api/        modelos.ts, recursos.ts (las únicas llamadas HTTP), datos.ts (colecciones en memoria), operaciones.ts
│   ├── errores/    Interceptor de errores y servicio de alertas
│   └── calculos/   Funciones puras: regla de la sede, indicadores, empates, paginación
├── shared/         Alertas, paginador, confirmación, error de campo, inicial y validadores
└── features/
    ├── inicio/     Indicadores
    ├── sedes/      Lista, detalle y formulario
    ├── empleados/  Lista, detalle, formularios de empleado, venta, acumulado y comisión
    └── productos/  Lista con filtros, detalle, stock por sede, categorías y proveedores
```

### Dónde buscar cada cosa

| Necesito… | Ir a |
|---|---|
| Entender el proyecto y el modelo de datos | [`context.md`](context.md) |
| Saber qué hace cada pantalla y qué endpoints usa | [`docs/spec.md`](docs/spec.md) |
| Ver un endpoint, sus campos o sus errores | [`docs/backend/contrato-endpoints-v3.md`](docs/backend/contrato-endpoints-v3.md) |
| Conocer las convenciones del equipo | [`docs/practicas.md`](docs/practicas.md) |
| Ver la tecnología y sus versiones | [`docs/stack.md`](docs/stack.md) |
