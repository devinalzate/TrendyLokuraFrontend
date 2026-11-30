# Plan de implementación por ramas

> **Estado (2026-11-29):** propuesta para revisar en el equipo. **Adaptado al contrato v3** (`backend/contrato-endpoints-v3.md`): ver la sección 6.
> Complementa `practicas.md` (convenciones generales) y `spec.md` (qué hace cada pantalla).

## 1. Objetivo

Integrar el frontend a `main` en **6 ramas**, una detrás de otra o en paralelo, de forma que **ningún merge genere conflicto**. Para lograrlo:

1. **Cada archivo tiene una sola rama dueña** (sección 3). Ninguna otra rama lo crea ni lo modifica.
2. La primera rama (`feature/nucleo`) deja listo todo lo compartido: la API, los cálculos, los componentes comunes, los estilos, las rutas y un **componente provisional por pantalla**. Así, cada rama de pantalla solo reemplaza archivos dentro de su carpeta.
3. Los documentos (`README.md`, `context.md`, `docs/`) solo los toca la última rama.

Hay una implementación de referencia en el commit **`cf673bb`** (revertido en `main`). Cada sección de la 4 indica cómo traer sus archivos de ese commit, para no reescribirlos a mano.

> **Ojo: `cf673bb` está hecho sobre el contrato v2.** `feature/nucleo`, `feature/inicio` y `feature/sedes` ya están adaptadas al v3. Quien traiga archivos de `cf673bb` para Empleados o Productos debe aplicar los ajustes de la **sección 6** antes de abrir su PR.

**Estado de las ramas (2026-11-29):**

| Rama | PR | Estado |
|------|----|--------|
| `feature/nucleo` | #2 | Integrada en `main`. |
| `feature/inicio` | #3 | Integrada en `main` (por medio de `feature/nucleo`). |
| `feature/sedes` | #4 | Integrada en `main` (por medio de `feature/nucleo`). |
| `fix/nucleo-productos` | #5 | Integrada en `main`. Agrega `ProductosApi.sinVentas()` y `sobrePromedioCategoria()`. |
| `feature/empleados` | #6 | Integrada en `main`. |
| `feature/productos` | #7 | Integrada en `main`. |
| `docs/cierre` | — | Integrada en `main`. |

**Plan completado el 2026-11-29.** Todo quedó probado contra el backend real.

## 2. Orden y flujo

```
main ──●── feature/nucleo ──► PR 1 ──●───────────────────────────────●── docs/cierre ──► PR 6
                                      ├── feature/inicio    ──► PR 2 ─┤
                                      ├── feature/sedes     ──► PR 3 ─┤
                                      ├── feature/empleados ──► PR 4 ─┤
                                      └── feature/productos ──► PR 5 ─┘
```

| # | Rama | Responsable | Sale de | Depende de | Se puede hacer en paralelo con |
|---|------|-------------|---------|------------|--------------------------------|
| 1 | `feature/nucleo` | Por asignar | `main` | nada | nada (va primero) |
| 2 | `feature/inicio` | Por asignar | `main` con PR 1 | PR 1 | 3, 4, 5 |
| 3 | `feature/sedes` | Por asignar | `main` con PR 1 | PR 1 | 2, 4, 5 |
| 4 | `feature/empleados` | Compañera encargada del estilo | `main` con PR 1 | PR 1 | 2, 3, 5 |
| 5 | `feature/productos` | Compañera encargada del estilo | `main` con PR 1 | PR 1 | 2, 3, 4 |
| 6 | `docs/cierre` | Por asignar | `main` con PR 2 a 5 | PR 2 a 5 | nada (va al final) |

Pasos de cada rama:

```bash
git switch main && git pull
git switch -c feature/<nombre>
# ...trabajo, solo en los archivos de la rama (sección 3)...
ng build && ng test --watch=false
git push -u origin feature/<nombre>
# PR hacia main, revisado por el otro integrante del front
```

Las ramas 2 a 5 no tienen archivos en común, así que se pueden integrar en cualquier orden. Si `main` avanzó mientras se trabajaba, `git merge main` dentro de la rama no da conflicto por la misma razón.

## 3. Propiedad de archivos

Las rutas son relativas a la raíz del repositorio. Si un archivo no está en la tabla, es de la rama que lo crea, y debe quedar dentro de su carpeta.

| Rama | Archivos (los únicos que toca) |
|------|-------------------------------|
| `feature/nucleo` | `angular.json`, `src/index.html`, `src/styles.css`, `src/app/app.ts`, `app.html`, `app.css`, `app.config.ts`, `app.routes.ts`, `app.spec.ts`, todo `src/app/core/**`, todo `src/app/shared/**`, y **un archivo provisional por pantalla**: `features/inicio/inicio.ts`, `features/sedes/sedes.ts`, `features/empleados/empleados.ts`, `features/productos/productos.ts` |
| `feature/inicio` | `src/app/features/inicio/**` |
| `feature/sedes` | `src/app/features/sedes/**` |
| `feature/empleados` | `src/app/features/empleados/**` |
| `feature/productos` | `src/app/features/productos/**` |
| `docs/cierre` | `README.md`, `context.md`, `docs/**` |

**Reglas para no romper la propiedad:**

- Una pantalla **no importa archivos de otra pantalla**. Para ir a otra sección se usa la ruta (`routerLink` con *query params*), no el componente.
- Si una pantalla necesita algo nuevo en `core/` o `shared/` (otra función de cálculo u otro validador), no se agrega en la rama de la pantalla. Se pide en una rama corta `fix/nucleo-<tema>`, que se integra primero. Luego la rama de la pantalla hace `git merge main`.
- Las pruebas de una pantalla van dentro de su carpeta (`features/sedes/sedes.spec.ts`).
- `package.json` y `package-lock.json` no se tocan en ninguna rama. Todas las dependencias ya están instaladas.

## 4. Contenido de cada rama

### Rama 1: `feature/nucleo`

**Ya está hecha** (PR #2), con un commit extra que la adapta al v3. Se armó así:

```bash
git checkout cf673bb -- angular.json src/index.html src/styles.css \
  src/app/app.ts src/app/app.html src/app/app.css src/app/app.config.ts \
  src/app/app.routes.ts src/app/app.spec.ts src/app/core src/app/shared
```

Después se crearon a mano los 4 componentes provisionales (no se traen del commit). Todos siguen esta forma, cambiando el nombre:

```ts
// src/app/features/sedes/sedes.ts (provisional; lo reemplaza feature/sedes)
import { Component } from '@angular/core';

@Component({
  selector: 'app-sedes',
  template: `<h1 class="titulo-seccion">Sedes</h1><p>En construcción.</p>`,
})
export class Sedes {}
```

| Archivo | Clase | Selector |
|---------|-------|----------|
| `features/inicio/inicio.ts` | `Inicio` | `app-inicio` |
| `features/sedes/sedes.ts` | `Sedes` | `app-sedes` |
| `features/empleados/empleados.ts` | `Empleados` | `app-empleados` |
| `features/productos/productos.ts` | `Productos` | `app-productos` |

**Qué deja listo.** Esta lista es la **interfaz que usan las pantallas**. No se cambia sin una rama `fix/nucleo-*`.

- **Configuración:**
  - `app.config.ts`: `provideRouter(routes, withComponentInputBinding())`, para que los *query params* lleguen como `input()`.
  - El mismo archivo registra `provideHttpClient(withInterceptors([erroresInterceptor]))` y pone `LOCALE_ID` en `es-CO`.
- **Rutas (`app.routes.ts`):**
  - `inicio`, `sedes`, `empleados` y `productos` se cargan con `loadComponent`. La ruta `''` y la `**` redirigen a `inicio`.
  - Cada ruta importa la clase de la tabla anterior. Por eso los nombres de clase **no se cambian**.
- **Layout (`app.*`):**
  - Barra superior con botón de menú, menú lateral `NgbOffcanvas` (`.menu-lateral`), `<app-alertas/>` arriba y `<router-outlet/>`.
  - Al iniciar llama a `datos.recargar()`.
- **`core/api/modelos.ts`:** interfaces `Sede`, `Empleado`, `Proveedor`, `Categoria`, `Producto`, `Stock`, `Venta`, `VentaPorEmpleado`, `Comision` y `ErrorApi`, con los campos del contrato en snake_case. Para registrar ventas (v3): `LineaNueva {id_producto, descuento?}`, `VentaNueva {id_empleado, id_cliente, lineas}` y `VentaRegistrada {id_venta, id_empleado, id_cliente, lineas: Venta[]}`.
- **`core/api/recursos.ts`:**
  - Un servicio por recurso: `SedesApi`, `EmpleadosApi`, `ProveedoresApi`, `CategoriasApi`, `ProductosApi`, `StockApi`, `VentasApi`, `VentasPorEmpleadoApi` (ruta `ventas-por-empleado`) y `ComisionesApi`.
  - Métodos, todos con `Promise`:
    - `listar(filtros?)`
    - `consultar(...clave)`
    - `crear(nuevo)`: **sin los ids que genera el backend** (sedes, proveedores, categorías, productos, comisiones). Devuelve el registro creado, con su id. Empleados (cédula), stock y acumulados sí llevan su clave.
    - `actualizar(clave[], cuerpo)`: el cuerpo va **sin la PK**.
    - `eliminar(...clave)`: **no existe** en `VentasApi` ni en `ComisionesApi` (el v3 responde 405); TypeScript no deja llamarlo.
  - `VentasApi.crear(VentaNueva)` devuelve `VentaRegistrada`. Úsalo por medio de `Operaciones.registrarVenta`.
- **`core/api/datos.ts`, servicio `Datos`:**
  - Una señal por colección: `sedes()`, `empleados()`, `proveedores()`, `categorias()`, `productos()`, `stock()`, `ventas()`, `ventasPorEmpleado()` y `comisiones()`.
  - Índices: `sedePorId()`, `empleadoPorCedula()`, `proveedorPorId()`, `categoriaPorId()`, `productoPorId()` y `stockPorClave()`, que usa la clave `claveStock(idProducto, idSede)`.
  - `cargado()` y `cargando()`.
  - `recargar(...colecciones)`: sin argumentos recarga todas las colecciones.
- **`core/api/operaciones.ts`, servicio `Operaciones`.** Operaciones de negocio; devuelven `Resultado {ok, hecho, detalle}`:
  - `registrarVenta(ventaNueva)`:
    - Antes de enviar, revisa con `lineasSinStock` que la sede del empleado tenga cada producto con al menos 1 unidad.
    - Hace **un solo** `POST /api/ventas` con todas las líneas. El backend asigna `id_venta`, descuenta el stock y guarda todo o nada.
    - Recarga `ventas` y `stock`. Si salió bien, el resultado trae `registrada` (la venta con su `id_venta`).
  - `actualizarEmpleado(cedula, cambios)`: si el empleado es administrador y cambia de sede, primero deja su sede anterior con `id_admin: null`.
- **`core/errores/`:**
  - Servicio `Alertas`, con `error(m)`, `exito(m)` (dura 4 s) y `aviso(m)` (dura 8 s).
  - `erroresInterceptor`: muestra el texto `error` del backend. Si es un 500 o no hay conexión, muestra un mensaje genérico.
- **`core/calculos/ventas.ts`.** Son funciones puras, con sus pruebas en `ventas.spec.ts`:
  - Identificadores y regla de la sede: `compararId`, `claveStock`, `sedeDeVenta`, `esVentaValida` y `ventasInvalidas`.
  - Conteos: `totalVentas`, `contar`, `ventasPorEmpleado`, `ventasPorProducto` y `ventasPorSede`.
  - Rankings, con empate a favor del menor id: `masVendido` y `sedesConMenosVentas`.
  - Ventas de un producto en una sede: `ventasProductoEnSede` y `empleadoTopProductoEnSede`.
  - Venta nueva: `lineasSinStock(idEmpleado, idsProducto, empleados, stock)`.
  - Utilidades: `paginar` (de a 20), `agruparPorVenta` y `normalizar`. (`siguienteId` se quitó: en el v3 los ids los genera el backend.)
- **`shared/`:**

  | Componente o servicio | Uso |
  |----------------------|-----|
  | `<app-alertas/>` | Ya está en el layout; las pantallas no lo usan. |
  | `<app-paginador [total]="n" [(pagina)]="pagina" />` | Se oculta si todo cabe en una página. |
  | `<app-error-campo [control]="form.controls.x" />` | Muestra el mensaje del primer error de un campo ya tocado. |
  | `<app-inicial [nombre]="e.nombre" />` | "Foto" del empleado. |
  | `Confirmacion.preguntar(titulo, mensaje, boton?)` | Devuelve `Promise<boolean>`. |
  | `validadores.ts` | `obligatorio`, `entero`, `numerico(p, s)`, `mayorQue(n)`, `minimo(n)`, `entre(a, b)`, `maximoCaracteres(n)`, `cedula`, `correo`, `unico(fn, msg)` e `idLibre(fn, msg)` (este último solo para la cédula del empleado). |

- **`styles.css`:** paleta `--tl-*` con sus `-rgb`, ajustes de Bootstrap y las clases compartidas:
  - Estructura: `.titulo-seccion`, `.encabezado-seccion`, `.barra-filtros`.
  - Tarjetas: `.tarjeta-registro` y sus estados `.ampliada` y `.resaltada`.
  - Insignias: `.insignia-rosa`, `.insignia-arena`, `.insignia-vino`.
  - Texto: `.texto-ayuda`, `.etiqueta-dato`.
- **`angular.json`:** sube el presupuesto inicial a 750 kB (aviso) y 1.5 MB (error), porque el CSS de Bootstrap ya ocupa unos 235 kB.

**Terminado cuando:**

- `ng build` y `ng test` pasan.
- Al abrir la app se ven el menú y las 4 secciones con "En construcción".
- Sin backend, aparece **una** alerta de "No se pudo conectar…".

### Rama 2: `feature/inicio`

**Ya está hecha** (PR #3). No cambia con el v3.

**Archivos:** `inicio.ts`, `inicio.html` e `inicio.css` (reemplazan al provisional).

**Qué hace** (spec 2.1 y 7):

- Cuadrícula de 2×2 con estas tarjetas:
  - Las 3 sedes con menos ventas.
  - El total vendido.
  - El empleado que más vende.
  - El producto más vendido.
- Todo se calcula con `computed` sobre `Datos` y las funciones de `core/calculos`. Si no hay ventas, se muestra 0.
- Cada "Ver detalles" navega con *query params*, sin importar componentes de otras pantallas:
  - `/sedes?resaltar=3,4,1`
  - `/empleados?cedula=…`
  - `/productos?id=…`

**Terminado cuando:** los valores coinciden con los de la spec, sección 7, los empates se resuelven por el menor id y los enlaces abren la sección correcta.

### Rama 3: `feature/sedes`

**Ya está hecha** (PR #4), adaptada al v3: el formulario de registro ya no pide el id.

**Archivos:** `sedes.ts`, `.html` y `.css`, `sede-detalle.ts` y `.html`, y `sede-form.ts` y `.html`.

**Qué hace** (spec 2.2):

- **Lista:**
  - Tarjetas ordenadas por nombre, de 20 en 20.
  - `input resaltar` (viene de `?resaltar=`): esas sedes van primero, con la clase `.resaltada` y la insignia "Menos ventas".
  - Un clic amplía la tarjeta (`.ampliada`) y muestra "Ver detalles".
- **Detalle (modal):** muestra el administrador, las ventas de la sede y sus empleados.
  - Cada empleado enlaza a `/empleados?cedula=`.
  - Tiene botones para editar y eliminar. Si la sede tiene registros relacionados, el backend responde 409 y se muestra la alerta.
- **Formulario:**
  - Al crear, solo se pide el nombre: el id lo genera el backend y la sede queda sin administrador.
  - Al editar, el administrador se elige entre los empleados de esa sede que no administran otra sede.

**Terminado cuando:**

- Crear, editar y eliminar funcionan.
- Al eliminar una sede con empleados se ve la alerta del backend.
- `?resaltar=` resalta las sedes que llegan.

### Rama 4: `feature/empleados`

**Traer la referencia y adaptarla al v3** (sección 6.1):

```bash
git switch feature/nucleo && git pull   # o main, cuando entre la PR #2
git switch -c feature/empleados
git checkout cf673bb -- src/app/features/empleados
```

**Archivos:**

- `empleados.ts`, `.html` y `.css`.
- `empleado-detalle.ts` y `.html`.
- `empleado-form.ts` y `.html`.
- `venta-form.ts` y `.html`.
- `venta-editar.ts` y `.html`.
- `acumulado-form.ts` y `comision-form.ts`.

**Qué hace** (spec 2.3 y 2.5):

- **Lista:**
  - Búsqueda por nombre o cédula (`normalizar`), filtros por sede y por rango de ventas, y 20 por página.
  - `input cedula`: si llega `?cedula=`, se abre ese detalle. Al cerrarlo, se limpia el parámetro.
- **Detalle (modal):** muestra los datos del empleado, el acumulado y la comisión.
  - Las ventas se agrupan con `agruparPorVenta` y las inválidas llevan la insignia de aviso.
  - Las ventas **no se pueden eliminar** (v3). Sin botones de eliminar línea ni venta.
- **Formulario del empleado:**
  - Si el empleado administra una sede y se cambia de sede, se muestra un aviso.
  - Se guarda con `Operaciones.actualizarEmpleado`.
- **Nueva venta:**
  - Usa un `FormArray` de líneas en el que no se puede repetir producto.
  - Solo ofrece los productos con stock en la sede del empleado; los que tienen 0 unidades aparecen deshabilitados.
  - Sin campo `id_venta`: lo asigna el backend.
  - Se guarda con `Operaciones.registrarVenta` (un solo POST con todas las líneas). Si falla, no se guarda nada y el formulario queda como estaba para corregir y reintentar.
- **Otros formularios:**
  - Editar una venta: cliente y descuento.
  - Acumulado: `ventas_por_empleado`.
  - Comisión: sin campo de id (lo genera el backend) y sin eliminar. Si no se puede registrar, el botón aparece deshabilitado y se explica el motivo.

**Terminado cuando:**

- Al registrar una venta de 2 productos contra el backend real, el stock de cada uno baja 1 en la sede del empleado y la venta aparece con el `id_venta` que asignó el backend.
- Con un producto sin unidades, la venta no se envía y se avisa cuál.
- La venta inválida se ve marcada.
- Al cambiar de sede a un administrador, su sede anterior queda sin administrador.

### Rama 5: `feature/productos`

**Traer la referencia y adaptarla al v3** (sección 6.2):

```bash
git switch feature/nucleo && git pull   # o main, cuando entre la PR #2
git switch -c feature/productos
git checkout cf673bb -- src/app/features/productos
```

**Archivos:**

- `productos.ts`, `.html` y `.css`.
- `producto-detalle.ts`.
- `producto-form.ts` y `.html`.
- `stock-sede.ts` y `stock-form.ts`.
- `categorias.ts` y `proveedores.ts`.

**Qué hace** (spec 2.4):

- **Lista:**
  - Tarjetas con todos los datos excepto los ids; en su lugar se muestran los nombres de proveedor, categoría y sede.
  - Filtro por categoría con *chips* y 20 por página.
  - `input id`: si llega `?id=`, se abre el detalle de ese producto.
- **Detalle (modal):** muestra las sedes donde el producto tiene stock. Las de cantidad 0 llevan la insignia "Sin unidades".
- **Modal por sede (`stock-sede`):** muestra las ventas del producto en esa sede y el empleado que más lo vende.
  - Permite editar el stock.
  - "Quitar de la sede" se bloquea si el producto tiene ventas en esa sede.
- **Formulario del producto:**
  - El nombre no se puede repetir dentro de la misma categoría.
  - Sin campo de id: lo genera el backend.
  - Al crear, se pueden agregar filas de stock inicial. Se crea el producto, se toma el `id_producto` de la respuesta y después se crea una fila por sede; si alguna falla, se avisa en cuál.
- **Categorías y Proveedores:** cada uno tiene su modal, con su lista y su formulario en línea, sin campo de id.

**Terminado cuando:**

- Crear un producto con stock en 2 sedes funciona.
- Los mensajes de validación aparecen.
- No se puede quitar de una sede un producto con ventas en ella.

### Rama 6: `docs/cierre`

- `README.md`: estado del proyecto y estructura de `src/app`.
- `context.md`: estado actual (pantallas integradas, falta probar con el backend real) y próximos pasos.
- `docs/spec.md`, sección 7: dejar escrito cómo se cuentan las ventas de una sede (por líneas, como las de un empleado), **si el equipo lo aprueba**.

## 5. Formas de código (para que todo sea consistente)

Las reglas de `practicas.md` siguen vigentes. Esta sección muestra **cómo** se aplican, con el patrón que usa la implementación de referencia.

### 5.1 Componente de pantalla

```ts
import { Component, computed, inject, input, signal } from '@angular/core';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { Datos } from '../../core/api/datos';
import { paginar } from '../../core/calculos/ventas';
import { Paginador } from '../../shared/paginador';
import { SedeDetalle } from './sede-detalle';

@Component({
  selector: 'app-sedes',
  imports: [Paginador],
  templateUrl: './sedes.html',
  styleUrl: './sedes.css',
})
export class Sedes {
  private readonly datos = inject(Datos);        // inject(), nunca el constructor
  private readonly modales = inject(NgbModal);

  readonly resaltar = input<string | undefined>(); // query param ?resaltar=

  protected readonly pagina = signal(1);           // estado: siempre signals
  protected readonly ordenadas = computed(() =>    // derivados: computed
    [...this.datos.sedes()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
  );
  protected readonly visibles = computed(() => paginar(this.ordenadas(), this.pagina()));

  protected verDetalles(id: number): void {        // la plantilla llama métodos
    const ref = this.modales.open(SedeDetalle, { size: 'lg' });
    (ref.componentInstance as SedeDetalle).idSede.set(id);
  }
}
```

Reglas:

- **Angular 22 usa OnPush por defecto.** Todo lo que cambia en pantalla va en `signal` o `computed`, nunca en propiedades sueltas.
  - Para derivar algo de un formulario se usa `toSignal(form.valueChanges.pipe(startWith(form.value)))`.
- **Visibilidad:** lo que usa la plantilla es `protected`, los servicios son `private readonly`, y las entradas y lo que configura quien abre el modal es público.
- **Sin funciones flecha ni lógica en las plantillas.** Se usa un método o un `computed`.
- **Plantillas:** con su `.html` aparte para pantallas, detalles y formularios grandes. En el `.ts` (`template:`) solo para modales pequeños, de unas 60 líneas o menos.
- **Sintaxis nueva:** `@if`, `@for (x of lista(); track x.id_…)`, `@else`.
- **Nombres en español** para lo del dominio (`ordenadas`, `verDetalles`, `guardando`) y campos del contrato **tal cual** (`s.id_sede`).
- Los montos se muestran con el *pipe* de Angular `currency: 'COP' : 'symbol-narrow' : '1.0-2'`, que ya usa el `LOCALE_ID` `es-CO`.

### 5.2 Leer y escribir datos

- **Leer:** siempre desde `Datos` (`this.datos.ventas()`, `this.datos.sedePorId().get(id)`). Las pantallas **no** inyectan `HttpClient` ni llaman `listar()`.
- **Escribir:** se llama al `XxxApi` de `core/api/recursos.ts`, se recarga lo afectado y se muestra el éxito:

```ts
protected async guardar(): Promise<void> {
  this.form.markAllAsTouched();
  if (this.form.invalid || this.guardando()) return;
  this.guardando.set(true);
  try {
    await this.api.actualizar([id], cuerpoSinPk);   // PUT completo, sin la PK
    await this.datos.recargar('sedes');             // solo las colecciones afectadas
    this.alertas.exito('Sede actualizada.');
    this.modal.close(true);
  } catch {
    // El interceptor ya mostró el error del backend.
  } finally {
    this.guardando.set(false);
  }
}
```

- **Operaciones de negocio** (registrar una venta, cambio de sede de un administrador): siempre por medio de `Operaciones`, revisando el `Resultado`:

```ts
const r = await this.operaciones.registrarVenta({
  id_empleado: v.id_empleado,
  id_cliente: v.id_cliente.trim(),
  lineas: v.lineas.map((l) => ({ id_producto: Number(l.id_producto), descuento: Number(l.descuento) })),
});
if (r.ok) {
  this.alertas.exito(r.detalle);   // "Venta 1007 registrada (2 productos)."
  this.modal.close(true);
} else {
  this.alertas.aviso(r.detalle);   // no se guardó nada; el formulario queda igual
}
```

- **IDs nuevos (v3):** los de sedes, proveedores, categorías, productos, comisiones y ventas los genera el backend. El formulario **no tiene campo de id** y el POST no lo envía (si lo envía, el backend responde 400 "Campo desconocido"). Al editar, el id se muestra como texto. La cédula del empleado sí la escribe el usuario y se valida con `idLibre(...)`.
- **Eliminar:** siempre se confirma antes, con el modal propio y nunca con `confirm()`:

```ts
if (!(await this.confirmacion.preguntar('Eliminar sede', `¿Eliminar «${s.nombre}»?`))) return;
try {
  await this.api.eliminar(s.id_sede);
  await this.datos.recargar('sedes');
  this.alertas.exito('Sede eliminada.');
} catch {
  /* 409 u otro error: ya se mostró la alerta */
}
```

### 5.3 Formularios

```ts
protected readonly form = new FormGroup({
  nombre: new FormControl('', { nonNullable: true, validators: [obligatorio, maximoCaracteres(100)] }),
});
```

```html
<form [formGroup]="form" (ngSubmit)="guardar()" novalidate>
  <div class="modal-header">
    <h2 class="modal-title h5">{{ editando() ? 'Editar sede' : 'Registrar sede' }}</h2>
    <button type="button" class="btn-close btn-close-white" aria-label="Cerrar" (click)="modal.dismiss()"></button>
  </div>
  <div class="modal-body">
    <div class="mb-3">
      <label class="form-label" for="sede-nombre">Nombre</label>
      <input id="sede-nombre" class="form-control" formControlName="nombre" />
      <app-error-campo [control]="form.controls.nombre" />
    </div>
  </div>
  <div class="modal-footer">
    <button type="button" class="btn btn-outline-secondary" (click)="modal.dismiss()">Cancelar</button>
    <button type="submit" class="btn btn-primary" [disabled]="guardando()">
      {{ guardando() ? 'Guardando…' : 'Guardar' }}
    </button>
  </div>
</form>
```

- Los formularios son **reactivos y tipados**. Los validadores salen solo de `shared/validadores.ts`, con las reglas del contrato, y no se escriben validadores dentro de una pantalla.
- Cada campo lleva su `label for` con un `id` único que tiene el prefijo del formulario (`sede-`, `emp-`, `stk-`), y debajo su `<app-error-campo>`.
- Los montos y cantidades se convierten con `Number(...)` antes de enviarlos, y los textos con `.trim()`.
- Los modales que reciben datos exponen un método `iniciar(registro | null)`, donde `null` significa crear. Quien abre el modal lo llama justo después de `open()`.

### 5.4 Modales

- Se abren con `NgbModal.open(Componente, { size: 'lg' })` para los detalles y sin tamaño para los formularios.
- Dentro del modal se inyecta `NgbActiveModal` como `protected readonly modal`.
- Al guardar se llama `modal.close(true)` y al cancelar `modal.dismiss()`.
- El encabezado siempre es `.modal-header` con un `h2.modal-title.h5` y `btn-close btn-close-white`, para que se vea el vino de la paleta.

### 5.5 Estilos

- Se usan las clases de Bootstrap y las compartidas de `styles.css` (lista en la rama 1).
- El `.css` de un componente solo lleva distribución (rejillas, espacios, tamaños). **Nunca colores en hexadecimal**: si hace falta un color, se usa `var(--tl-*)`.
- Botones:
  - Principal: `btn-primary` (ciruela).
  - Secundario o cancelar: `btn-outline-secondary`.
  - Eliminar: `btn-danger` o `btn-outline-danger`.
- Los estados usan los colores de Bootstrap (spec 3.4).
- Las listas de registros son tarjetas `.tarjeta-registro` en `row row-cols-1 row-cols-sm-2 row-cols-lg-4 g-3`, con `role="button"`, `tabindex="0"` y `(keydown.enter)`.

### 5.6 Commits y PR

- Los commits van en español y en tercera persona (`practicas.md`). Un commit por cambio con sentido, por ejemplo "Agrega la lista de sedes", "Agrega el formulario de sedes".
- **Título del PR:** el nombre de la rama en palabras, por ejemplo "Pantalla de Sedes".
- **Cuerpo del PR:**
  - Qué se hizo.
  - Cómo se probó.
  - La casilla «Solo toqué archivos de mi carpeta (plan-ramas.md, sección 3)».
- **Quien revisa comprueba tres cosas:**
  - Que `git diff --stat main...` solo muestre archivos de la rama.
  - Que pasen `ng build` y `ng test`.
  - Que se cumpla el "Terminado cuando" de la sección 4.

## 6. Ajustes por el contrato v3

El backend implementó el **contrato v3** (`backend/contrato-endpoints-v3.md`). Las diferencias que afectan al front:

| Tema | v2 (con lo que se hizo `cf673bb`) | v3 (lo que hay que hacer) |
|------|-----------------------------------|---------------------------|
| Ids | El cliente los enviaba en el POST | El backend genera los de sedes, proveedores, categorías, productos, comisiones y ventas. Enviarlos da **400 "Campo desconocido"**. |
| Registrar venta | Un POST por línea, con `id_venta` del cliente, y luego un PUT de stock −1 | **Un solo POST** `{id_empleado, id_cliente, lineas: [{id_producto, descuento}]}`. Transaccional (todo o nada). El backend asigna `id_venta` y **descuenta el stock** (409 si no alcanza). |
| Eliminar venta o línea | DELETE y devolución de stock +1 | **No existe** (405). |
| Eliminar comisión | DELETE | **No existe** (405). |
| CORS | No había | Por `CORS_ALLOWED_ORIGINS` en el `.env` del backend. |

`feature/nucleo` ya trae todo esto resuelto (sección 4, rama 1). Lo que sigue es lo que cambia en las pantallas que todavía se traen de `cf673bb`.

### 6.1 `feature/empleados`

1. **`venta-form.ts` y `.html`:**
   - Quitar el control `id_venta`, `siguienteId`, `idExistente`, `ventaYaExiste`, `bloqueado` y `resultados` (ya no hay fallos parciales ni reintento con el mismo id).
   - En `guardar()`, en lugar del ciclo con `registrarLinea`, una sola llamada:

     ```ts
     const v = this.form.getRawValue();
     const r = await this.operaciones.registrarVenta({
       id_empleado: v.id_empleado!,
       id_cliente: v.id_cliente.trim(),
       lineas: v.lineas.map((l) => ({ id_producto: Number(l.id_producto), descuento: Number(l.descuento) })),
     });
     if (r.ok) {
       this.alertas.exito(r.detalle);
       this.modal.close(true);
     } else {
       this.alertas.aviso(r.detalle); // no se guardó nada; el formulario queda igual
     }
     ```

   - El descuento de cada línea se sigue validando con `entre(0, 99.99)` y `numerico(5, 2)`.
2. **`empleado-detalle.ts` y `.html`:**
   - Quitar `eliminarLinea()` y `eliminarVenta()`, y sus botones "Eliminar línea" y "Eliminar venta".
   - Quitar `eliminarComision()` y su botón "Eliminar" de la comisión.
   - Se quedan: editar la venta, la insignia de venta inválida, y editar y eliminar el acumulado (`ventas-por-empleado` sí tiene DELETE).
3. **`comision-form.ts`:**
   - Quitar el control `id_comision`, `siguienteId` e `idLibre`.
   - Crear con `this.api.crear(cuerpo)`, donde `cuerpo` es `{id_empleado, id_venta, id_producto}`, sin el id.
   - Al editar, el id se muestra como texto.
4. **Sin cambios:** `empleado-form` (la cédula la sigue escribiendo el usuario, con `idLibre`), `venta-editar` (el PUT ya manda `id_empleado`, `id_cliente` y `descuento`, que el v3 exige) y `acumulado-form`.
5. **Venta inválida:** ya no se puede borrar. Por ahora solo se señala. La forma de corregirla está pendiente con el equipo (spec, sección 9).

### 6.2 `feature/productos`

1. **`producto-form.ts` y `.html`:**
   - Quitar el control `id_producto`, `siguienteId` e `idLibre`, y su campo en la plantilla.
   - Tomar el id de la respuesta para crear el stock inicial:

     ```ts
     const creado = await this.api.crear(cuerpo);   // cuerpo sin id_producto
     for (const f of v.stock) {
       await this.stockApi.crear({
         id_producto: creado.id_producto,
         id_sede: Number(f.id_sede),
         cantidad: Number(f.cantidad),
         pto_recompra: Number(f.pto_recompra),
       });
     }
     ```

2. **`categorias.ts`:**
   - Quitar el control `id_categoria`, `siguienteId` e `idLibre`, y crear con `{nombre, id_proveedor}`.
   - La lista de proveedores sigue mostrando solo los que no tienen categoría (`uq_categoria_proveedor`).
3. **`proveedores.ts`:** quitar el control `id_proveedor`, `siguienteId` e `idLibre`, y crear con `{nombre, id_sede}`.
4. **Sin cambios:** `productos`, `producto-detalle`, `stock-sede` y `stock-form` (el stock sí lleva su clave `id_producto` + `id_sede` en el POST).

### 6.3 Cómo comprobar que no quedó nada del v2

Antes de abrir el PR, en la carpeta de la rama:

```bash
git grep -n "siguienteId\|registrarLinea\|eliminarLinea\|eliminarComision\|id_venta: Number" -- src/app/features/<carpeta>
```

No debe salir nada. Si `ng build` falla con `Property 'eliminar' does not exist on type 'VentasApi'` (o `ComisionesApi`), es una llamada que el v3 ya no permite.

### 6.4 Probar contra el backend real

1. En el repo **TrendyLokuraBackend**, copiar `.env.example` a `.env` y agregar el origen del front a CORS:

   ```
   CORS_ALLOWED_ORIGINS=http://localhost:4200,http://localhost:5173,http://localhost:3000
   ```

   Si el puerto 8080 está ocupado en tu PC, cambiar también `APP_PORT` (por ejemplo, a `8090`).
2. Con Docker Desktop abierto: `docker compose up -d --build`. Esto levanta PostgreSQL 17 con los datos de prueba y el backend. Swagger queda en `http://localhost:<APP_PORT>/swagger-ui.html`.
3. En el front, si se cambió el puerto, poner ese puerto en `src/environments/environment.development.ts` **solo en local, sin hacer commit**. Después, `npm start`.
4. Las ventas y comisiones que se registren no se pueden borrar. Para volver a los datos de prueba: `docker compose down -v` y luego `up` de nuevo (esto **borra la base**).
