# Spec del frontend

> Documento vivo: se completa conversando con el equipo, sesión a sesión.
> Fuente de verdad del backend: [`backend/contrato-endpoints-v2.md`](backend/contrato-endpoints-v2.md).
>
> **Estado (2026-11-29):** borrador para revisión. Lo marcado como **Propuesta** no ha sido aprobado por el equipo. Las dudas abiertas están en la sección 9.

## 1. Alcance

Aplicación web para un **administrador** de Trendy Lokura que sirve como fuente de verdad de sedes, empleados y productos, y permite consultar, registrar, modificar y eliminar su información. Consume los 45 endpoints CRUD del contrato v2; los indicadores y conteos se calculan en el front.

### Regla de negocio del front: sede de una venta

El contrato v2 no la impone; la define el equipo y la aplica el front.

- La **sede de una venta** es la sede del empleado que la realizó (`venta.id_empleado` → `empleados.id_sede`).
- Una venta es **válida** si esa sede tiene una fila de `stock` para el producto vendido (aunque su cantidad sea 0).
- `productos.id_sede` se considera un dato informativo (**sede de registro** del producto) y no interviene en la regla.

## 2. Pantallas

### Estructura general

- Un **recuadro principal** que ocupa toda la pantalla y muestra el contenido de la sección activa.
- Navegación por un **menú lateral** oculto que se despliega al oprimir un ícono de tres líneas horizontales.
- Opciones del menú: **Inicio**, **Sedes**, **Empleados** y **Productos**.

### 2.1 Inicio

Cuadrícula de **2×2** con cuatro tarjetas:

| Tarjeta | Contenido | Ver detalles |
|---|---|---|
| Producto más vendido | Un solo producto (no un top) | Lleva a Productos con ese producto abierto |
| Sedes con menos ventas | Las 3 sedes con menos ventas | Lleva a Sedes con esas 3 sedes primero y resaltadas |
| Total vendido | Número de ventas | No tiene |
| Empleado que más vende | Un solo empleado | Lleva a Empleados con el pop-up de ese empleado abierto |

- Si no hay ventas registradas, se muestra **0**.

### 2.2 Sedes

- **Superior:** botón **Registrar sede**.
- **Contenido:** tarjetas en filas y columnas, con **paginación de 20**. Cada tarjeta muestra el **nombre** y el **id** de la sede.
- **Orden:** al llegar desde Inicio, las 3 sedes con menos ventas aparecen primero y resaltadas.
- **Clic en una tarjeta:** la tarjeta se amplía (zoom) y muestra la opción **Ver detalles** debajo del nombre.
- **Pop-up de detalles:**
  - Administrador de la sede (nombre). Si `id_admin` es null: "Sin administrador asignado".
  - Número de ventas de la sede (según la regla de la sección 1).
  - Lista de empleados de la sede: **solo el nombre**, como enlace a Empleados con el pop-up de ese empleado abierto.
  - Botones **Editar** y **Eliminar**.

**Formularios:**

| Operación | Campos | Reglas |
|---|---|---|
| Registrar | `id_sede`, `nombre` | El id lo asigna el usuario. Nombre obligatorio y único. Se registra sin administrador (`id_admin` null), según el orden de registro del contrato. |
| Editar | `nombre`, `id_admin` (opcional) | El id no se edita. El administrador se elige **solo entre los empleados de esa sede** (regla del front). Un empleado no puede administrar dos sedes (409 `uq_sedes_admin`). |
| Eliminar | — | El backend lo bloquea (409) si la sede tiene empleados, proveedores, productos o stock. Pedir confirmación antes. |

### 2.3 Empleados

- **Superior:**
  - Barra de **búsqueda** por empleado. **Propuesta:** buscar por nombre o cédula, coincidencia parcial.
  - **Filtro** con dos opciones: **sede** y **número de ventas** (rango mínimo–máximo).
  - Botón **Registrar empleado**.
  - **Propuesta:** botón **Registrar venta** (ver 2.5).
- **Contenido:** lista; cada fila tiene tres columnas:
  1. "Foto": una letra estilizada con la inicial del nombre (estilo a cargo de la compañera).
  2. Nombre del empleado.
  3. **Ver detalles**.
- **Pop-up de detalles:**
  - La letra estilizada.
  - Cédula, nombre, correo, sueldo y sede (con su nombre).
  - Si es administrador de alguna sede.
  - Número de ventas.
  - **Comisión** (máximo una): venta y producto a los que corresponde. No tiene monto ni tasa.
  - **Acumulado** (`ventas_por_empleado`): producto, cantidad y descuento. Aviso: es un registro manual y puede no coincidir con las ventas.
  - Botones **Editar** y **Eliminar**.
  - **Propuesta:** las ventas del empleado y la gestión de comisión y acumulado (ver 2.5).

**Formularios:**

| Operación | Campos | Reglas |
|---|---|---|
| Registrar | `cedula`, `nombre`, `correo`, `sueldo`, `id_sede` | Cédula como texto de 6 a 15 dígitos. Nombre no vacío. Correo único con formato `%@%.%`. Sueldo > 0. Sede elegida de una lista. |
| Editar | `nombre`, `correo`, `sueldo`, `id_sede` | La cédula no se edita. Si el empleado es administrador y se le cambia la sede, la sede anterior queda sin administrador (ver nota). |
| Eliminar | — | El backend lo bloquea (409) si tiene ventas o acumulado. Si es administrador, la sede queda sin administrador automáticamente (`ON DELETE SET NULL`). Pedir confirmación antes. |

> **Nota sobre el cambio de sede de un administrador:** el backend no lo resuelve solo. El front hace dos peticiones: (1) `PUT /api/sedes/{id}` con `id_admin` null y (2) `PUT /api/empleados/{cedula}`. No hay transacción entre ellas; si la segunda falla, la sede ya quedó sin administrador y se le avisa al usuario.

### 2.4 Productos

- **Superior derecha:** botones **Categorías**, **Proveedores** y **Crear producto**.
- **Contenido:** tarjetas de productos con **filtro por categoría**.
- **Detalle del producto (al abrir una tarjeta):**
  - Sedes donde el producto tiene stock, **incluidas las que tienen cantidad 0**, que se informan como tales.
  - Botones **Editar** y **Eliminar** del producto.
  - Botón para **agregar el producto a una sede** (crear su fila de stock).
- **Pop-up por sede (al elegir una sede del detalle):**
  - Nombre de la sede.
  - Stock (cantidad) y punto de recompra.
  - Aviso de recompra cuando la cantidad esté por debajo del punto de recompra.
  - Número de veces que el producto aparece en ventas de esa sede.
  - Empleado que más vende ese producto en esa sede.
  - Botón para **editar el stock**.
  - **Propuesta:** botón **Quitar de la sede** (ver abajo).

**Pop-ups de Categorías y Proveedores:** cada uno lista sus registros y permite registrar, editar y eliminar.

**Formularios:**

| Operación | Campos | Reglas |
|---|---|---|
| Crear producto | `id_producto`, `nombre`, `id_categoria`, `id_proveedor`, `id_sede` (sede de registro), `precio`; opcionalmente, stock en una o varias sedes | Nombre único dentro de su categoría. Precio > 0. Categoría, proveedor y sede deben existir. |
| Editar producto | `nombre`, `id_categoria`, `id_proveedor`, `id_sede`, `precio` | El id no se edita. |
| Eliminar producto | — | Bloqueado (409) si tiene ventas o acumulados. Si procede, su stock se borra en cascada. Pedir confirmación. |
| Agregar a sede (stock) | `id_sede`, `cantidad`, `pto_recompra` | Solo sedes donde aún no tiene stock. Cantidad ≥ 0. El punto de recompra viene **prellenado con un valor general** y se puede cambiar. |
| Editar stock | `cantidad`, `pto_recompra` | Ambos ≥ 0. |
| Proveedor | `id_proveedor`, `nombre`, `id_sede` | Nombre no vacío; la sede es obligatoria. Eliminar se bloquea (409) si tiene categoría o productos. |
| Categoría | `id_categoria`, `nombre`, `id_proveedor` | Nombre único. Cada proveedor puede tener **una sola** categoría (409 `uq_categoria_proveedor`); la lista muestra solo proveedores libres. Eliminar se bloquea (409) si tiene productos. |

> **Stock al crear el producto:** primero se crea el producto y luego una fila de stock por cada sede elegida. Son peticiones separadas sin transacción conjunta: si alguna falla, se avisa y el stock se puede agregar después desde el detalle.

**Propuesta — Quitar un producto de una sede:**

- El botón **Quitar de la sede** borra la fila de stock (`DELETE /api/stock/{id_producto}/{id_sede}`).
- El backend lo permite siempre, porque ninguna tabla depende de `stock`. Pero si en esa sede ya hay ventas del producto, quitarlo dejaría esas ventas inválidas según la regla de la sección 1.
- Por eso el front **solo lo permite si no hay ventas del producto hechas por empleados de esa sede**. Si las hay, el botón se bloquea con un mensaje que sugiere dejar la cantidad en 0: el producto sigue apareciendo en la sede como "sin unidades" y las ventas conservan su validez.
- Pide confirmación antes de borrar.

### 2.5 Propuesta — Ventas, comisiones y acumulados

El menú no tiene una sección de Ventas. Como toda venta la realiza un empleado y la regla de la sede depende del empleado, se propone gestionarlas desde **Empleados**.

**Registrar una venta**

- Desde el botón **Registrar venta** en la parte superior de Empleados, o desde el pop-up de un empleado (con ese empleado ya seleccionado).
- Una venta tiene varias **líneas**, una por producto. En el modelo, cada línea es una fila de `venta` con el mismo `id_venta`.
- Campos de la venta:
  - `id_venta`: lo asigna el usuario; se prellena con el mayor id existente + 1 y se puede cambiar.
  - Empleado.
  - Cédula del cliente: texto de 6 a 15 dígitos.
- Campos de cada línea:
  - Producto: la lista **solo muestra productos con stock en la sede del empleado** (regla de la sección 1). Si la cantidad es 0 o está por debajo del punto de recompra, se avisa.
  - Descuento: entre 0 y 99,99; por defecto 0.
  - Un producto no puede repetirse en la misma venta (PK `pk_venta`).
- **Envío:** un `POST /api/ventas` por línea, en orden. No hay transacción conjunta. Si una línea falla, se indica cuáles se guardaron y cuáles no, y se pueden reintentar las fallidas con el mismo `id_venta`.
- **Stock:** el contrato no descuenta stock al registrar ventas y `venta` no tiene cantidad. El front tampoco lo modifica.

**Ver, editar y eliminar ventas (en el pop-up del empleado)**

- Lista de ventas del empleado, agrupadas por `id_venta`, con sus productos, cliente y descuentos.
- **Editar:** se puede cambiar la cédula del cliente (se aplica a todas las líneas de la venta) y el descuento de cada línea. No se cambia el empleado, para no romper la regla de la sede.
- **Eliminar:** por línea o la venta completa, con confirmación. El backend bloquea (409) una línea que tenga comisión; el mensaje indica eliminar primero la comisión.

**Acumulado (`ventas_por_empleado`, en el pop-up del empleado)**

- Si el empleado no tiene acumulado: botón **Registrar acumulado** con producto, cantidad (> 0) y descuento (0 a 99,99; por defecto 0).
- Si lo tiene: **Editar** (producto, cantidad y descuento) y **Eliminar**. Eliminar se bloquea (409) si tiene comisión.

**Comisión (en el pop-up del empleado)**

- **Registrar comisión** solo está disponible si el empleado tiene acumulado (FK `fk_comisiones_empleado`) y todavía no tiene comisión (`uq_comisiones_empleado`); si no, el botón explica por qué está deshabilitado.
- Campos: `id_comision` y la línea de venta. La lista de líneas **solo muestra ventas de ese empleado** (regla del front; el contrato advierte que las FK no lo garantizan).
- **Editar** (cambiar la línea de venta) y **Eliminar**. Eliminar la comisión no borra la venta ni el acumulado.

## 3. Paleta de colores y estilo visual
> A cargo de una compañera del equipo.

## 4. Navegación y rutas

- Menú lateral con Inicio, Sedes, Empleados y Productos.
- Navegación directa desde otras pantallas:
  - Inicio → Productos con el producto más vendido abierto.
  - Inicio → Sedes con las 3 sedes con menos ventas primero y resaltadas.
  - Inicio → Empleados con el pop-up del empleado que más vende abierto.
  - Sedes (lista de empleados del pop-up) → Empleados con el pop-up de ese empleado abierto.

**Propuesta de rutas:**

| Ruta | Pantalla |
|---|---|
| `/` | Redirige a `/inicio` |
| `/inicio` | Inicio |
| `/sedes` | Sedes; `?resaltar=1,2,3` pone esas sedes primero y resaltadas |
| `/empleados` | Empleados; `?cedula=X` abre el pop-up de ese empleado |
| `/productos` | Productos; `?id=X` abre el detalle de ese producto |

## 5. Funciones por pantalla

| Pantalla | Funciones |
|---|---|
| Inicio | Ver el producto más vendido, las 3 sedes con menos ventas, el total de ventas y el empleado que más vende; ir al detalle de cada uno (salvo el total). |
| Sedes | Listar sedes paginadas; ver detalle (administrador, ventas, empleados); registrar, editar y eliminar sedes; ir al detalle de un empleado. |
| Empleados | Listar, buscar y filtrar empleados; ver detalle (datos, rol, ventas, comisión, acumulado); registrar, editar y eliminar empleados. **Propuesta:** registrar, ver, editar y eliminar ventas; gestionar comisión y acumulado. |
| Productos | Listar productos y filtrar por categoría; ver sedes con stock y el detalle por sede; crear, editar y eliminar productos; agregar a una sede y editar stock; gestionar categorías y proveedores. **Propuesta:** quitar un producto de una sede. |

## 6. Endpoints que usa cada pantalla

Numeración del contrato v2.

| Pantalla | Lectura | Escritura |
|---|---|---|
| Inicio | 01 sedes, 06 empleados, 21 productos, 26 stock, 31 ventas | — |
| Sedes | 01 sedes, 06 empleados, 26 stock, 31 ventas | 03 POST, 04 PUT, 05 DELETE sedes |
| Empleados | 01 sedes, 06 empleados, 21 productos, 26 stock, 31 ventas, 36 ventas por empleado, 41 comisiones | 08 POST, 09 PUT, 10 DELETE empleados; 04 PUT sedes (cambio de sede de un administrador). **Propuesta:** 33–35 ventas, 38–40 ventas por empleado, 43–45 comisiones |
| Productos | 01 sedes, 06 empleados, 11 proveedores, 16 categorías, 21 productos, 26–27 stock, 31 ventas | 23–25 productos, 28–29 stock, 13–15 proveedores, 18–20 categorías. **Propuesta:** 30 DELETE stock |

## 7. Reportes y cálculos en el front

El backend no tiene endpoints de reportes ni paginación; el front pide las colecciones completas y calcula.

| Cálculo | Cómo se obtiene |
|---|---|
| Sede de una venta | Sede del empleado; la venta es válida si esa sede tiene stock del producto (sección 1). |
| Producto más vendido | Producto con más líneas en `venta`. Cada línea cuenta como una unidad porque `venta` no tiene cantidad. |
| 3 sedes con menos ventas | Conteo de ventas por sede; las sedes sin ventas cuentan con 0. |
| Total vendido | Número de `id_venta` distintos en `venta`. |
| Empleado que más vende | Empleado con más líneas en `venta`. No se usa `ventas_por_empleado` porque es manual y puede no coincidir. |
| Ventas de una sede | Conteo de ventas cuya sede es esa sede. |
| Ventas de un empleado | Conteo de líneas de `venta` de ese empleado. |
| Ventas de un producto en una sede | Líneas de `venta` de ese producto hechas por empleados de esa sede. |
| Empleado que más vende un producto en una sede | Entre esas líneas, el empleado con más. |
| Aviso de recompra | `cantidad` < `pto_recompra` de la fila de stock. |
| Paginación de sedes | En el front, de a 20. |

## 8. Manejo de errores y mensajes al usuario

Formato de error del backend: `{status, error, constraint}`.

| Código | Causa | Tratamiento en el front |
|---|---|---|
| 400 | Validación, CHECK, NOT NULL o FK inexistente al escribir | Validar el formulario antes de enviar; si llega, mostrar qué campo corregir. |
| 404 | Registro inexistente | Avisar que el registro ya no existe y recargar la lista. |
| 409 | Duplicado (PK o UNIQUE) o eliminación bloqueada (RESTRICT) | Duplicado: indicar el valor repetido. RESTRICT: explicar qué registros lo impiden. Nunca borrar el historial automáticamente para forzar la eliminación. |
| 500 | Error de acceso a datos | Mensaje genérico, sin detalles internos. |
| 204 | Eliminación exitosa | No intentar leer un cuerpo JSON. |

Casos específicos ya definidos:
- Operaciones de varias peticiones sin transacción (crear producto con stock, registrar venta con varias líneas, cambiar la sede de un administrador): informar qué se guardó y qué falló.
- Eliminaciones: pedir confirmación antes de borrar.

## 9. Pendientes y preguntas para el backend

### Para revisar en el equipo
1. **Propuestas** de este documento: ventas, comisiones y acumulados en Empleados (2.5); quitar un producto de una sede (2.4); rutas (4); búsqueda por nombre o cédula (2.3).
2. **Empates:** si dos productos o empleados tienen las mismas ventas, o hay empate en el tercer puesto de las sedes. Sugerencia: el de menor id.
3. **El 0 sin ventas:** en Total vendido es 0; en las otras tres tarjetas de Inicio, ¿se muestra 0 o un texto como "Sin ventas registradas"?
4. **Ventas que no cumplen la regla de la sede** (por ejemplo, datos ya cargados en la base): ¿no se cuentan, se cuentan igual o se marcan como inconsistentes?
5. **Orden normal de las tarjetas de Sedes** (cuando no se llega desde Inicio): por id o por nombre.
6. **Contenido de las tarjetas de productos:** qué datos muestran (por ejemplo, nombre y precio).
7. **Paginación** en Empleados y Productos.
8. **Proveedor del producto:** el modelo permite que un producto tenga un proveedor distinto al de su categoría. Si se quiere que el filtro por categoría también separe por proveedor, el formulario debería tomar el proveedor de la categoría elegida.
9. **Valor general del punto de recompra:** dónde se configura (fijo en la configuración del front o guardado en el navegador), ya que el backend no tiene dónde guardarlo.
10. **Mensajes de error:** mostrar el texto del backend o un texto propio por `constraint`; aviso flotante o junto al campo.
11. **Reporte de empleados:** el análisis inicial mencionaba un reporte; definir si se exporta (PDF o CSV) y qué contiene.

### Para el backend
1. **CORS** para el origen del front (obligatorio; en desarrollo se puede usar un proxy).
2. ¿`descuento` es un porcentaje?
3. ¿Pueden imponer en la base la regla de la sede de una venta (por ejemplo, con un trigger)?
4. ¿Agregarán endpoints de reportes? (recomendables, no obligatorios).
