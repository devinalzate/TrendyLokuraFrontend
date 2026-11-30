# Plan de implementación por ramas

> **Estado (2026-11-29):** propuesta para revisar en el equipo.
> Complementa `practicas.md` (convenciones generales) y `spec.md` (qué hace cada pantalla).

## 1. Objetivo

Integrar el frontend a `main` en **6 ramas**, una detrás de otra o en paralelo, de forma que **ningún merge genere conflicto**. Para lograrlo:

1. **Cada archivo tiene una sola rama dueña** (sección 3). Ninguna otra rama lo crea ni lo modifica.
2. La primera rama (`feature/nucleo`) deja listo todo lo compartido: la API, los cálculos, los componentes comunes, los estilos, las rutas y un **componente provisional por pantalla**. Así, cada rama de pantalla solo reemplaza archivos dentro de su carpeta.
3. Los documentos (`README.md`, `context.md`, `docs/`) solo los toca la última rama.

Hay una implementación de referencia ya probada contra un backend simulado en el commit **`cf673bb`** (revertido en `main`). Cada sección de la 4 indica cómo traer sus archivos de ese commit, para no reescribirlos a mano.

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

**Traer la referencia:**

```bash
git checkout cf673bb -- angular.json src/index.html src/styles.css \
  src/app/app.ts src/app/app.html src/app/app.css src/app/app.config.ts \
  src/app/app.routes.ts src/app/app.spec.ts src/app/core src/app/shared
```

Después se crean a mano los 4 componentes provisionales (no se traen del commit). Todos siguen esta forma, cambiando el nombre:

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
- **`core/api/modelos.ts`:** interfaces `Sede`, `Empleado`, `Proveedor`, `Categoria`, `Producto`, `Stock`, `Venta`, `VentaPorEmpleado`, `Comision` y `ErrorApi`, con los campos del contrato en snake_case.
- **`core/api/recursos.ts`:**
  - Un servicio por recurso: `SedesApi`, `EmpleadosApi`, `ProveedoresApi`, `CategoriasApi`, `ProductosApi`, `StockApi`, `VentasApi`, `VentasPorEmpleadoApi` (ruta `ventas-por-empleado`) y `ComisionesApi`.
  - Métodos, todos con `Promise`:
    - `listar(filtros?)`
    - `consultar(...clave)`
    - `crear(registro)`
    - `actualizar(clave[], cuerpo)`: el cuerpo va **sin la PK**.
    - `eliminar(...clave)`
- **`core/api/datos.ts`, servicio `Datos`:**
  - Una señal por colección: `sedes()`, `empleados()`, `proveedores()`, `categorias()`, `productos()`, `stock()`, `ventas()`, `ventasPorEmpleado()` y `comisiones()`.
  - Índices: `sedePorId()`, `empleadoPorCedula()`, `proveedorPorId()`, `categoriaPorId()`, `productoPorId()` y `stockPorClave()`, que usa la clave `claveStock(idProducto, idSede)`.
  - `cargado()` y `cargando()`.
  - `recargar(...colecciones)`: sin argumentos recarga todas las colecciones.
- **`core/api/operaciones.ts`, servicio `Operaciones`.** Hace las operaciones de varias peticiones y devuelve `Resultado {ok, hecho, detalle}`:
  - `registrarLinea(venta)`:
    - Valida que la sede del empleado tenga el producto y al menos 1 unidad.
    - Hace el `POST` de la venta y luego el `PUT` del stock con −1.
  - `eliminarLinea(venta)`: hace el `DELETE` de la línea y luego devuelve la unidad al stock con +1.
  - `actualizarEmpleado(cedula, cambios)`: si el empleado es administrador y cambia de sede, primero deja su sede anterior con `id_admin: null`.
- **`core/errores/`:**
  - Servicio `Alertas`, con `error(m)`, `exito(m)` (dura 4 s) y `aviso(m)` (dura 8 s).
  - `erroresInterceptor`: muestra el texto `error` del backend. Si es un 500 o no hay conexión, muestra un mensaje genérico.
- **`core/calculos/ventas.ts`.** Son funciones puras, con sus pruebas en `ventas.spec.ts`:
  - Identificadores y regla de la sede: `compararId`, `claveStock`, `sedeDeVenta`, `esVentaValida` y `ventasInvalidas`.
  - Conteos: `totalVentas`, `contar`, `ventasPorEmpleado`, `ventasPorProducto` y `ventasPorSede`.
  - Rankings, con empate a favor del menor id: `masVendido` y `sedesConMenosVentas`.
  - Ventas de un producto en una sede: `ventasProductoEnSede` y `empleadoTopProductoEnSede`.
  - Utilidades: `paginar` (de a 20), `siguienteId`, `agruparPorVenta` y `normalizar`.
- **`shared/`:**

  | Componente o servicio | Uso |
  |----------------------|-----|
  | `<app-alertas/>` | Ya está en el layout; las pantallas no lo usan. |
  | `<app-paginador [total]="n" [(pagina)]="pagina" />` | Se oculta si todo cabe en una página. |
  | `<app-error-campo [control]="form.controls.x" />` | Muestra el mensaje del primer error de un campo ya tocado. |
  | `<app-inicial [nombre]="e.nombre" />` | "Foto" del empleado. |
  | `Confirmacion.preguntar(titulo, mensaje, boton?)` | Devuelve `Promise<boolean>`. |
  | `validadores.ts` | `obligatorio`, `entero`, `numerico(p, s)`, `mayorQue(n)`, `minimo(n)`, `entre(a, b)`, `maximoCaracteres(n)`, `cedula`, `correo`, `unico(fn, msg)` e `idLibre(fn, msg)`. |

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

**Traer la referencia:**

```bash
git checkout cf673bb -- src/app/features/inicio
```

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

**Traer la referencia:**

```bash
git checkout cf673bb -- src/app/features/sedes
```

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
  - Al crear, la sede queda sin administrador.
  - Al editar, el administrador se elige entre los empleados de esa sede que no administran otra sede.

**Terminado cuando:**

- Crear, editar y eliminar funcionan.
- Al eliminar una sede con empleados se ve la alerta del backend.
- `?resaltar=` resalta las sedes que llegan.

### Rama 4: `feature/empleados`

**Traer la referencia:**

```bash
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
  - Se puede eliminar una línea o una venta completa, siempre por medio de `Operaciones.eliminarLinea`.
- **Formulario del empleado:**
  - Si el empleado administra una sede y se cambia de sede, se muestra un aviso.
  - Se guarda con `Operaciones.actualizarEmpleado`.
- **Nueva venta:**
  - Usa un `FormArray` de líneas en el que no se puede repetir producto.
  - Solo ofrece los productos con stock en la sede del empleado; los que tienen 0 unidades aparecen deshabilitados.
  - Cada línea se guarda con `Operaciones.registrarLinea`. Si unas líneas fallan y otras no, las fallidas quedan en el formulario y el id de la venta queda fijo para reintentar.
- **Otros formularios:**
  - Editar una venta: cliente y descuento.
  - Acumulado: `ventas_por_empleado`.
  - Comisión: si no se puede registrar, el botón aparece deshabilitado y se explica el motivo.

**Terminado cuando:**

- Al registrar una venta, el stock baja 1 por línea, y al borrarla vuelve a subir.
- La venta inválida se ve marcada.
- Al cambiar de sede a un administrador, su sede anterior queda sin administrador.

### Rama 5: `feature/productos`

**Traer la referencia:**

```bash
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
  - Al crear, se pueden agregar filas de stock inicial. Se crea el producto y después una fila por sede; si alguna falla, se avisa en cuál.
- **Categorías y Proveedores:** cada uno tiene su modal, con su lista y su formulario en línea.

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

- **Operaciones de varios pasos** (ventas y su stock, cambio de sede de un administrador): siempre por medio de `Operaciones`, revisando el `Resultado`:

```ts
const r = await this.operaciones.registrarLinea(venta);
if (r.ok) this.alertas.exito(r.detalle);
else if (r.hecho) this.alertas.aviso(r.detalle);   // se guardó, pero falló un paso secundario
// si !r.hecho, el error ya se mostró
```

- **IDs nuevos:** el contrato los asigna en el cliente. Se sugiere `siguienteId(ids)` y se valida con `idLibre(...)`. Al editar, el campo del id se deshabilita.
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
  id_sede: new FormControl<number | null>(null, [obligatorio, entero, idLibre(() => ids(), 'Ya existe una sede con este id.')]),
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
