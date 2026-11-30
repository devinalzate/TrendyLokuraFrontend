# Contexto del proyecto – Trendy Lokura Frontend (Bases de Datos, UD)

Última actualización: 2026-11-29

> Réplica del `context.md` de la carpeta del proyecto (`../context.md`), adaptada al frontend. Si cambia algo del modelo o del backend, actualizar ambos.

## Qué es
Proyecto de semestre de Bases de Datos: una cadena de tiendas de cosméticos ("Trendy Lokura") con sedes en varias ciudades de Colombia, implementada en PostgreSQL. Este repositorio es el **frontend** que consume la API REST del backend.

## Reparto
- **Frontend (este repo):** dos integrantes del grupo. La compañera se encarga de la paleta de colores y el estilo visual.
- **Backend:** los demás compañeros, en el repo https://github.com/devinalzate/TrendyLokuraBackend. Ellos deciden cómo organizarlo.
- **Fuente de verdad del backend:** `docs/backend/contrato-endpoints-v3.md` (copia de `docs/API_Contrato_v3.md` del repo TrendyLokuraBackend, lo implementado). El v2 queda como referencia histórica.

## Decisiones tomadas
- **No inventar convenciones ni reglas:** todo debe salir de lo descrito en los entregables y en el contrato v3.
- **Stack:** Node 24 LTS, Angular 22.3.0 (Vite incluido en el builder), Vitest 5, Bootstrap 5.3.9 y ng-bootstrap 21.0.0. Ver `docs/stack.md`.
- **Prácticas:** standalone y signals, modelos en snake_case como el contrato, `core/api`, `core/errores` (interceptor de alertas), `core/calculos` (funciones puras), `shared/` y `features/`; ramas por tarea y PR a `main`. Ver `docs/practicas.md`.
- La documentación se completa **progresivamente, conversando**. Los documentos de `docs/` empiezan vacíos y no se llenan por cuenta propia.

## Modelo (9 tablas)
- `sedes`, `empleados`, `proveedores`, `categoria`, `productos`, `stock`, `venta`, `ventas_por_empleado`, `comisiones`.
- `sedes.id_admin` y `empleados.id_sede` se referencian mutuamente. `fk_sedes_admin` es `ON DELETE SET NULL`.
- `stock` tiene PK compuesta (`id_producto`, `id_sede`). `fk_stock_producto` es la única FK con `ON DELETE CASCADE`.
- `venta` tiene PK compuesta (`id_venta`, `id_producto`): cada fila es una línea de la venta, y un producto no puede repetirse en la misma venta.
- `comisiones` tiene la FK compuesta `fk_comisiones_venta` hacia `venta` y `uq_comisiones_empleado`: máximo una comisión por empleado.
- Todas las demás FK son `ON DELETE RESTRICT ON UPDATE CASCADE`.
- Ninguna tabla usa SERIAL: los ids los asigna el cliente.

### Limitaciones conocidas del modelo (no corregidas a propósito)
- No hay tabla de clientes: `venta.id_cliente` es una cédula validada solo por formato.
- `venta` no tiene cantidad, fecha, sede ni precio de venta.
- `ventas_por_empleado` tiene como PK solo `id_empleado` (un solo producto por empleado). Ningún trigger la actualiza, así que puede no coincidir con `venta`.
- `comisiones` no guarda monto ni tasa.

## Contrato del backend (resumen)
- Base `http://localhost:8080/api`. Recursos: `/sedes`, `/empleados`, `/proveedores`, `/categorias`, `/productos`, `/stock`, `/ventas`, `/ventas-por-empleado`, `/comisiones`.
- JSON en snake_case. Cédulas como texto. NUMERIC como número decimal.
- GET de colección con filtros de igualdad por cualquier columna, combinados con AND. Sin paginación.
- PUT completo (todos los campos no PK; la PK solo va en la ruta). No hay PATCH.
- Respuestas: 200, 201 y 204 (sin cuerpo). Errores: `{status, error, constraint}`, con 400 (validación o FK hacia un padre inexistente), 404, 409 (duplicado o RESTRICT) y 500.
- No hay autenticación.
- **Cambios del v3 (2026-11-29):** el backend genera los ids de sedes, proveedores, categorías, productos, comisiones y ventas (enviarlos da 400). `POST /api/ventas` recibe `{id_empleado, id_cliente, lineas[]}`, es transaccional, asigna `id_venta` y descuenta una unidad de stock por línea en la sede del empleado (409 si no alcanza). `DELETE` de ventas y comisiones responde 405. Endpoints nuevos: `/api/reportes/ventas-por-sede`, `/api/stock/bajo-recompra`, `/api/stock/traslado`, `/api/productos/sin-ventas` y `/api/productos/sobre-promedio-categoria` (fuera del alcance por ahora). CORS por `CORS_ALLOWED_ORIGINS`.

## Análisis de funciones del front (2026-11-26)
- Todas las funciones planteadas son posibles con los 45 endpoints, calculando en el front: detalle de sede, empleados con comisiones, reporte de empleados, productos filtrados por categoría y proveedor, producto más vendido, sedes con menos ventas, total vendido y empleado que más vende.
- **Obligatorio pedir al back:** CORS para el origen del front (el contrato v2 dice que no está implementado). En desarrollo se puede usar un proxy.
- **Confirmar con el back:** si `descuento` es un porcentaje.
- **Recomendable (no obligatorio):** endpoints de reportes en el back.
- Supuestos de los cálculos: los totales usan el precio actual del producto; la sede de una venta se deduce de la sede del empleado; los rankings usan `venta`, no `ventas_por_empleado`.

## Decisiones de interfaz (conversación del 2026-11-28 y 2026-11-29)
Detalle completo en `docs/spec.md`. Resumen:
- **Usuario:** un único rol, el administrador (sin login). La app es su fuente de verdad de sedes, empleados y productos, con consulta, registro, edición y eliminación.
- **Estructura:** recuadro principal a pantalla completa y menú lateral (ícono de tres líneas) con **Inicio, Sedes, Empleados y Productos**. No hay sección de Ventas.
- **Inicio:** cuadrícula 2×2 con producto más vendido (uno solo), 3 sedes con menos ventas, total vendido (número de ventas, sin "ver detalles") y empleado que más vende. "Ver detalles" lleva a la sección con el registro abierto o resaltado. Sin ventas se muestra 0.
- **Sedes:** tarjetas (nombre e id) paginadas de a 20; "Registrar sede" arriba; zoom al hacer clic y "ver detalles" con administrador, ventas y empleados (solo nombre, con enlace a su detalle), más Editar y Eliminar. Al llegar desde Inicio, las 3 con menos ventas van primero y resaltadas. El administrador solo puede ser un empleado de esa sede.
- **Empleados:** lista (inicial estilizada, nombre, "ver detalles"); búsqueda y filtro por sede y por rango de número de ventas (la edad se quitó: no existe en el modelo). El pop-up muestra todos los datos, incluidos comisión y acumulado. Operaciones como en Sedes. Si un administrador cambia de sede, su sede anterior queda sin administrador.
- **Productos:** tarjetas con filtro por categoría; arriba a la derecha "Categorías", "Proveedores" (cada uno con su pop-up de gestión) y "Crear producto". El detalle muestra las sedes con stock, incluidas las de cantidad 0; cada sede abre un pop-up con stock y punto de recompra, ventas en esa sede y empleado que más lo vende. El stock se ingresa al crear el producto o desde el detalle.
- **Regla de la sede de una venta (definida por el equipo, el contrato no la impone):** la sede de una venta es la del empleado, y la venta es válida si esa sede tiene stock del producto; al registrarla debe haber al menos una unidad (con 0 se bloquea). `productos.id_sede` queda como "sede de registro", informativa.
- **Revisión del 2026-11-29 (aprobado):** ventas, comisiones y acumulados se gestionan desde Empleados; quitar un producto de una sede solo si no tiene ventas en ella; rutas con parámetros; búsqueda de empleados por nombre o cédula. Empates por orden de id (gana el menor). Sin ventas, todas las tarjetas de Inicio muestran 0. Las ventas que no cumplen la regla de la sede se borran y se registran de nuevo (ya no aplica con el v3; pendiente en spec, sección 9). Empleados y Productos se paginan. Categoría y proveedor de un producto son independientes. Los errores se muestran como alertas propias arriba (tarjeta con fondo rojo claro), con el texto que envía el backend, no con `alert` del navegador. Sedes ordenadas por nombre; páginas de 20 en Sedes, Empleados y Productos. Las tarjetas de productos muestran todos los datos salvo ids (nombres de categoría, proveedor y sede de registro). El front detecta y señala las ventas que no cumplen la regla de la sede. Al registrar una línea de venta se descuenta una unidad del stock de la sede del empleado (con el v3 lo hace el backend; ya no se borran líneas). Las ventas inválidas se señalan pero cuentan en los indicadores. Punto de recompra: se quitaron el valor general y el aviso; el campo `pto_recompra` sigue en los formularios de stock (el contrato lo exige). Sin reporte de empleados por ahora.
- **Paleta de colores (aprobada el 2026-11-29):** vino `#592231` (menú, títulos, texto), ciruela `#8C3565` (acciones, primario de Bootstrap), malva `#A67C87` (secundario y bordes, no para texto pequeño), rosa `#F2BDE4` (resaltados), durazno `#F2D0BD` (superficies cálidas), arena `#D9B9A7` (insignias y divisores) y fondo crema `#FBF5F1`. Errores, Eliminar, éxito y avisos usan los colores de Bootstrap (`danger`, `success`, `warning`). Detalle por vista en `docs/spec.md`, sección 3.
- **Fuera de alcance:** idioma, celular, navegadores y despliegue no se implementan. Se quitaron del fuera de alcance "descuento automático de stock" (sí se hace) y "cambios al backend".

## Estado
- Proyecto Angular **inicializado** (2026-11-29) con Angular 22.3.0, zoneless, rutas, CSS, Vitest y ng-bootstrap 21 (Bootstrap 5.3.9 cargado en `angular.json`). Entornos en `src/environments/` con `apiUrl`. `npm start`, `npm test` y `npm run build` funcionan. Paleta aplicada en `src/styles.css` (variables `--tl-*`, variables de Bootstrap con sus versiones `-rgb`, botones, paginador y foco de campos). Las cuatro pantallas están integradas en `main` (2026-11-29) y probadas contra el backend real (contrato v3, con Docker): Inicio, Sedes, Empleados (ventas, acumulado y comisión) y Productos (stock por sede, categorías, proveedores y los filtros "Sin ventas" y "Sobre el promedio de su categoría").
- `docs/spec.md`, `docs/objetivo.md` y `docs/especificaciones.md` **revisados** con el equipo (2026-11-29). `docs/stack.md` y `docs/practicas.md` completos (2026-11-29). Paleta de colores definida en `docs/spec.md`, sección 3 (2026-11-29).
- Configuración con `environment.ts` de Angular, no `.env` (se borró `.env.example`).

## Estado del repositorio (2026-11-29)
- Público en https://github.com/devinalzate/TrendyLokuraFrontend, rama `main`.
- Los nombres de los integrantes no se publican en el repo.

## Pendientes para la próxima sesión

### Decisiones abiertas
- **CORS:** resuelto con `CORS_ALLOWED_ORIGINS` del backend; falta que agreguen `http://localhost:4200` a su valor por defecto.
- **Ventas inválidas:** ya no se pueden borrar (v3); falta decidir cómo se corrigen (spec, sección 9).
- **Ventas de una sede:** confirmar si se cuentan por líneas (como hoy en el código) o por ventas (spec, sección 9).
- **Pregunta para el backend:** si `descuento` es un porcentaje.

### Siguiente
- Plan por ramas completado (2026-11-29): `feature/nucleo`, `feature/inicio`, `feature/sedes`, `fix/nucleo-productos`, `feature/empleados`, `feature/productos` y `docs/cierre` integradas en `main`.
- Resolver las decisiones abiertas de arriba.
