import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { Datos } from '../../core/api/datos';
import { Proveedor } from '../../core/api/modelos';
import { ProveedoresApi } from '../../core/api/recursos';
import { Alertas } from '../../core/errores/alertas';
import { siguienteId } from '../../core/calculos/ventas';
import { Confirmacion } from '../../shared/confirmacion';
import { ErrorCampo } from '../../shared/error-campo';
import { entero, idLibre, maximoCaracteres, obligatorio } from '../../shared/validadores';

/** Pop-up de Proveedores: lista y permite registrar, editar y eliminar. */
@Component({
  selector: 'app-proveedores',
  imports: [ReactiveFormsModule, ErrorCampo],
  template: `
    <div class="modal-header">
      <h2 class="modal-title h5">Proveedores</h2>
      <button type="button" class="btn-close btn-close-white" aria-label="Cerrar" (click)="modal.dismiss()"></button>
    </div>
    <div class="modal-body">
      @if (editando() !== undefined) {
        <form [formGroup]="form" (ngSubmit)="guardar()" novalidate class="formulario mb-3">
          <h3 class="h6 fw-bold">{{ editando() ? 'Editar proveedor' : 'Registrar proveedor' }}</h3>
          <div class="row g-2">
            <div class="col-sm-3">
              <label class="form-label" for="prov-id">Id</label>
              <input id="prov-id" type="number" class="form-control" formControlName="id_proveedor" />
              <app-error-campo [control]="form.controls.id_proveedor" />
            </div>
            <div class="col-sm-5">
              <label class="form-label" for="prov-nombre">Nombre</label>
              <input id="prov-nombre" type="text" maxlength="100" class="form-control" formControlName="nombre" />
              <app-error-campo [control]="form.controls.nombre" />
            </div>
            <div class="col-sm-4">
              <label class="form-label" for="prov-sede">Sede</label>
              <select id="prov-sede" class="form-select" formControlName="id_sede">
                <option [ngValue]="null" disabled>Elige una sede</option>
                @for (s of sedes(); track s.id_sede) {
                  <option [ngValue]="s.id_sede">{{ s.nombre }}</option>
                }
              </select>
              <app-error-campo [control]="form.controls.id_sede" />
            </div>
          </div>
          <div class="d-flex justify-content-end gap-2 mt-3">
            <button type="button" class="btn btn-outline-secondary" (click)="cancelar()">Cancelar</button>
            <button type="submit" class="btn btn-primary" [disabled]="guardando()">{{ guardando() ? 'Guardando…' : 'Guardar' }}</button>
          </div>
        </form>
      } @else {
        <div class="d-flex mb-3">
          <button type="button" class="btn btn-primary ms-auto" (click)="abrirForm(null)">Registrar proveedor</button>
        </div>
      }

      <table class="table align-middle mb-0">
        <thead>
          <tr><th>Id</th><th>Nombre</th><th>Sede</th><th class="text-end">Acciones</th></tr>
        </thead>
        <tbody>
          @for (p of lista(); track p.id_proveedor) {
            <tr>
              <td>{{ p.id_proveedor }}</td>
              <td>{{ p.nombre }}</td>
              <td>{{ datos.sedePorId().get(p.id_sede)?.nombre ?? p.id_sede }}</td>
              <td class="text-end text-nowrap">
                <button type="button" class="btn btn-sm btn-outline-secondary me-1" (click)="abrirForm(p)">Editar</button>
                <button type="button" class="btn btn-sm btn-danger" (click)="eliminar(p)">Eliminar</button>
              </td>
            </tr>
          } @empty {
            <tr><td colspan="4">No hay proveedores registrados.</td></tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class Proveedores {
  protected readonly modal = inject(NgbActiveModal);
  protected readonly datos = inject(Datos);
  private readonly api = inject(ProveedoresApi);
  private readonly alertas = inject(Alertas);
  private readonly confirmacion = inject(Confirmacion);

  /** undefined: sin formulario; null: registrando; proveedor: editando. */
  protected readonly editando = signal<Proveedor | null | undefined>(undefined);
  protected readonly guardando = signal(false);

  protected readonly lista = computed(() =>
    [...this.datos.proveedores()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
  );
  protected readonly sedes = computed(() =>
    [...this.datos.sedes()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
  );

  protected readonly form = new FormGroup({
    id_proveedor: new FormControl<number | null>(null, [
      obligatorio,
      entero,
      idLibre(() => this.datos.proveedores().map((p) => p.id_proveedor), 'Ya existe un proveedor con este id.'),
    ]),
    nombre: new FormControl('', { nonNullable: true, validators: [obligatorio, maximoCaracteres(100)] }),
    id_sede: new FormControl<number | null>(null, [obligatorio]),
  });

  protected abrirForm(p: Proveedor | null): void {
    this.form.reset();
    if (p) {
      this.form.controls.id_proveedor.disable();
      this.form.patchValue(p);
    } else {
      this.form.controls.id_proveedor.enable();
      this.form.patchValue({ id_proveedor: siguienteId(this.datos.proveedores().map((x) => x.id_proveedor)) });
    }
    this.editando.set(p);
  }

  protected cancelar(): void {
    this.editando.set(undefined);
  }

  protected async guardar(): Promise<void> {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.guardando()) return;
    this.guardando.set(true);
    const v = this.form.getRawValue();
    const cuerpo = { nombre: v.nombre.trim(), id_sede: Number(v.id_sede) };
    try {
      const p = this.editando();
      if (p) await this.api.actualizar([p.id_proveedor], cuerpo);
      else await this.api.crear({ id_proveedor: Number(v.id_proveedor), ...cuerpo });
      await this.datos.recargar('proveedores');
      this.alertas.exito(p ? 'Proveedor actualizado.' : 'Proveedor registrado.');
      this.editando.set(undefined);
    } catch {
      // El interceptor ya mostró el error del backend.
    } finally {
      this.guardando.set(false);
    }
  }

  protected async eliminar(p: Proveedor): Promise<void> {
    const ok = await this.confirmacion.preguntar(
      'Eliminar proveedor',
      `¿Eliminar el proveedor "${p.nombre}"? No se puede si tiene una categoría o productos.`,
    );
    if (!ok) return;
    try {
      await this.api.eliminar(p.id_proveedor);
      await this.datos.recargar('proveedores');
      this.alertas.exito('Proveedor eliminado.');
    } catch {
      // El interceptor ya mostró el motivo.
    }
  }
}
