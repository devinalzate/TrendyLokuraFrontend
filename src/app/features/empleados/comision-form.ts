import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { Datos } from '../../core/api/datos';
import { Comision } from '../../core/api/modelos';
import { ComisionesApi } from '../../core/api/recursos';
import { Alertas } from '../../core/errores/alertas';
import { siguienteId } from '../../core/calculos/ventas';
import { ErrorCampo } from '../../shared/error-campo';
import { entero, idLibre, obligatorio } from '../../shared/validadores';

/**
 * Registrar o editar la comisión de un empleado (máximo una). La línea de venta se elige
 * solo entre las ventas de ese empleado (regla del front; las FK no lo garantizan).
 */
@Component({
  selector: 'app-comision-form',
  imports: [ReactiveFormsModule, ErrorCampo],
  template: `
    <form [formGroup]="form" (ngSubmit)="guardar()" novalidate>
      <div class="modal-header">
        <h2 class="modal-title h5">{{ actual() ? 'Editar comisión' : 'Registrar comisión' }}</h2>
        <button type="button" class="btn-close btn-close-white" aria-label="Cerrar" (click)="modal.dismiss()"></button>
      </div>
      <div class="modal-body">
        <div class="mb-3">
          <label class="form-label" for="com-id">Id de la comisión</label>
          <input id="com-id" type="number" class="form-control" formControlName="id_comision" />
          @if (actual()) {
            <div class="form-text">El id no se puede modificar.</div>
          }
          <app-error-campo [control]="form.controls.id_comision" />
        </div>
        <div class="mb-1">
          <label class="form-label" for="com-linea">Línea de venta</label>
          <select id="com-linea" class="form-select" formControlName="linea">
            <option [ngValue]="null" disabled>Elige una línea de venta</option>
            @for (l of lineas(); track l.clave) {
              <option [ngValue]="l.clave">{{ l.texto }}</option>
            }
          </select>
          <div class="form-text">Solo ventas de este empleado. La comisión no guarda monto ni tasa.</div>
          <app-error-campo [control]="form.controls.linea" />
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-outline-secondary" (click)="modal.dismiss()">Cancelar</button>
        <button type="submit" class="btn btn-primary" [disabled]="guardando()">{{ guardando() ? 'Guardando…' : 'Guardar' }}</button>
      </div>
    </form>
  `,
})
export class ComisionForm {
  protected readonly modal = inject(NgbActiveModal);
  private readonly datos = inject(Datos);
  private readonly api = inject(ComisionesApi);
  private readonly alertas = inject(Alertas);

  protected readonly cedula = signal('');
  protected readonly actual = signal<Comision | null>(null);
  protected readonly guardando = signal(false);

  protected readonly lineas = computed(() =>
    this.datos
      .ventas()
      .filter((v) => v.id_empleado === this.cedula())
      .sort((a, b) => a.id_venta - b.id_venta || a.id_producto - b.id_producto)
      .map((v) => ({
        clave: `${v.id_venta}|${v.id_producto}`,
        texto: `Venta #${v.id_venta} · ${this.datos.productoPorId().get(v.id_producto)?.nombre ?? 'Producto ' + v.id_producto}`,
      })),
  );

  protected readonly form = new FormGroup({
    id_comision: new FormControl<number | null>(null, [
      obligatorio,
      entero,
      idLibre(() => this.datos.comisiones().map((c) => c.id_comision), 'Ya existe una comisión con este id.'),
    ]),
    linea: new FormControl<string | null>(null, [obligatorio]),
  });

  iniciar(cedula: string, actual: Comision | null): void {
    this.cedula.set(cedula);
    this.actual.set(actual);
    if (actual) {
      this.form.controls.id_comision.disable();
      this.form.patchValue({ id_comision: actual.id_comision, linea: `${actual.id_venta}|${actual.id_producto}` });
    } else {
      this.form.patchValue({ id_comision: siguienteId(this.datos.comisiones().map((c) => c.id_comision)) });
    }
  }

  protected async guardar(): Promise<void> {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.guardando()) return;
    this.guardando.set(true);
    const v = this.form.getRawValue();
    const [id_venta, id_producto] = v.linea!.split('|').map(Number);
    const cuerpo = { id_empleado: this.cedula(), id_venta, id_producto };
    try {
      const a = this.actual();
      if (a) await this.api.actualizar([a.id_comision], cuerpo);
      else await this.api.crear({ id_comision: Number(v.id_comision), ...cuerpo });
      await this.datos.recargar('comisiones');
      this.alertas.exito(a ? 'Comisión actualizada.' : 'Comisión registrada.');
      this.modal.close(true);
    } catch {
      // El interceptor ya mostró el error del backend.
    } finally {
      this.guardando.set(false);
    }
  }
}
