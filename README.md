# Trendy Lokura – Frontend

Interfaz web de **Trendy Lokura**, una cadena de tiendas de cosméticos con sedes en varias ciudades de Colombia. Proyecto de semestre de Bases de Datos (Universidad Distrital).

La aplicación consume la API REST del backend: https://github.com/devinalzate/TrendyLokuraBackend

> **Estado:** el proyecto Angular todavía no está inicializado. La spec de pantallas, el objetivo y las especificaciones están en borrador para revisión (ver `docs/`). Las secciones marcadas como *Pendiente* se completan a medida que avanza el desarrollo.

## Stack tecnológico

| Tecnología | Uso |
|---|---|
| Angular | Framework del frontend |
| Bootstrap | Estilos y componentes visuales |
| Vite | Build, servidor de desarrollo y pruebas |

Detalle y versiones en [`docs/stack.md`](docs/stack.md).

## Requisitos

*Pendiente:* versiones de Node.js, npm y Angular CLI.

## Probar en local

*Pendiente:* comandos de instalación, ejecución y pruebas.

1. Clonar el repositorio.
2. Instalar dependencias.
3. Configurar el `.env` (ver la sección siguiente).
4. Levantar el backend (ver su README).
5. Iniciar el servidor de desarrollo.

## Variables de entorno (`.env`)

Copiar [`.env.example`](.env.example) como `.env` y ajustar los valores. El archivo `.env` no se sube al repositorio.

| Variable | Descripción | Valor por defecto |
|---|---|---|
| `API_URL` | URL base de la API del backend | `http://localhost:8080/api` |

*Pendiente:* el nombre definitivo de las variables y cómo las lee Angular.

### Conexión con el backend (CORS)

El backend corre en otro origen (`http://localhost:8080`), así que el navegador bloquea las peticiones si el backend no permite el origen del front. Hay dos opciones:

- Que el backend configure **CORS** para el origen del front.
- En desarrollo, usar un **proxy** del servidor de desarrollo.

*Pendiente:* opción elegida y su configuración.

## Build

*Pendiente.*

## Despliegue

*Pendiente.*

## Estructura del repositorio

```
TrendyLokuraFrontend/
├── README.md              Este archivo
├── context.md             Contexto del proyecto (modelo, contrato, decisiones)
├── CLAUDE.md              Instrucciones para asistentes de IA
├── .env.example           Plantilla de variables de entorno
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

## Equipo

Paula Natalia Rincón, Ladi Yolima Martínez, Devin Santiago Alzate, Bettsy Liliana Garcés y Juan Camilo Moreno.
