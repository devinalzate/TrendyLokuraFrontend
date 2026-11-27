# Contexto del proyecto – Trendy Lokura Frontend (Bases de Datos, UD)

Última actualización: 2026-11-26

> Réplica del `context.md` de la carpeta del proyecto (`../context.md`), adaptada al frontend. Si cambia algo del modelo o del backend, actualizar ambos.

## Qué es
Proyecto de semestre de Bases de Datos: una cadena de tiendas de cosméticos ("Trendy Lokura") con sedes en varias ciudades de Colombia, implementada en PostgreSQL. Este repositorio es el **frontend** que consume la API REST del backend.

**Grupo:** Paula Natalia Rincón, Ladi Yolima Martínez, Devin Santiago Alzate, Bettsy Liliana Garcés y Juan Camilo Moreno.

## Reparto
- **Frontend (este repo):** Devin Alzate y una compañera. La compañera se encarga de la paleta de colores y el estilo visual.
- **Backend:** los demás compañeros, en el repo https://github.com/devinalzate/TrendyLokuraBackend. Ellos deciden cómo organizarlo.
- **Fuente de verdad del backend:** `docs/backend/contrato-endpoints-v2.md` (45 endpoints CRUD). El front se construye contra ese contrato.

## Decisiones tomadas
- **No inventar convenciones ni reglas:** todo debe salir de lo descrito en los entregables y en el contrato v2.
- **Stack:** Angular, Bootstrap para estilos y, de ser posible, Vite como entorno de build y test. Ver `docs/stack.md`.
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
- No hay autenticación ni endpoints de reportes.

## Análisis de funciones del front (2026-11-26)
- Todas las funciones planteadas son posibles con los 45 endpoints, calculando en el front: detalle de sede, empleados con comisiones, reporte de empleados, productos filtrados por categoría y proveedor, producto más vendido, sedes con menos ventas, total vendido y empleado que más vende.
- **Obligatorio pedir al back:** CORS para el origen del front (el contrato v2 dice que no está implementado). En desarrollo se puede usar un proxy.
- **Confirmar con el back:** si `descuento` es un porcentaje.
- **Recomendable (no obligatorio):** endpoints de reportes en el back.
- Supuestos de los cálculos: los totales usan el precio actual del producto; la sede de una venta se deduce de la sede del empleado; los rankings usan `venta`, no `ventas_por_empleado`.

## Estado
- El proyecto Angular **todavía no está inicializado**. Solo existe la documentación base.

## Estado del repositorio (2026-11-26)
- Público en https://github.com/devinalzate/TrendyLokuraFrontend, rama `main`. Commit inicial `2d424a9`.

## Pendientes para la próxima sesión

### Documentación (se completa conversando, no por cuenta propia)
1. **`docs/objetivo.md`:** objetivo general, objetivos específicos, usuarios de la app y lo que queda fuera de alcance.
2. **`docs/spec.md`:** es el documento principal.
   - Definir las pantallas y su estructura. Insumos de la conversación del 2026-11-25: lista de 13 vistas candidatas (CRUD de las 9 tablas, panel de inicio, detalle de sede, demostración de integridad y guía de alta inicial).
   - Funciones ya planteadas por el equipo: detalle de sede con sus empleados y sus comisiones; todos los empleados con sus comisiones y un reporte; productos filtrados por categoría y proveedor; producto más vendido, sedes con menos ventas, total vendido y empleado que más vende, cada uno con su detalle. Ver "Análisis de funciones del front".
   - Asignar los endpoints de cada pantalla, la navegación, los reportes y cálculos en el front, y el manejo de errores.
   - La sección "Paleta de colores y estilo visual" queda reservada para la compañera.
3. **`docs/especificaciones.md`:** requisitos funcionales y no funcionales, restricciones y dependencias del backend.
4. **`docs/practicas.md`:** convenciones de código, carpetas, consumo de la API, Bootstrap, pruebas y git.
5. **`docs/stack.md`:** versiones exactas y cómo encaja Vite con Angular (el CLI usa Vite en el servidor de desarrollo; Vitest para pruebas). Librería para generar reportes (PDF o CSV).

### Decisiones abiertas
- **`.env` en Angular:** Angular no lee `.env` de forma nativa (usa `environment.ts`). Decidir si se agrega una herramienta para leer `.env` o se usan los `environment.ts`, y actualizar el README y `.env.example`.
- **CORS o proxy:** pedir CORS al backend y/o configurar el proxy del servidor de desarrollo.
- **Nombres del grupo en el repo público** (README y `context.md`): confirmar si se dejan.
- **Preguntas para el backend:** si `descuento` es un porcentaje; si agregarán endpoints de reportes (recomendables, no obligatorios).

### Después de la documentación
- Inicializar el proyecto Angular dentro de este repo y completar en el README los comandos de instalación, ejecución, pruebas, build y despliegue, y la estructura de `src/`.
