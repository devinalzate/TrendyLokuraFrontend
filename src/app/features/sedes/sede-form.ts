import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { Datos } from '../../core/api/datos';
import { Sede } from '../../core/api/modelos';
import { SedesApi } from '../../core/api/recursos';
import { Alertas } from '../../core/errores/alertas';
import { siguienteId } from '../../core/calculos/ventas';
import { ErrorCampo } from '../../shared/error-campo';
import { entero, idLibre, maximoCaracteres, obligatorio, unico } from '../../shared/validadores';

/** Registrar (id y nombre, sin administrador) o editar (nombre y administrador) una sede. */
@Component({
  selector: 'app-sede-form',
  imports: [ReactiveFormsModule, ErrorCampo],
  templateUrl: './sede-form.html',
})
export class SedeForm {
  protected readonly modal = inject(NgbActiveModal);
  private readonly datos = inject(Datos);
  private readonly api = inject(SedesApi);
  private readonly alertas = inject(Alertas);

  protected readonly sede = signal<Sede | null>(null);
  protected readonly guardando = signal(false);

  protected readonly form = new FormGroup({
    id_sede: new FormControl<number | null>(null, [
      obligatorio,
      entero,
      idLibre(() => this.datos.sedes().map((s) => s.id_sede), 'Ya existe una sede con este id.'),
    ]),
    nombre: new FormControl('', {
      nonNullable: true,
      validators: [
        obligatorio,
        maximoCaracteres(80),
        unico(
          () =>
            this.datos
              .sedes()
              .filter((s) => s.id_sede !== this.sede()?.id_sede)
              .map((s) => s.nombre),
          'Ya existe una sede con este nombre.',
        ),
      ],
    }),
    id_admin: new FormControl<string | null>(null),
  });

  /** Solo empleados de esta sede que no administren otra sede. */
  protected readonly candidatosAdmin = computed(() => {
    const s = this.sede();
    if (!s) return [];
    const adminsDeOtras = new Set(
      this.datos
        .sedes()
        .filter((o) => o.id_sede !== s.id_sede && o.id_admin)
        .map((o) => o.id_admin),
    );
    return this.datos
      .empleados()
      .filter((e) => e.id_sede === s.id_sede && !adminsDeOtras.has(e.cedula))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  });

  iniciar(sede: Sede | null): void {
    this.sede.set(sede);
    if (sede) {
      this.form.controls.id_sede.disable();
      this.form.patchValue({ id_sede: sede.id_sede, nombre: sede.nombre, id_admin: sede.id_admin });
    } else {
      this.form.controls.id_admin.disable();
      this.form.patchValue({ id_sede: siguienteId(this.datos.sedes().map((s) => s.id_sede)) });
    }
  }

  protected async guardar(): Promise<void> {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.guardando()) return;
    this.guardando.set(true);
    const v = this.form.getRawValue();
    const nombre = v.nombre.trim();
    try {
      const s = this.sede();
      if (s) {
        await this.api.actualizar([s.id_sede], { nombre, id_admin: v.id_admin || null });
        this.alertas.exito('Sede actualizada.');
      } else {
        // Se registra sin administrador (orden de registro del contrato).
        await this.api.crear({ id_sede: Number(v.id_sede), nombre, id_admin: null });
        this.alertas.exito('Sede registrada.');
      }
      await this.datos.recargar('sedes');
      this.modal.close(true);
    } catch {
      // El interceptor ya mostró el error del backend.
    } finally {
      this.guardando.set(false);
    }
  }
}
