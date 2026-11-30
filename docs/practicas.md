# Prácticas y convenciones

> **Estado (2026-11-29):** acordado con el equipo.

## Código y nombres

- Componentes *standalone*, *signals* para el estado y la sintaxis nueva de plantillas (`@if`, `@for`). Es lo que genera Angular 22 por defecto.
- Archivos según la guía de estilo actual de Angular, que es lo que genera el CLI: `sedes.ts`, `sedes.html`, `sedes.css`, sin el sufijo `.component`.
- Los modelos de datos copian los campos del contrato **tal cual, en snake_case** (`id_sede`, `pto_recompra`). Así no hay que traducir nombres y ningún campo se aleja del contrato.
- Código en español para lo del dominio (`sedes`, `ventasPorSede`) e inglés solo para lo propio de Angular.

## Estructura de carpetas

```
src/app/
├── core/
│   ├── api/        Un servicio por recurso (9) y sus interfaces
│   ├── errores/    Interceptor HTTP y servicio de alertas
│   └── calculos/   Funciones puras: regla de la sede, indicadores, empates, ventas inválidas
├── shared/         Alerta, paginador, confirmación, inicial estilizada
└── features/
    ├── inicio/
    ├── sedes/
    ├── empleados/  Incluye ventas, acumulado y comisión
    └── productos/  Incluye stock, categorías y proveedores
```

## Consumo de la API y manejo de errores

- `HttpClient`, con la URL base tomada de `environment.apiUrl`.
- Un **interceptor** recibe los errores `{status, error, constraint}` y los convierte en la alerta roja de arriba con el texto del backend. Si es un 500, muestra un mensaje genérico.
- Después de cada escritura se vuelven a pedir las colecciones afectadas. No hay caché, porque los indicadores se calculan en el front y deben estar siempre al día.
- Las operaciones de varias peticiones (producto con su stock, cambio de sede de un administrador) se envían **en orden**. Al final se informa qué se guardó y qué falló. Una venta con varias líneas es **una sola** petición: el backend la guarda completa o nada, y descuenta el stock él mismo.
- **Formularios reactivos tipados**, con validadores que repiten las reglas del contrato (formatos, rangos, obligatorios).

## Estilos (Bootstrap)

- Bootstrap se instala por npm y se carga desde `angular.json` (`styles`), antes de `styles.css`, para que los ajustes de `styles.css` lo sobrescriban. Se usan sus clases y sus componentes por medio de ng-bootstrap.
- La paleta y su distribución por vista están en `spec.md`, sección 3. Las variables de color (`--tl-*`) y los ajustes a las variables de Bootstrap van en `styles.css`.
- No se escriben colores sueltos (`#8C3565`) en los componentes: se usan las variables `--tl-*` o las clases de Bootstrap.
- Los estados (error, éxito, aviso, eliminar) usan los colores propios de Bootstrap, no la paleta.
- Cualquier cambio de color o tipografía lo aprueba la compañera encargada del estilo.

## Pruebas (Vitest)

- **Primero, las funciones de `core/calculos`:** regla de la sede, conteos, empates por id, ventas inválidas y paginación. Ahí está la lógica más delicada, y por ser funciones puras se prueban fácil.
- Después, los servicios de la API con `HttpTestingController`, y los validadores.
- Sin pruebas de extremo a extremo, por el tamaño del proyecto.

## Git: ramas, commits y pull requests

- Una rama por tarea, que sale de `main`: `feature/sedes`, `fix/paginacion`, `docs/practicas`.
- Commits en español y en tercera persona: "Agrega…", "Corrige…", "Cierra…".
- Desde que exista el proyecto Angular, se entra a `main` solo por pull request, revisado por el otro integrante del front.
- Antes de abrir el PR deben pasar `ng build` y `ng test`.
