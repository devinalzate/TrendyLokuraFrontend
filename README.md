# Trendy Lokura – Frontend

Interfaz web de **Trendy Lokura**, una cadena de tiendas de cosméticos con sedes en varias ciudades de Colombia. Proyecto de semestre de Bases de Datos (Universidad Distrital).

La aplicación consume la API REST del backend: https://github.com/devinalzate/TrendyLokuraBackend

> **Estado:** el proyecto Angular todavía no está inicializado. La spec de pantallas, el objetivo y las especificaciones ya se revisaron con el equipo (ver `docs/`). Las secciones marcadas como *Pendiente* se completan a medida que avanza el desarrollo.

## Stack tecnológico

| Tecnología | Uso |
|---|---|
| Angular 22.3 | Framework del frontend |
| Bootstrap 5.3 y ng-bootstrap 21 | Estilos y componentes visuales |
| Vite (incluido en Angular) | Build y servidor de desarrollo |
| Vitest | Pruebas |

Detalle y versiones en [`docs/stack.md`](docs/stack.md).

## Requisitos

- Node.js 24 LTS (Angular 22 exige `^22.22.3`, `^24.15.0` o `>=26`).
- npm 11.
- Angular CLI 22.3.0.

## Probar en local

*Pendiente:* comandos de instalación, ejecución y pruebas.

1. Clonar el repositorio.
2. Instalar dependencias.
3. Revisar la URL de la API en los archivos de entorno (ver la sección siguiente).
4. Levantar el backend (ver su README).
5. Iniciar el servidor de desarrollo.

## Configuración de entorno (`environment.ts`)

No se usa `.env`: la configuración va en los archivos de entorno nativos de Angular, dentro de `src/environments/`. Angular cambia uno por otro según la configuración de build.

| Valor | Descripción | Valor por defecto |
|---|---|---|
| `apiUrl` | URL base de la API del backend | `http://localhost:8080/api` |

*Pendiente:* los archivos exactos y su contenido, al inicializar el proyecto.

### Conexión con el backend (CORS)

El backend corre en otro origen (`http://localhost:8080`), así que el navegador bloquea las peticiones si el backend no permite el origen del front. Hay dos opciones:

- Que el backend configure **CORS** para el origen del front.
- En desarrollo, usar un **proxy** del servidor de desarrollo.

*Pendiente:* opción elegida y su configuración.

## Build

*Pendiente.*

## Despliegue

Fuera del alcance del proyecto: la aplicación se ejecuta en local.

## Estructura del repositorio

```
TrendyLokuraFrontend/
├── README.md              Este archivo
├── context.md             Contexto del proyecto (modelo, contrato, decisiones)
├── CLAUDE.md              Instrucciones para asistentes de IA
└── docs/                  Documentación
    ├── objetivo.md        Objetivo principal del proyecto
    ├── especificaciones.md  Requisitos y restricciones
    ├── spec.md            Pantallas, funciones, endpoints por pantalla y paleta de colores
    ├── stack.md           Stack tecnológico y versiones
    ├── practicas.md       Prácticas y convenciones de código y de git
    └── backend/
        └── contrato-endpoints-v2.md  Contrato de la API (fuente de verdad del backend)
```

*Pendiente:* la estructura del código fuente (`src/`), cuando se inicialice el proyecto.

### Dónde buscar cada cosa

| Necesito… | Ir a |
|---|---|
| Entender el proyecto y el modelo de datos | [`context.md`](context.md) |
| Saber qué hace cada pantalla y qué endpoints usa | [`docs/spec.md`](docs/spec.md) |
| Ver un endpoint, sus campos o sus errores | [`docs/backend/contrato-endpoints-v2.md`](docs/backend/contrato-endpoints-v2.md) |
| Conocer las convenciones del equipo | [`docs/practicas.md`](docs/practicas.md) |
| Ver la tecnología y sus versiones | [`docs/stack.md`](docs/stack.md) |
