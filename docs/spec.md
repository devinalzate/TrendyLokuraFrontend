# Spec del frontend

> Documento vivo: se completa conversando con el equipo, sesión a sesión.
> Fuente de verdad del backend: [`backend/contrato-endpoints-v3.md`](backend/contrato-endpoints-v3.md) (lo implementado). El v2 queda como referencia histórica.
>
> **Cambio al contrato v3 (2026-11-29):** el backend genera los ids de sedes, proveedores, categorías, productos y comisiones; una venta se registra con un solo `POST` de varias líneas que descuenta el stock en el servidor; ventas y comisiones ya no se pueden eliminar (405).
>
> **Estado (2026-11-29):** revisado con el equipo. Las propuestas iniciales quedaron aprobadas; las dudas que siguen abiertas están en la sección 9.

## 1. Alcance

Aplicación web para un **administrador** de Trendy Lokura que sirve como fuente de verdad de sedes, empleados y productos, y permite consultar, registrar, modificar y eliminar su información. Consume los endpoints CRUD del contrato v3; los indicadores y conteos se calculan en el front.

### Regla de negocio del front: sede de una venta

La define el equipo. Desde el contrato v3, el backend también la aplica al registrar una venta: descuenta una unidad por línea del stock de la sede del empleado y responde 409 si no hay existencias.

- La **sede de una venta** es la sede del empleado que la realizó (`venta.id_empleado` → `empleados.id_sede`).
- Una venta es **válida** si esa sede tiene una fila de `stock` para el producto vendido.
- **Al registrarla**, además, esa fila debe tener **al menos una unidad**: con stock en 0 la venta se bloquea (el backend descuenta una unidad por línea y responde 409 si no alcanza). Para las ventas ya registradas solo se revisa que exista la fila, porque la cantidad cambia con el tiempo.
- `productos.id_sede` se considera un dato informativo (**sede de registro** del producto) y no interviene en la regla.
- Las ventas que **no cumplen** la regla (por ejemplo, datos ya cargados en la base) no son válidas. Con el contrato v3 **ya no se pueden borrar** (405); cómo se corrigen está pendiente con el equipo (sección 9).
- El front **verifica la regla por su cuenta** (no confía solo en el backend): la valida antes de registrar una venta y **detecta y señala** las ventas existentes que no la cumplen. Mientras no se corrijan, **sí cuentan** en los indicadores y conteos de ventas.

### Empates

Cuando dos o más registros empatan en un indicador o ranking (producto más vendido, empleado que más vende, sedes con menos ventas, empleado que más vende un producto en una sede), se resuelve por **orden de id**: gana el de menor id.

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

- Si no hay ventas registradas, **todas las tarjetas** muestran **0**.
- Los empates se resuelven por orden de id (sección 1).

### 2.2 Sedes

- **Superior:** botón **Registrar sede**.
- **Contenido:** tarjetas en filas y columnas, con **paginación de 20**. Cada tarjeta muestra el **nombre** y el **id** de la sede.
- **Orden:** por **nombre**. Al llegar desde Inicio, las 3 sedes con menos ventas aparecen primero y resaltadas.
- **Clic en una tarjeta:** la tarjeta se amplía (zoom) y muestra la opción **Ver detalles** debajo del nombre.
- **Pop-up de detalles:**
  - Administrador de la sede (nombre). Si `id_admin` es null: "Sin administrador asignado".
  - Número de ventas de la sede (según la regla de la sección 1).
  - Lista de empleados de la sede: **solo el nombre**, como enlace a Empleados con el pop-up de ese empleado abierto.
  - Botones **Editar** y **Eliminar**.

**Formularios:**

| Operación | Campos | Reglas |
|---|---|---|
| Registrar | `nombre` | El id lo genera el backend (enviarlo da 400). Nombre obligatorio y único. Se registra sin administrador (`id_admin` null), según el orden de registro del contrato. |
| Editar | `nombre`, `id_admin` (opcional) | El id no se edita. El administrador se elige **solo entre los empleados de esa sede** (regla del front). Un empleado no puede administrar dos sedes (409 `uq_sedes_admin`). |
| Eliminar | — | El backend lo bloquea (409) si la sede tiene empleados, proveedores, productos o stock. Pedir confirmación antes. |

### 2.3 Empleados

- **Superior:**
  - Barra de **búsqueda** por empleado: por nombre o cédula, coincidencia parcial.
  - **Filtro** con dos opciones: **sede** y **número de ventas** (rango mínimo–máximo).
  - Botón **Registrar empleado**.
  - Botón **Registrar venta** (ver 2.5).
- **Contenido:** lista **paginada de a 20**; cada fila tiene tres columnas:
  1. "Foto": una letra estilizada con la inicial del nombre (círculo arena con letra vino, ver 3.3).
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
  - Las ventas del empleado y la gestión de comisión y acumulado (ver 2.5).

**Formularios:**

| Operación | Campos | Reglas |
|---|---|---|
| Registrar | `cedula`, `nombre`, `correo`, `sueldo`, `id_sede` | Cédula como texto de 6 a 15 dígitos. Nombre no vacío. Correo único con formato `%@%.%`. Sueldo > 0. Sede elegida de una lista. |
| Editar | `nombre`, `correo`, `sueldo`, `id_sede` | La cédula no se edita. Si el empleado es administrador y se le cambia la sede, la sede anterior queda sin administrador (ver nota). |
| Eliminar | — | El backend lo bloquea (409) si tiene ventas o acumulado. Si es administrador, la sede queda sin administrador automáticamente (`ON DELETE SET NULL`). Pedir confirmación antes. |

> **Nota sobre el cambio de sede de un administrador:** el backend no lo resuelve solo. El front hace dos peticiones: (1) `PUT /api/sedes/{id}` con `id_admin` null y (2) `PUT /api/empleados/{cedula}`. No hay transacción entre ellas; si la segunda falla, la sede ya quedó sin administrador y se le avisa al usuario.

### 2.4 Productos

- **Superior derecha:** botones **Categorías**, **Proveedores** y **Crear producto**.
- **Contenido:** tarjetas de productos **paginadas de a 20**, con **filtro por categoría**.
- **Consultas del backend** (contrato v3, sección 7.1), que se combinan con el filtro por categoría: **Todos**, **Sin ventas** (`GET /api/productos/sin-ventas`, subconsulta `NOT IN`) y **Precio sobre el promedio de su categoría** (`GET /api/productos/sobre-promedio-categoria`, subconsulta correlacionada). Se vuelven a pedir cuando cambian los productos o las ventas.
- **Cada tarjeta** muestra todos los datos del producto que entrega el backend **excepto los ids**, y en lugar de los ids de las relaciones muestra sus nombres: nombre, precio, nombre de la categoría, nombre del proveedor y nombre de la sede de registro.
- **Detalle del producto (al abrir una tarjeta):**
  - Sedes donde el producto tiene stock, **incluidas las que tienen cantidad 0**, que se informan como tales.
  - Botones **Editar** y **Eliminar** del producto.
  - Botón para **agregar el producto a una sede** (crear su fila de stock).
- **Pop-up por sede (al elegir una sede del detalle):**
  - Nombre de la sede.
  - Stock (cantidad) y punto de recompra.
  - Número de veces que el producto aparece en ventas de esa sede.
  - Empleado que más vende ese producto en esa sede.
  - Botón para **editar el stock**.
  - Botón **Quitar de la sede** (ver abajo).

**Pop-ups de Categorías y Proveedores:** cada uno lista sus registros y permite registrar, editar y eliminar.

**Formularios:**

| Operación | Campos | Reglas |
|---|---|---|
| Crear producto | `nombre`, `id_categoria`, `id_proveedor`, `id_sede` (sede de registro), `precio`; opcionalmente, stock en una o varias sedes | Nombre único dentro de su categoría. Precio > 0. Categoría, proveedor y sede deben existir. Categoría y proveedor se eligen **por separado**: el proveedor del producto puede ser distinto al de su categoría. |
| Editar producto | `nombre`, `id_categoria`, `id_proveedor`, `id_sede`, `precio` | El id lo genera el backend y no se edita. |
| Eliminar producto | — | Bloqueado (409) si tiene ventas o acumulados. Si procede, su stock se borra en cascada. Pedir confirmación. |
| Agregar a sede (stock) | `id_sede`, `cantidad`, `pto_recompra` | Solo sedes donde aún no tiene stock. Cantidad ≥ 0. El punto de recompra lo escribe el administrador; es obligatorio (el contrato lo exige) y ≥ 0. |
| Editar stock | `cantidad`, `pto_recompra` | Ambos ≥ 0. |
| Proveedor | `nombre`, `id_sede` (el id lo genera el backend) | Nombre no vacío; la sede es obligatoria. Eliminar se bloquea (409) si tiene categoría o productos. |
| Categoría | `nombre`, `id_proveedor` (el id lo genera el backend) | Nombre único. Cada proveedor puede tener **una sola** categoría (409 `uq_categoria_proveedor`); la lista muestra solo proveedores libres. Eliminar se bloquea (409) si tiene productos. |

> **Stock al crear el producto:** primero se crea el producto (el backend devuelve su id) y luego una fila de stock por cada sede elegida, con ese id. Son peticiones separadas sin transacción conjunta: si alguna falla, se avisa y el stock se puede agregar después desde el detalle.

**Quitar un producto de una sede:**

- El botón **Quitar de la sede** borra la fila de stock (`DELETE /api/stock/{id_producto}/{id_sede}`).
- El backend lo permite siempre, porque ninguna tabla depende de `stock`. Pero si en esa sede ya hay ventas del producto, quitarlo dejaría esas ventas inválidas según la regla de la sección 1.
- Por eso el front **solo lo permite si no hay ventas del producto hechas por empleados de esa sede**. Si las hay, el botón se bloquea con un mensaje que sugiere dejar la cantidad en 0: el producto sigue apareciendo en la sede como "sin unidades" y las ventas conservan su validez.
- Pide confirmación antes de borrar.

### 2.5 Ventas, comisiones y acumulados

El menú no tiene una sección de Ventas. Como toda venta la realiza un empleado y la regla de la sede depende del empleado, se gestionan desde **Empleados**.

**Registrar una venta**

- Desde el botón **Registrar venta** en la parte superior de Empleados, o desde el pop-up de un empleado (con ese empleado ya seleccionado).
- Una venta tiene varias **líneas**, una por producto. En el modelo, cada línea es una fila de `venta` con el mismo `id_venta`, que **asigna el backend** (enviarlo da 400).
- Campos de la venta:
  - Empleado.
  - Cédula del cliente: texto de 6 a 15 dígitos.
- Campos de cada línea:
  - Producto: la lista **solo muestra productos con stock en la sede del empleado** (regla de la sección 1). Los productos con cantidad 0 en esa sede aparecen pero **no se pueden elegir**.
  - Descuento: entre 0 y 99,99; por defecto 0.
  - Un producto no puede repetirse en la misma venta (PK `pk_venta`).
- **Envío:** un solo `POST /api/ventas` con `{id_empleado, id_cliente, lineas: [{id_producto, descuento}]}`. Es una transacción: si una línea falla, **no se guarda ninguna** y el formulario conserva lo escrito para corregir y reintentar.
- **Stock:** lo descuenta el **backend**, una unidad por línea en la sede del empleado. El front **no** hace `PUT` de stock al vender; después del registro recarga ventas y stock.

**Ver y editar ventas (en el pop-up del empleado)**

- Lista de ventas del empleado, agrupadas por `id_venta`, con sus productos, cliente y descuentos. Las líneas que no cumplen la regla de la sede aparecen **señaladas** como inválidas.
- **Editar:** se puede cambiar la cédula del cliente (se aplica a todas las líneas de la venta) y el descuento de cada línea. No se cambia el empleado, para no romper la regla de la sede.
- **Eliminar:** no existe en el contrato v3 (`DELETE` responde 405, para conservar el historial contable). No hay botón de eliminar ventas ni devolución de stock.

**Acumulado (`ventas_por_empleado`, en el pop-up del empleado)**

- Si el empleado no tiene acumulado: botón **Registrar acumulado** con producto, cantidad (> 0) y descuento (0 a 99,99; por defecto 0).
- Si lo tiene: **Editar** (producto, cantidad y descuento) y **Eliminar**. Eliminar se bloquea (409) si tiene comisión.

**Comisión (en el pop-up del empleado)**

- **Registrar comisión** solo está disponible si el empleado tiene acumulado (FK `fk_comisiones_empleado`) y todavía no tiene comisión (`uq_comisiones_empleado`); si no, el botón explica por qué está deshabilitado.
- Campo: la línea de venta (el `id_comision` lo genera el backend). La lista de líneas **solo muestra ventas de ese empleado** (regla del front; el contrato advierte que las FK no lo garantizan).
- **Editar** (cambiar la línea de venta). No se puede eliminar: el contrato v3 no tiene `DELETE` de comisiones (405).

## 3. Paleta de colores y estilo visual

> **Estado (2026-11-29):** aprobada por la compañera encargada del estilo.

Paleta de rosas y nudes con acento vino. Los tonos oscuros (vino y ciruela) llevan el texto y las acciones; los claros (rosa, durazno y arena) se usan como fondos y superficies.

### 3.1 Tonos y roles

| Tono | Nombre | Rol | Uso |
|---|---|---|---|
| `#592231` | **Vino** | Principal oscuro | Menú lateral, títulos, texto destacado, encabezados de pop-ups |
| `#8C3565` | **Ciruela** | Acción (primario de Bootstrap) | Botones principales, enlaces, "Ver detalles", página activa del paginador, foco de los campos |
| `#A67C87` | **Malva** | Secundario y bordes | Botones secundarios con borde (Cancelar, Editar), bordes de tarjetas y campos, separadores, texto de ayuda grande |
| `#F2BDE4` | **Rosa** | Resaltado | Sedes resaltadas al llegar desde Inicio, elemento seleccionado, opción del menú al pasar el mouse, insignia "Administrador" |
| `#F2D0BD` | **Durazno** | Superficie cálida | Fondo de las tarjetas de Inicio, encabezado de tablas y listas, barra de filtros |
| `#D9B9A7` | **Arena** | Superficie neutra | Insignias informativas ("Sin unidades"), divisores, fondo de la inicial de los empleados |
| `#FBF5F1` | **Crema** | Fondo general | Fondo de la aplicación (complemento de la paleta, en lugar del blanco puro) |

### 3.2 Contraste y reglas de uso

| Combinación | Contraste | Uso en texto |
|---|---|---|
| Vino sobre blanco, crema, rosa, durazno o arena | 6,7 a 12,4 | Sí, en cualquier fondo claro |
| Ciruela sobre blanco, crema, rosa o durazno | 4,7 a 7,5 | Sí |
| Ciruela sobre arena | 4,07 | Solo texto grande o en negrita |
| Blanco sobre ciruela (botones) | 7,47 | Sí |
| Malva sobre blanco o crema | 3,3 a 3,6 | Solo texto grande, bordes e íconos |
| Malva sobre rosa, durazno o arena | ~2 | No |

- El texto normal va siempre en vino o en ciruela.
- El malva no se usa para texto pequeño.
- Los botones ciruela llevan texto blanco.

### 3.3 Distribución por vista

**Estructura general**
- Menú lateral con fondo vino y texto durazno. Opción activa: fondo ciruela y texto blanco. Al pasar el mouse: fondo rosa y texto vino.
- Ícono de tres líneas en vino sobre el fondo crema.
- Títulos de sección en vino.

**Inicio**
- Las cuatro tarjetas con fondo durazno y borde superior grueso en ciruela.
- Indicador (número o nombre) grande en vino; etiqueta en ciruela.
- "Ver detalles" como enlace ciruela.

**Sedes**
- Tarjetas blancas con borde malva. La tarjeta ampliada al hacer clic toma borde ciruela y una sombra suave.
- Las 3 sedes con menos ventas (al llegar desde Inicio): fondo rosa y etiqueta "Menos ventas" en vino.
- Botón "Registrar sede" en ciruela.

**Empleados**
- Inicial estilizada: círculo arena con la letra en vino.
- Barra de búsqueda y filtros con fondo durazno.
- Filas alternadas blanco y crema; la fila bajo el mouse, en rosa.
- Insignia "Administrador": fondo rosa y texto vino.

**Productos**
- Tarjetas como las de Sedes.
- Filtro por categoría con *chips* de borde malva; el activo, ciruela con texto blanco.
- En el detalle, cada sede con stock tiene borde malva; con cantidad 0 lleva la insignia arena "Sin unidades" con texto vino.
- "Crear producto" en ciruela; "Categorías" y "Proveedores" como botones con borde malva.

**Pop-ups (modales)**
- Encabezado con fondo vino y título blanco; cuerpo blanco.
- Botón principal ciruela; Cancelar con borde malva.

**Paginador**
- Página activa en ciruela con texto blanco; las demás con número ciruela y borde malva.

### 3.4 Colores fuera de la paleta (a propósito)

El vino y la ciruela se parecen al rojo, así que los estados usan los colores de Bootstrap para distinguirse de los botones normales:

- **Errores:** alerta propia con fondo rojo claro (`danger`), como se definió en la sección 8.
- **Eliminar y confirmaciones de borrado:** rojo `danger`.
- **Éxito:** verde `success`.
- **Ventas que no cumplen la regla de la sede:** amarillo `warning`.

### 3.5 Aplicación en Bootstrap

Implementado en `src/styles.css`, que se carga después de Bootstrap (ver `practicas.md`).

**Variables de la paleta**

```css
:root {
  --tl-vino:    #592231;  --tl-vino-rgb:    89, 34, 49;
  --tl-ciruela: #8C3565;  --tl-ciruela-rgb: 140, 53, 101;
  --tl-malva:   #A67C87;  --tl-malva-rgb:   166, 124, 135;
  --tl-rosa:    #F2BDE4;
  --tl-durazno: #F2D0BD;
  --tl-arena:   #D9B9A7;
  --tl-fondo:   #FBF5F1;  --tl-fondo-rgb:   251, 245, 241;
}
```

**Variables globales de Bootstrap**

Bootstrap 5.3 arma la mayoría de sus colores con `rgba(var(--bs-...-rgb), opacidad)`. Por eso cada color se define **dos veces**: el valor normal y su versión `-rgb`. Si solo se cambia el valor normal, enlaces y clases como `.text-primary` o `.bg-primary` siguen en azul.

| Variable | Valor |
|---|---|
| `--bs-primary` / `--bs-primary-rgb` | Ciruela |
| `--bs-secondary` / `--bs-secondary-rgb` | Malva |
| `--bs-body-bg` / `--bs-body-bg-rgb` | Crema |
| `--bs-body-color` / `--bs-body-color-rgb` | Vino |
| `--bs-link-color` / `--bs-link-color-rgb` | Ciruela |
| `--bs-link-hover-color` / `--bs-link-hover-color-rgb` | Vino |
| `--bs-border-color` | Malva |
| `--bs-focus-ring-color` | Ciruela al 25 % |

**Componentes que no toman las variables globales**

En Bootstrap 5.3 estos componentes traen sus colores fijos, así que se ajustan por separado:

| Componente | Normal | Al pasar el mouse o activo |
|---|---|---|
| `.btn-primary` | Fondo ciruela, texto blanco | Fondo vino, texto blanco |
| `.btn-outline-secondary` (Cancelar, Editar) | Borde malva, texto vino | Fondo rosa, texto vino |
| `.pagination` | Número ciruela, borde malva | Página activa: fondo ciruela, texto blanco |
| Campos (`.form-control`, `.form-select`, `.form-check-input`) | — | Foco: borde ciruela y sombra ciruela al 25 %; casilla marcada en ciruela |

- El texto de `.btn-outline-secondary` va en vino, no en malva, porque el malva no se usa para texto pequeño (3.2).
- Los colores al pasar el mouse siguen el patrón del menú: el ciruela se oscurece a vino y lo claro pasa a rosa.

## 4. Navegación y rutas

- Menú lateral con Inicio, Sedes, Empleados y Productos.
- Navegación directa desde otras pantallas:
  - Inicio → Productos con el producto más vendido abierto.
  - Inicio → Sedes con las 3 sedes con menos ventas primero y resaltadas.
  - Inicio → Empleados con el pop-up del empleado que más vende abierto.
  - Sedes (lista de empleados del pop-up) → Empleados con el pop-up de ese empleado abierto.

**Rutas:**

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
| Empleados | Listar, buscar y filtrar empleados; ver detalle (datos, rol, ventas, comisión, acumulado); registrar, editar y eliminar empleados; registrar, ver y editar ventas; gestionar comisión y acumulado. |
| Productos | Listar productos paginados y filtrar por categoría; ver sedes con stock y el detalle por sede; crear, editar y eliminar productos; agregar a una sede, editar stock y quitar de una sede; gestionar categorías y proveedores. |

## 6. Endpoints que usa cada pantalla

Numeración del contrato v2 (las rutas siguen iguales en el v3, salvo lo indicado).

| Pantalla | Lectura | Escritura |
|---|---|---|
| Inicio | 01 sedes, 06 empleados, 21 productos, 26 stock, 31 ventas | — |
| Sedes | 01 sedes, 06 empleados, 26 stock, 31 ventas | 03 POST, 04 PUT, 05 DELETE sedes |
| Empleados | 01 sedes, 06 empleados, 21 productos, 26 stock, 31 ventas, 36 ventas por empleado, 41 comisiones | 08 POST, 09 PUT, 10 DELETE empleados; 04 PUT sedes (cambio de sede de un administrador); 33 POST (varias líneas) y 34 PUT ventas, 38–40 ventas por empleado, 43–44 POST y PUT comisiones (sin DELETE en el v3) |
| Productos | 01 sedes, 06 empleados, 11 proveedores, 16 categorías, 21 productos, 26–27 stock, 31 ventas; v3 7.1: `productos/sin-ventas` y `productos/sobre-promedio-categoria` | 23–25 productos, 28–30 stock, 13–15 proveedores, 18–20 categorías |

## 7. Reportes y cálculos en el front

El backend no pagina; el front pide las colecciones completas y calcula. Del v3 solo se usan las dos consultas de productos (sección 2.4); el resto de reportes no se usa (ver sección 9).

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
| Paginación | En el front, de a 20, en Sedes, Empleados y Productos. |
| Ventas inválidas | Líneas de `venta` cuyo producto no tiene fila de `stock` en la sede del empleado. Se señalan, pero cuentan en los indicadores. |
| Empates | Por orden de id: gana el de menor id. |

## 8. Manejo de errores y mensajes al usuario

Formato de error del backend: `{status, error, constraint}`.

**Texto:** se muestra el mensaje `error` que envía el backend (salvo en el 500, que lleva un mensaje genérico).

**Cómo se muestran:** como alertas propias de la aplicación en la **parte superior** de la pantalla, no con los diálogos del navegador (`alert`). Cada error aparece en una **tarjeta pequeña con fondo rojo claro** que contiene el mensaje.

| Código | Causa | Tratamiento en el front |
|---|---|---|
| 400 | Validación, CHECK, NOT NULL o FK inexistente al escribir | Validar el formulario antes de enviar; si llega, mostrar qué campo corregir. |
| 404 | Registro inexistente | Avisar que el registro ya no existe y recargar la lista. |
| 409 | Duplicado (PK o UNIQUE) o eliminación bloqueada (RESTRICT) | Duplicado: indicar el valor repetido. RESTRICT: explicar qué registros lo impiden. Nunca borrar el historial automáticamente para forzar la eliminación. |
| 500 | Error de acceso a datos | Mensaje genérico, sin detalles internos. |
| 204 | Eliminación exitosa | No intentar leer un cuerpo JSON. |

Casos específicos ya definidos:
- Operaciones de varias peticiones sin transacción (crear producto con stock, cambiar la sede de un administrador): informar qué se guardó y qué falló. Registrar una venta ya es una sola petición transaccional.
- Eliminaciones: pedir confirmación antes de borrar.

## 9. Pendientes y preguntas para el backend

### Resueltas (2026-11-29)
- Propuestas aprobadas: ventas, comisiones y acumulados en Empleados (2.5); quitar un producto de una sede (2.4); rutas (4); búsqueda por nombre o cédula (2.3).
- Empates: por orden de id. Sin ventas: todas las tarjetas de Inicio muestran 0.
- Ventas que no cumplen la regla de la sede: se borran y se registran de nuevo correctamente. *(Ya no aplica con el contrato v3: ver "Para revisar en el equipo".)*
- Empleados y Productos se paginan.
- Proveedor y categoría del producto son independientes.
- Errores: alertas propias en la parte superior, en tarjetas con fondo rojo claro, con el texto que envía el backend.
- Reporte de empleados: por ahora no se hace.
- Sedes ordenadas por nombre. Tarjetas de productos con todos sus datos salvo ids (nombres de categoría, proveedor y sede). Páginas de 20 en Empleados y Productos.
- El front detecta y señala las ventas que no cumplen la regla de la sede.
- Se descuenta stock al registrar una venta.
- Punto de recompra: se quita el valor general y el aviso de recompra; el campo `pto_recompra` se mantiene en los formularios de stock porque el contrato lo exige.
- Con stock en 0 no se puede registrar la venta. Las ventas inválidas cuentan en los indicadores. *(La devolución de stock al borrar una línea ya no aplica: el v3 no permite borrar ventas.)*

### Para revisar en el equipo (contrato v3, 2026-11-29)
1. **Ventas inválidas:** ya no se pueden borrar. ¿Cómo se corrigen? Propuesta: permitir editar el empleado de la línea (`PUT /api/ventas/{id_venta}/{id_producto}` lo acepta) solo hacia empleados de una sede con stock del producto. Mientras tanto, solo se señalan.
2. **Endpoints nuevos del v3:** `/api/productos/sin-ventas` y `/api/productos/sobre-promedio-categoria` ya se usan como filtros en Productos (2.4). Quedan sin usar `/api/reportes/ventas-por-sede` (omite las sedes sin ventas y cuenta ventas, no líneas, así que no reemplaza el cálculo de Inicio), `/api/stock/bajo-recompra` (se había quitado el aviso de recompra) y `/api/stock/traslado` (sería una función nueva).
3. **Ventas de una sede (sección 7):** el código las cuenta por líneas de `venta`, igual que las de un empleado; la tabla de la sección 7 dice "conteo de ventas". Falta confirmar cuál queda.

### Para el backend
1. **CORS:** resuelto en el v3 con `CORS_ALLOWED_ORIGINS`. Falta agregar `http://localhost:4200` (origen de `ng serve`) a su valor por defecto; mientras tanto, cada uno lo pone en su `.env` del backend.
2. ¿`descuento` es un porcentaje? (el v3 lo limita a 0–99,99).
3. Regla de la sede: resuelta en el v3 al registrar ventas (descuento de stock con 409).
4. Reportes: el v3 agregó endpoints de reportes (ver "Para revisar en el equipo").
