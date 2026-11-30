import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { Datos } from '../../core/api/datos';
import { VentaPorEmpleado } from '../../core/api/modelos';
import { VentasPorEmpleadoApi } from '../../core/api/recursos';
import { Alertas } from '../../core/errores/alertas';
import { ErrorCampo } from '../../shared/error-campo';
import { entero, entre, mayorQue, numerico, obligatorio } from '../../shared/validadores';

/** Registrar o editar el acumulado (ventas_por_empleado) de un empleado. */
@Component({
  selector: 'app-acumulado-form',
  imports: [ReactiveFormsModule, ErrorCampo],
  template: `
    <form [formGroup]="form" (ngSubmit)="guardar()" novalidate>
      <div class="modal-header">
        <h2 class="modal-title h5">{{ actual() ? 'Editar acumulado' : 'Registrar acumulado' }}</h2>
        <button type="button" class="btn-close btn-close-white" aria-label="Cerrar" (click)="modal.dismiss()"></button>
      </div>
      <div class="modal-body">
        <div class="mb-3">
          <label class="form-label" for="acu-producto">Producto</label>
          <select id="acu-producto" class="form-select" formControlName="id_producto">
            <option [ngValue]="null" disabled>Elige un producto</option>
            @for (p of productos(); track p.id_producto) {
              <option [ngValue]="p.id_producto">{{ p.nombre }}</option>
            }
          </select>
          <app-error-campo [control]="form.controls.id_producto" />
        </div>
        <div class="row g-3">
          <div class="col-6">
            <label class="form-label" for="acu-cantidad">Cantidad</label>
            <input id="acu-cantidad" type="number" min="1" step="1" class="form-control" formControlName="cantidad" />
            <app-error-campo [control]="form.controls.cantidad" />
          </div>
          <div class="col-6">
            <label class="form-label" for="acu-descuento">Descuento</label>
            <input id="acu-descuento" type="number" min="0" max="99.99" step="0.01" class="form-control" formControlName="descuento" />
            <app-error-campo [control]="form.controls.descuento" />
          </div>
        </div>
        <p class="texto-ayuda mt-3 mb-0">Es un registro manual: no se actualiza solo con las ventas.</p>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-outline-secondary" (click)="modal.dismiss()">Cancelar</button>
        <button type="submit" class="btn btn-primary" [disabled]="guardando()">{{ guardando() ? 'Guardando…' : 'Guardar' }}</button>
      </div>
    </form>
  `,
})
export class AcumuladoForm {
  protected readonly modal = inject(NgbActiveModal);
  private readonly datos = inject(Datos);
  private readonly api = inject(VentasPorEmpleadoApi);
  private readonly alertas = inject(Alertas);

  protected readonly cedula = signal('');
  protected readonly actual = signal<VentaPorEmpleado | null>(null);
  protected readonly guardando = signal(false);

  protected readonly productos = computed(() =>
    [...this.datos.productos()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
  );

  protected readonly form = new FormGroup({
    id_producto: new FormControl<number | null>(null, [obligatorio]),
    cantidad: new FormControl<number | null>(1, [obligatorio, entero, mayorQue(0)]),
    descuento: new FormControl<number | null>(0, [obligatorio, entre(0, 99.99), numerico(5, 2)]),
  });

  iniciar(cedula: string, actual: VentaPorEmpleado | null): void {
    this.cedula.set(cedula);
    this.actual.set(actual);
    if (actual) this.form.patchValue(actual);
  }

  protected async guardar(): Promise<void> {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.guardando()) return;
    this.guardando.set(true);
    const v = this.form.getRawValue();
    const cuerpo = {
      id_producto: Number(v.id_producto),
      cantidad: Number(v.cantidad),
      descuento: Number(v.descuento),
    };
    try {
      if (this.actual()) await this.api.actualizar([this.cedula()], cuerpo);
      else await this.api.crear({ id_empleado: this.cedula(), ...cuerpo });
      await this.datos.recargar('ventasPorEmpleado');
      this.alertas.exito(this.actual() ? 'Acumulado actualizado.' : 'Acumulado registrado.');
      this.modal.close(true);
    } catch {
      // El interceptor ya mostró el error del backend.
    } finally {
      this.guardando.set(false);
    }
  }
}
