import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { Datos } from '../../core/api/datos';
import { Stock } from '../../core/api/modelos';
import { StockApi } from '../../core/api/recursos';
import { Alertas } from '../../core/errores/alertas';
import { claveStock } from '../../core/calculos/ventas';
import { ErrorCampo } from '../../shared/error-campo';
import { entero, minimo, obligatorio } from '../../shared/validadores';

/** Agregar el producto a una sede (crear su fila de stock) o editar su stock. */
@Component({
  selector: 'app-stock-form',
  imports: [ReactiveFormsModule, ErrorCampo],
  template: `
    <form [formGroup]="form" (ngSubmit)="guardar()" novalidate>
      <div class="modal-header">
        <h2 class="modal-title h5">{{ actual() ? 'Editar stock' : 'Agregar a una sede' }}</h2>
        <button type="button" class="btn-close btn-close-white" aria-label="Cerrar" (click)="modal.dismiss()"></button>
      </div>
      <div class="modal-body">
        <p class="texto-ayuda">{{ nombreProducto() }}</p>
        <div class="mb-3">
          <label class="form-label" for="stk-sede">Sede</label>
          <select id="stk-sede" class="form-select" formControlName="id_sede">
            <option [ngValue]="null" disabled>Elige una sede</option>
            @for (s of sedesDisponibles(); track s.id_sede) {
              <option [ngValue]="s.id_sede">{{ s.nombre }}</option>
            }
          </select>
          @if (!actual() && !sedesDisponibles().length) {
            <div class="form-text">El producto ya está en todas las sedes.</div>
          }
          <app-error-campo [control]="form.controls.id_sede" />
        </div>
        <div class="row g-3">
          <div class="col-6">
            <label class="form-label" for="stk-cant">Cantidad</label>
            <input id="stk-cant" type="number" min="0" step="1" class="form-control" formControlName="cantidad" />
            <app-error-campo [control]="form.controls.cantidad" />
          </div>
          <div class="col-6">
            <label class="form-label" for="stk-pto">Punto de recompra</label>
            <input id="stk-pto" type="number" min="0" step="1" class="form-control" formControlName="pto_recompra" />
            <app-error-campo [control]="form.controls.pto_recompra" />
          </div>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-outline-secondary" (click)="modal.dismiss()">Cancelar</button>
        <button type="submit" class="btn btn-primary" [disabled]="guardando()">{{ guardando() ? 'Guardando…' : 'Guardar' }}</button>
      </div>
    </form>
  `,
})
export class StockForm {
  protected readonly modal = inject(NgbActiveModal);
  private readonly datos = inject(Datos);
  private readonly api = inject(StockApi);
  private readonly alertas = inject(Alertas);

  protected readonly idProducto = signal(0);
  protected readonly actual = signal<Stock | null>(null);
  protected readonly guardando = signal(false);

  protected readonly nombreProducto = computed(
    () => this.datos.productoPorId().get(this.idProducto())?.nombre ?? '',
  );

  /** Al agregar: solo sedes donde el producto aún no tiene stock. */
  protected readonly sedesDisponibles = computed(() => {
    const a = this.actual();
    return [...this.datos.sedes()]
      .filter((s) =>
        a ? s.id_sede === a.id_sede : !this.datos.stockPorClave().has(claveStock(this.idProducto(), s.id_sede)),
      )
      .sort((x, y) => x.nombre.localeCompare(y.nombre, 'es'));
  });

  protected readonly form = new FormGroup({
    id_sede: new FormControl<number | null>(null, [obligatorio]),
    cantidad: new FormControl<number | null>(0, [obligatorio, entero, minimo(0)]),
    // El contrato exige el punto de recompra (NOT NULL, sin default).
    pto_recompra: new FormControl<number | null>(null, [obligatorio, entero, minimo(0)]),
  });

  iniciar(idProducto: number, actual: Stock | null): void {
    this.idProducto.set(idProducto);
    this.actual.set(actual);
    if (actual) {
      this.form.patchValue(actual);
      this.form.controls.id_sede.disable();
    }
  }

  protected async guardar(): Promise<void> {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.guardando()) return;
    this.guardando.set(true);
    const v = this.form.getRawValue();
    const cantidad = Number(v.cantidad);
    const pto_recompra = Number(v.pto_recompra);
    try {
      const a = this.actual();
      if (a) {
        await this.api.actualizar([a.id_producto, a.id_sede], { cantidad, pto_recompra });
        this.alertas.exito('Stock actualizado.');
      } else {
        await this.api.crear({ id_producto: this.idProducto(), id_sede: Number(v.id_sede), cantidad, pto_recompra });
        this.alertas.exito('Producto agregado a la sede.');
      }
      await this.datos.recargar('stock');
      this.modal.close(true);
    } catch {
      // El interceptor ya mostró el error del backend.
    } finally {
      this.guardando.set(false);
    }
  }
}
