# Contrato de la API — Trendy Lokura v3.0

> Copia de `docs/API_Contrato_v3.md` del repositorio TrendyLokuraBackend (2026-11-29). Si el backend lo cambia, se vuelve a copiar.

Documento de integración para el equipo de frontend. Describe **lo implementado**,
y señala de forma explícita las diferencias respecto a `Documentacion_Endpoints_Trendy_Lokura_v2.pdf`.

- Base local: `http://localhost:8080`
- Swagger UI: `http://localhost:8080/swagger-ui.html`
- Contrato OpenAPI: `http://localhost:8080/v3/api-docs`
- Transporte: `Content-Type: application/json` en POST y PUT.
- JSON en `snake_case`; cédulas como texto; IDs numéricos como enteros; dinero y
  descuentos como número decimal (`BigDecimal`).

## 1. Cambios respecto a la versión 2.0 del PDF

| Tema | v2.0 (PDF) | v3.0 (implementado) |
|---|---|---|
| Identificadores | Los enviaba el cliente en el POST | `sedes`, `proveedores`, `categoria`, `productos` y `comisiones` los genera PostgreSQL. Enviarlos devuelve **400** |
| Venta | Una línea por POST, `id_venta` del cliente | Un POST registra **varias líneas** en una transacción; el servidor asigna un único `id_venta` |
| Venta: respuesta | Una fila | Envelope `{id_venta, id_empleado, id_cliente, lineas[]}` (también para el body de una línea) |
| Consulta de venta | `GET /api/ventas/{id_venta}/{id_producto}` | Se mantiene y se añade `GET /api/ventas/{id_venta}` (venta completa) |
| DELETE venta / comisión | Documentado | **No existe** → `405 Method Not Allowed` (historial contable) |
| FK inexistente al escribir | 400 | 400 (se mantiene) |
| DELETE bloqueado por RESTRICT | 409 | 409 (se mantiene) |
| JSON con campos extra | 400 | 400, con el nombre del campo |
| `GET /api/stock/bajo-recompra` | No documentado | Implementado: `cantidad <= pto_recompra` |
| OpenAPI | `openapi.json` estático | Generado por springdoc en `/v3/api-docs` |
| PostgreSQL | 16 | 17 |

## 2. Códigos HTTP

| Código | Cuándo |
|---|---|
| 200 | Consulta o actualización correcta |
| 201 | Creación correcta (devuelve el objeto persistido, con su ID) |
| 204 | Eliminación correcta (sin cuerpo) |
| 400 | JSON inválido, campo desconocido, PK enviada donde no corresponde, validación, CHECK/NOT NULL, FK inexistente al escribir, filtro desconocido o mal tipado |
| 404 | Registro o ruta inexistente |
| 405 | Método no permitido (incluye DELETE de ventas y comisiones) |
| 409 | Duplicado (PK/UNIQUE) o DELETE bloqueado por RESTRICT |
| 415 | `Content-Type` no admitido |
| 500 | Error de acceso a datos no clasificado |

Cuerpo de error único:

```json
{ "status": 409, "error": "No se puede borrar: otros registros dependen de este", "constraint": "fk_venta_producto" }
```

`constraint` es el nombre real de PostgreSQL o `null` cuando el error lo detecta la
API (por ejemplo Bean Validation).

> Nota: cuando una regla se valida primero en el DTO (precio positivo, longitud,
> etc.) el error es 400 con `constraint: null`. Si la regla la detecta PostgreSQL el
> mismo 400 incluye el nombre del constraint.

## 3. Orden recomendado de creación

1. `POST /api/sedes` (sin `id_admin`).
2. `POST /api/empleados` en esa sede.
3. `PUT /api/sedes/{id_sede}` con `id_admin` (dependencia circular).
4. `POST /api/proveedores`.
5. `POST /api/categorias` (un proveedor solo puede tener una categoría: `uq_categoria_proveedor`).
6. `POST /api/productos`.
7. `POST /api/stock`.
8. `POST /api/ventas` (una o varias líneas).
9. `POST /api/ventas-por-empleado`.
10. `POST /api/comisiones`.

## 4. Recursos y campos

### 4.1 Sedes — `/api/sedes`

| Campo | Tipo | POST | PUT | Reglas |
|---|---|---|---|---|
| `id_sede` | entero | — | — | Generado. Enviarlo → 400 |
| `nombre` | texto(80) | obligatorio | obligatorio | `uq_sedes_nombre` |
| `id_admin` | texto(15) | opcional | opcional | FK a `empleados.cedula`; `uq_sedes_admin`; `null` permitido |

Filtros: `id_sede`, `nombre`, `id_admin`.

```json
POST /api/sedes
{ "nombre": "Trendy Lokura Chapinero" }

201 Created
{ "id_sede": 7, "nombre": "Trendy Lokura Chapinero", "id_admin": null }
```

### 4.2 Empleados — `/api/empleados`

| Campo | Tipo | POST | PUT | Reglas |
|---|---|---|---|---|
| `cedula` | texto(15) | obligatorio | **no se envía** | PK; 6–15 dígitos |
| `nombre` | texto(100) | obligatorio | obligatorio | no vacío |
| `correo` | texto(120) | obligatorio | obligatorio | `uq_empleados_correo`, formato `a@b.c` |
| `sueldo` | decimal(12,2) | obligatorio | obligatorio | > 0 |
| `id_sede` | entero | obligatorio | obligatorio | FK a `sedes` |

Filtros: `cedula`, `nombre`, `correo`, `sueldo`, `id_sede`.

```json
POST /api/empleados
{ "cedula": "1090909090", "nombre": "Sara Medina", "correo": "sara@trendylokura.com",
  "sueldo": 2500000, "id_sede": 7 }

PUT /api/empleados/1090909090
{ "nombre": "Sara Medina", "correo": "sara@trendylokura.com",
  "sueldo": 2600000, "id_sede": 7 }
```

Al borrar un empleado que administra una sede, `sedes.id_admin` pasa a `null`.

### 4.3 Proveedores — `/api/proveedores`

| Campo | Tipo | POST | PUT |
|---|---|---|---|
| `id_proveedor` | entero | — | — (generado) |
| `nombre` | texto(100) | obligatorio | obligatorio |
| `id_sede` | entero | obligatorio | obligatorio |

Filtros: `id_proveedor`, `nombre`, `id_sede`.

### 4.4 Categorías — `/api/categorias`

| Campo | Tipo | POST | PUT |
|---|---|---|---|
| `id_categoria` | entero | — | — (generado) |
| `nombre` | texto(60) | obligatorio | obligatorio |
| `id_proveedor` | entero | obligatorio | obligatorio |

Filtros: `id_categoria`, `nombre`, `id_proveedor`.

Restricciones: `uq_categoria_nombre` y `uq_categoria_proveedor`
(**un proveedor solo puede tener una categoría**, tal como está el modelo).

### 4.5 Productos — `/api/productos`

| Campo | Tipo | POST | PUT |
|---|---|---|---|
| `id_producto` | entero | — | — (generado) |
| `nombre` | texto(100) | obligatorio | obligatorio |
| `id_categoria` | entero | obligatorio | obligatorio |
| `id_proveedor` | entero | obligatorio | obligatorio |
| `id_sede` | entero | obligatorio | obligatorio |
| `precio` | decimal(12,2) | obligatorio | obligatorio (> 0) |

Filtros: `id_producto`, `nombre`, `id_categoria`, `id_proveedor`, `id_sede`, `precio`.
Restricción: `uq_productos_nombre_categoria` (nombre único dentro de la categoría).
Al borrar un producto, su stock se elimina en cascada.

### 4.6 Stock — `/api/stock`

| Campo | Tipo | POST | PUT |
|---|---|---|---|
| `id_producto` | entero | obligatorio | — (va en la ruta) |
| `id_sede` | entero | obligatorio | — (va en la ruta) |
| `cantidad` | entero | **opcional** (DEFAULT 0) | obligatorio |
| `pto_recompra` | entero | obligatorio | obligatorio |

Filtros: `id_producto`, `id_sede`, `cantidad`, `pto_recompra`.
PK compuesta en el orden `id_producto/id_sede`.

```json
POST /api/stock
{ "id_producto": 1, "id_sede": 7, "pto_recompra": 5 }        // cantidad 0 por DEFAULT
{ "id_producto": 1, "id_sede": 7, "cantidad": null, ... }     // 400: null explícito

GET /api/stock/bajo-recompra
200 [ { "id_producto": 2, "id_sede": 7, "cantidad": 0, "pto_recompra": 5 } ]
```

`bajo-recompra` devuelve las filas con `cantidad <= pto_recompra` (incluye agotados).

### 4.7 Ventas — `/api/ventas`

**Multilínea (recomendada)**

```json
POST /api/ventas
{
  "id_empleado": "1090909090",
  "id_cliente": "52123456",
  "lineas": [
    { "id_producto": 1, "descuento": 0 },
    { "id_producto": 3, "descuento": 10 },
    { "id_producto": 5 }
  ]
}

201 Created
{
  "id_venta": 1007,
  "id_empleado": "1090909090",
  "id_cliente": "52123456",
  "lineas": [
    { "id_venta": 1007, "id_producto": 1, "id_empleado": "1090909090", "id_cliente": "52123456", "descuento": 0 },
    { "id_venta": 1007, "id_producto": 3, "id_empleado": "1090909090", "id_cliente": "52123456", "descuento": 10 },
    { "id_venta": 1007, "id_producto": 5, "id_empleado": "1090909090", "id_cliente": "52123456", "descuento": 0 }
  ]
}
```

**Una línea (compatible con v2.0)**

```json
POST /api/ventas
{ "id_empleado": "1090909090", "id_cliente": "52123456", "id_producto": 1, "descuento": 5 }
```

La respuesta es el mismo envelope con `lineas` de un elemento.

Reglas:
- `id_venta` nunca se envía (enviarlo → 400).
- `descuento` por línea: omitido → 0; `null` explícito → 400; rango 0–99.99.
- No se puede mezclar `lineas` con `id_producto` → 400.
- Si una línea falla, **no se persiste ninguna**.
- Producto repetido dentro de la misma venta → 409 `pk_venta`.
- **La venta descuenta una unidad por línea** del stock de la **sede del empleado**.
  Si no hay existencias suficientes → **409** con
  `No hay stock suficiente del producto X en la sede Y` y no se guarda nada.
- No calcula comisiones (no está en el modelo).

| Endpoint | Descripción |
|---|---|
| `GET /api/ventas` | Lista de líneas (filtros `id_venta`, `id_producto`, `id_empleado`, `id_cliente`, `descuento`) |
| `GET /api/ventas/{id_venta}` | Venta completa con todas sus líneas |
| `GET /api/ventas/{id_venta}/{id_producto}` | Una línea |
| `PUT /api/ventas/{id_venta}/{id_producto}` | `{id_empleado, id_cliente, descuento}` (los tres obligatorios) |
| `DELETE ...` | **405** |

### 4.8 Ventas por empleado — `/api/ventas-por-empleado`

| Campo | Tipo | POST | PUT |
|---|---|---|---|
| `id_empleado` | texto(15) | obligatorio (PK) | — (va en la ruta) |
| `id_producto` | entero | obligatorio | obligatorio |
| `cantidad` | entero | obligatorio (> 0) | obligatorio (> 0) |
| `descuento` | decimal(5,2) | opcional (DEFAULT 0) | obligatorio |

La PK es solo `id_empleado`: **un registro por empleado** (limitación del modelo).
Ningún trigger lo actualiza; el cliente decide cuándo reemplazarlo.

### 4.9 Comisiones — `/api/comisiones`

| Campo | Tipo | POST | PUT |
|---|---|---|---|
| `id_comision` | entero | — | — (generado) |
| `id_empleado` | texto(15) | obligatorio | obligatorio |
| `id_venta` | entero | obligatorio | obligatorio |
| `id_producto` | entero | obligatorio | obligatorio |

`(id_venta, id_producto)` debe existir en `venta` (`fk_comisiones_venta`).
`uq_comisiones_empleado`: una comisión por empleado. No hay DELETE (405).

## 5. Colecciones y filtros

- Solo igualdad (`?campo=valor`), combinables con `AND`.
- Orden estable por PK.
- Sin paginación y sin búsqueda parcial.
- Un filtro desconocido o con tipo incorrecto devuelve 400:
  `{"status":400,"error":"Filtro desconocido: color","constraint":null}`.
- Colección sin coincidencias: `200` con `[]`.

## 6. CORS

Orígenes permitidos por variable de entorno `CORS_ALLOWED_ORIGINS`
(por defecto `http://localhost:5173,http://localhost:3000`). Nunca `*`.

---

## 7. Reportes y operaciones de negocio adicionales

Agregados para cumplir los requerimientos R3, R4 y R5 del proyecto final.

### 7.1 Productos

| Endpoint | Descripción |
|---|---|
| `GET /api/productos/sin-ventas` | Productos que nunca aparecieron en una venta (subconsulta `NOT IN`). Devuelve `[Producto]` |
| `GET /api/productos/sobre-promedio-categoria` | Productos con precio superior al promedio de su categoría (subconsulta correlacionada). Devuelve `[Producto]` |

### 7.2 Stock

`GET /api/stock/bajo-recompra` ahora lee de la vista `vista_stock_bajo_recompra` y
devuelve campos adicionales:

```json
[
  {
    "id_producto": 2,
    "nombre_producto": "Labial líquido Nude",
    "id_sede": 2,
    "nombre_sede": "Trendy Lokura Unicentro - Bogotá",
    "cantidad": 8,
    "pto_recompra": 10,
    "cantidad_sugerida": 2
  }
]
```

`POST /api/stock/traslado` — mueve existencias entre sedes de forma atómica:

```json
{ "id_producto": 1, "id_sede_origen": 1, "id_sede_destino": 2, "cantidad": 5 }
```

```json
201 Created
{
  "origen":  { "id_producto": 1, "id_sede": 1, "cantidad": 35, "pto_recompra": 10 },
  "destino": { "id_producto": 1, "id_sede": 2, "cantidad": 30, "pto_recompra": 10 }
}
```

Errores: 400 si origen y destino coinciden; **409** si el origen no tiene existencias
suficientes (no se modifica ninguna fila).

### 7.3 Reportes

`GET /api/reportes/ventas-por-sede` — lee de la vista `vista_ventas_por_sede`:

```json
[
  {
    "id_sede": 1,
    "nombre_sede": "Trendy Lokura Chapinero - Bogotá",
    "ventas": 2,
    "lineas_vendidas": 3,
    "empleados": 2,
    "descuento_promedio": 5.00
  }
]
```
