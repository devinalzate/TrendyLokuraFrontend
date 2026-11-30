import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { Datos } from '../../core/api/datos';
import { Categoria } from '../../core/api/modelos';
import { CategoriasApi } from '../../core/api/recursos';
import { Alertas } from '../../core/errores/alertas';
import { siguienteId } from '../../core/calculos/ventas';
import { Confirmacion } from '../../shared/confirmacion';
import { ErrorCampo } from '../../shared/error-campo';
import { entero, idLibre, maximoCaracteres, obligatorio, unico } from '../../shared/validadores';

/**
 * Pop-up de Categorías: lista y permite registrar, editar y eliminar.
 * Cada proveedor puede tener una sola categoría (uq_categoria_proveedor): la lista
 * de proveedores muestra solo los libres.
 */
@Component({
  selector: 'app-categorias',
  imports: [ReactiveFormsModule, ErrorCampo],
  template: `
    <div class="modal-header">
      <h2 class="modal-title h5">Categorías</h2>
      <button type="button" class="btn-close btn-close-white" aria-label="Cerrar" (click)="modal.dismiss()"></button>
    </div>
    <div class="modal-body">
      @if (editando() !== undefined) {
        <form [formGroup]="form" (ngSubmit)="guardar()" novalidate class="mb-3">
          <h3 class="h6 fw-bold">{{ editando() ? 'Editar categoría' : 'Registrar categoría' }}</h3>
          <div class="row g-2">
            <div class="col-sm-3">
              <label class="form-label" for="cat-id">Id</label>
              <input id="cat-id" type="number" class="form-control" formControlName="id_categoria" />
              <app-error-campo [control]="form.controls.id_categoria" />
            </div>
            <div class="col-sm-5">
              <label class="form-label" for="cat-nombre">Nombre</label>
              <input id="cat-nombre" type="text" maxlength="60" class="form-control" formControlName="nombre" />
              <app-error-campo [control]="form.controls.nombre" />
            </div>
            <div class="col-sm-4">
              <label class="form-label" for="cat-prov">Proveedor</label>
              <select id="cat-prov" class="form-select" formControlName="id_proveedor">
                <option [ngValue]="null" disabled>Elige un proveedor</option>
                @for (p of proveedoresLibres(); track p.id_proveedor) {
                  <option [ngValue]="p.id_proveedor">{{ p.nombre }}</option>
                }
              </select>
              @if (!proveedoresLibres().length) {
                <div class="form-text">Todos los proveedores ya tienen categoría.</div>
              }
              <app-error-campo [control]="form.controls.id_proveedor" />
            </div>
          </div>
          <div class="d-flex justify-content-end gap-2 mt-3">
            <button type="button" class="btn btn-outline-secondary" (click)="cancelar()">Cancelar</button>
            <button type="submit" class="btn btn-primary" [disabled]="guardando()">{{ guardando() ? 'Guardando…' : 'Guardar' }}</button>
          </div>
        </form>
      } @else {
        <div class="d-flex mb-3">
          <button type="button" class="btn btn-primary ms-auto" (click)="abrirForm(null)">Registrar categoría</button>
        </div>
      }

      <table class="table align-middle mb-0">
        <thead>
          <tr><th>Id</th><th>Nombre</th><th>Proveedor</th><th class="text-end">Acciones</th></tr>
        </thead>
        <tbody>
          @for (c of lista(); track c.id_categoria) {
            <tr>
              <td>{{ c.id_categoria }}</td>
              <td>{{ c.nombre }}</td>
              <td>{{ datos.proveedorPorId().get(c.id_proveedor)?.nombre ?? c.id_proveedor }}</td>
              <td class="text-end text-nowrap">
                <button type="button" class="btn btn-sm btn-outline-secondary me-1" (click)="abrirForm(c)">Editar</button>
                <button type="button" class="btn btn-sm btn-danger" (click)="eliminar(c)">Eliminar</button>
              </td>
            </tr>
          } @empty {
            <tr><td colspan="4">No hay categorías registradas.</td></tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class Categorias {
  protected readonly modal = inject(NgbActiveModal);
  protected readonly datos = inject(Datos);
  private readonly api = inject(CategoriasApi);
  private readonly alertas = inject(Alertas);
  private readonly confirmacion = inject(Confirmacion);

  /** undefined: sin formulario; null: registrando; categoría: editando. */
  protected readonly editando = signal<Categoria | null | undefined>(undefined);
  protected readonly guardando = signal(false);

  protected readonly lista = computed(() =>
    [...this.datos.categorias()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
  );

  /** Proveedores sin categoría, más el actual si se está editando. */
  protected readonly proveedoresLibres = computed(() => {
    const actual = this.editando()?.id_proveedor;
    const ocupados = new Set(this.datos.categorias().map((c) => c.id_proveedor));
    return [...this.datos.proveedores()]
      .filter((p) => p.id_proveedor === actual || !ocupados.has(p.id_proveedor))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  });

  protected readonly form = new FormGroup({
    id_categoria: new FormControl<number | null>(null, [
      obligatorio,
      entero,
      idLibre(() => this.datos.categorias().map((c) => c.id_categoria), 'Ya existe una categoría con este id.'),
    ]),
    nombre: new FormControl('', {
      nonNullable: true,
      validators: [
        obligatorio,
        maximoCaracteres(60),
        unico(
          () =>
            this.datos
              .categorias()
              .filter((c) => c.id_categoria !== this.editando()?.id_categoria)
              .map((c) => c.nombre),
          'Ya existe una categoría con este nombre.',
        ),
      ],
    }),
    id_proveedor: new FormControl<number | null>(null, [obligatorio]),
  });

  protected abrirForm(c: Categoria | null): void {
    this.editando.set(c);
    this.form.reset();
    if (c) {
      this.form.controls.id_categoria.disable();
      this.form.patchValue(c);
    } else {
      this.form.controls.id_categoria.enable();
      this.form.patchValue({ id_categoria: siguienteId(this.datos.categorias().map((x) => x.id_categoria)) });
    }
  }

  protected cancelar(): void {
    this.editando.set(undefined);
  }

  protected async guardar(): Promise<void> {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.guardando()) return;
    this.guardando.set(true);
    const v = this.form.getRawValue();
    const cuerpo = { nombre: v.nombre.trim(), id_proveedor: Number(v.id_proveedor) };
    try {
      const c = this.editando();
      if (c) await this.api.actualizar([c.id_categoria], cuerpo);
      else await this.api.crear({ id_categoria: Number(v.id_categoria), ...cuerpo });
      await this.datos.recargar('categorias');
      this.alertas.exito(c ? 'Categoría actualizada.' : 'Categoría registrada.');
      this.editando.set(undefined);
    } catch {
      // El interceptor ya mostró el error del backend.
    } finally {
      this.guardando.set(false);
    }
  }

  protected async eliminar(c: Categoria): Promise<void> {
    const ok = await this.confirmacion.preguntar(
      'Eliminar categoría',
      `¿Eliminar la categoría "${c.nombre}"? No se puede si tiene productos.`,
    );
    if (!ok) return;
    try {
      await this.api.eliminar(c.id_categoria);
      await this.datos.recargar('categorias');
      this.alertas.exito('Categoría eliminada.');
    } catch {
      // El interceptor ya mostró el motivo.
    }
  }
}
