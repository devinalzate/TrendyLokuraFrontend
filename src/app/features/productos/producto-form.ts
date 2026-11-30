import { Component, computed, inject, signal } from '@angular/core';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { startWith } from 'rxjs';
import { Datos } from '../../core/api/datos';
import { Producto } from '../../core/api/modelos';
import { ProductosApi, StockApi } from '../../core/api/recursos';
import { Alertas } from '../../core/errores/alertas';
import { siguienteId } from '../../core/calculos/ventas';
import { ErrorCampo } from '../../shared/error-campo';
import {
  entero,
  idLibre,
  maximoCaracteres,
  mayorQue,
  minimo,
  numerico,
  obligatorio,
} from '../../shared/validadores';

type FilaStock = FormGroup<{
  id_sede: FormControl<number | null>;
  cantidad: FormControl<number | null>;
  pto_recompra: FormControl<number | null>;
}>;

/**
 * Crear (con stock inicial opcional en una o varias sedes) o editar un producto.
 * Primero se crea el producto y luego una fila de stock por sede, en peticiones separadas.
 */
@Component({
  selector: 'app-producto-form',
  imports: [ReactiveFormsModule, ErrorCampo],
  templateUrl: './producto-form.html',
})
export class ProductoForm {
  protected readonly modal = inject(NgbActiveModal);
  protected readonly datos = inject(Datos);
  private readonly api = inject(ProductosApi);
  private readonly stockApi = inject(StockApi);
  private readonly alertas = inject(Alertas);

  protected readonly producto = signal<Producto | null>(null);
  protected readonly guardando = signal(false);
  protected readonly stockFallido = signal<string[]>([]);

  protected readonly filasStock = new FormArray<FilaStock>([]);

  protected readonly form = new FormGroup({
    id_producto: new FormControl<number | null>(null, [
      obligatorio,
      entero,
      idLibre(() => this.datos.productos().map((p) => p.id_producto), 'Ya existe un producto con este id.'),
    ]),
    nombre: new FormControl('', { nonNullable: true, validators: [obligatorio, maximoCaracteres(100)] }),
    id_categoria: new FormControl<number | null>(null, [obligatorio]),
    id_proveedor: new FormControl<number | null>(null, [obligatorio]),
    id_sede: new FormControl<number | null>(null, [obligatorio]),
    precio: new FormControl<number | null>(null, [obligatorio, mayorQue(0), numerico(12, 2)]),
    stock: this.filasStock,
  });

  private readonly valores = toSignal(this.form.valueChanges.pipe(startWith(this.form.value)), {
    initialValue: this.form.value,
  });

  protected readonly categorias = computed(() =>
    [...this.datos.categorias()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
  );
  protected readonly proveedores = computed(() =>
    [...this.datos.proveedores()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
  );
  protected readonly sedes = computed(() =>
    [...this.datos.sedes()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
  );

  /** uq_productos_nombre_categoria: el nombre es único dentro de su categoría. */
  protected readonly nombreRepetido = computed(() => {
    const v = this.valores();
    const nombre = (v.nombre ?? '').trim().toLowerCase();
    if (!nombre || v.id_categoria == null) return false;
    return this.datos
      .productos()
      .some(
        (p) =>
          p.id_producto !== this.producto()?.id_producto &&
          p.id_categoria === Number(v.id_categoria) &&
          p.nombre.trim().toLowerCase() === nombre,
      );
  });

  iniciar(producto: Producto | null): void {
    this.producto.set(producto);
    if (producto) {
      this.form.controls.id_producto.disable();
      this.form.patchValue(producto);
    } else {
      this.form.patchValue({ id_producto: siguienteId(this.datos.productos().map((p) => p.id_producto)) });
    }
  }

  protected agregarFilaStock(): void {
    this.filasStock.push(
      new FormGroup({
        id_sede: new FormControl<number | null>(null, [obligatorio]),
        cantidad: new FormControl<number | null>(0, [obligatorio, entero, minimo(0)]),
        pto_recompra: new FormControl<number | null>(null, [obligatorio, entero, minimo(0)]),
      }),
    );
  }

  protected quitarFilaStock(i: number): void {
    this.filasStock.removeAt(i);
  }

  protected sedesRepetidas(): boolean {
    const ids = this.filasStock.controls.map((f) => f.controls.id_sede.value).filter((v) => v !== null);
    return new Set(ids).size !== ids.length;
  }

  protected async guardar(): Promise<void> {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.nombreRepetido() || this.sedesRepetidas() || this.guardando()) return;
    this.guardando.set(true);
    const v = this.form.getRawValue();
    const cuerpo = {
      nombre: v.nombre.trim(),
      id_categoria: Number(v.id_categoria),
      id_proveedor: Number(v.id_proveedor),
      id_sede: Number(v.id_sede),
      precio: Number(v.precio),
    };
    try {
      const p = this.producto();
      if (p) {
        await this.api.actualizar([p.id_producto], cuerpo);
        await this.datos.recargar('productos');
        this.alertas.exito('Producto actualizado.');
        this.modal.close(true);
        return;
      }
      const id = Number(v.id_producto);
      await this.api.crear({ id_producto: id, ...cuerpo });
    } catch {
      this.guardando.set(false);
      return; // El interceptor ya mostró el error; no se creó nada.
    }
    // Stock inicial: una petición por sede, después del producto.
    const fallidas: string[] = [];
    for (const f of v.stock) {
      try {
        await this.stockApi.crear({
          id_producto: Number(v.id_producto),
          id_sede: Number(f.id_sede),
          cantidad: Number(f.cantidad),
          pto_recompra: Number(f.pto_recompra),
        });
      } catch {
        fallidas.push(this.datos.sedePorId().get(Number(f.id_sede))?.nombre ?? `Sede ${f.id_sede}`);
      }
    }
    await this.datos.recargar('productos', 'stock');
    this.guardando.set(false);
    if (fallidas.length) {
      this.alertas.aviso(
        `El producto se creó, pero no se registró su stock en: ${fallidas.join(', ')}. Puedes agregarlo desde el detalle del producto.`,
      );
    } else {
      this.alertas.exito('Producto creado.');
    }
    this.modal.close(true);
  }
}
