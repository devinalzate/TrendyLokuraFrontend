# Contexto del proyecto – Trendy Lokura Frontend (Bases de Datos, UD)

Última actualización: 2026-11-29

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

## Decisiones de interfaz (conversación del 2026-11-28 y 2026-11-29)
Detalle completo en `docs/spec.md`. Resumen:
- **Usuario:** un único rol, el administrador (sin login). La app es su fuente de verdad de sedes, empleados y productos, con consulta, registro, edición y eliminación.
- **Estructura:** recuadro principal a pantalla completa y menú lateral (ícono de tres líneas) con **Inicio, Sedes, Empleados y Productos**. No hay sección de Ventas.
- **Inicio:** cuadrícula 2×2 con producto más vendido (uno solo), 3 sedes con menos ventas, total vendido (número de ventas, sin "ver detalles") y empleado que más vende. "Ver detalles" lleva a la sección con el registro abierto o resaltado. Sin ventas se muestra 0.
- **Sedes:** tarjetas (nombre e id) paginadas de a 20; "Registrar sede" arriba; zoom al hacer clic y "ver detalles" con administrador, ventas y empleados (solo nombre, con enlace a su detalle), más Editar y Eliminar. Al llegar desde Inicio, las 3 con menos ventas van primero y resaltadas. El administrador solo puede ser un empleado de esa sede.
- **Empleados:** lista (inicial estilizada, nombre, "ver detalles"); búsqueda y filtro por sede y por rango de número de ventas (la edad se quitó: no existe en el modelo). El pop-up muestra todos los datos, incluidos comisión y acumulado. Operaciones como en Sedes. Si un administrador cambia de sede, su sede anterior queda sin administrador.
- **Productos:** tarjetas con filtro por categoría; arriba a la derecha "Categorías", "Proveedores" (cada uno con su pop-up de gestión) y "Crear producto". El detalle muestra las sedes con stock, incluidas las de cantidad 0; cada sede abre un pop-up con stock, aviso de recompra, ventas en esa sede y empleado que más lo vende. El stock se ingresa al crear el producto o desde el detalle. El punto de recompra se prellena con un valor general y se puede cambiar.
- **Regla de la sede de una venta (definida por el equipo, el contrato no la impone):** la sede de una venta es la del empleado, y la venta es válida si esa sede tiene stock del producto (aunque sea 0). `productos.id_sede` queda como "sede de registro", informativa.
- **Propuestas de Claude pendientes de revisión:** ventas, comisiones y acumulados gestionados desde Empleados (`spec.md` 2.5); quitar un producto de una sede solo si no tiene ventas en ella; rutas con parámetros para abrir registros.

## Estado
- El proyecto Angular **todavía no está inicializado**.
- `docs/spec.md`, `docs/objetivo.md` y `docs/especificaciones.md` están en **borrador para revisión** (2026-11-29). `docs/stack.md` y `docs/practicas.md` siguen vacíos.

## Estado del repositorio (2026-11-29)
- Público en https://github.com/devinalzate/TrendyLokuraFrontend, rama `main`. Commit inicial `2d424a9`.

## Pendientes para la próxima sesión

### Revisión de los borradores
1. Revisar las propuestas de `docs/spec.md` y las dudas de su sección 9: empates en Inicio, qué mostrar sin ventas en las tarjetas distintas al total, ventas existentes que no cumplen la regla de la sede, orden normal de las sedes, contenido de las tarjetas de productos, paginación en Empleados y Productos, proveedor del producto frente al de su categoría, dónde se configura el punto de recompra general, estilo de los mensajes de error y el reporte de empleados.
2. Confirmar el "fuera de alcance" de `docs/objetivo.md`.
3. Definir los requisitos no funcionales de `docs/especificaciones.md` (idioma, celular, navegadores, despliegue).

### Documentación restante (se completa conversando, no por cuenta propia)
4. **`docs/practicas.md`:** convenciones de código, carpetas, consumo de la API, Bootstrap, pruebas y git.
5. **`docs/stack.md`:** versiones exactas y cómo encaja Vite con Angular (el CLI usa Vite en el servidor de desarrollo; Vitest para pruebas). Librería para generar reportes (PDF o CSV). Nota: en el equipo de una integrante se instaló Angular CLI 22.3.0 de forma global (Node 24.18.1, npm 11.16.0); la versión del proyecto aún no está fijada.
6. La sección "Paleta de colores y estilo visual" de `docs/spec.md` queda reservada para la compañera.

### Decisiones abiertas
- **`.env` en Angular:** Angular no lee `.env` de forma nativa (usa `environment.ts`). Decidir si se agrega una herramienta para leer `.env` o se usan los `environment.ts`, y actualizar el README y `.env.example`.
- **CORS o proxy:** pedir CORS al backend y/o configurar el proxy del servidor de desarrollo.
- **Nombres del grupo en el repo público** (README y `context.md`): confirmar si se dejan.
- **Preguntas para el backend:** si `descuento` es un porcentaje; si pueden imponer en la base la regla de la sede de una venta (por ejemplo, con un trigger); si agregarán endpoints de reportes (recomendables, no obligatorios).

### Después de la documentación
- Inicializar el proyecto Angular dentro de este repo y completar en el README los comandos de instalación, ejecución, pruebas, build y despliegue, y la estructura de `src/`.
