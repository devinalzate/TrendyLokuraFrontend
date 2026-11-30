import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { Datos } from '../../core/api/datos';
import { Empleado } from '../../core/api/modelos';
import { Operaciones } from '../../core/api/operaciones';
import { EmpleadosApi } from '../../core/api/recursos';
import { Alertas } from '../../core/errores/alertas';
import { ErrorCampo } from '../../shared/error-campo';
import {
  cedula,
  correo,
  idLibre,
  maximoCaracteres,
  mayorQue,
  numerico,
  obligatorio,
  unico,
} from '../../shared/validadores';

/** Registrar o editar un empleado. La cédula no se edita. */
@Component({
  selector: 'app-empleado-form',
  imports: [ReactiveFormsModule, ErrorCampo],
  templateUrl: './empleado-form.html',
})
export class EmpleadoForm {
  protected readonly modal = inject(NgbActiveModal);
  protected readonly datos = inject(Datos);
  private readonly api = inject(EmpleadosApi);
  private readonly operaciones = inject(Operaciones);
  private readonly alertas = inject(Alertas);

  protected readonly empleado = signal<Empleado | null>(null);
  protected readonly guardando = signal(false);

  protected readonly form = new FormGroup({
    cedula: new FormControl('', {
      nonNullable: true,
      validators: [
        obligatorio,
        cedula,
        idLibre(() => this.datos.empleados().map((e) => e.cedula), 'Ya existe un empleado con esta cédula.'),
      ],
    }),
    nombre: new FormControl('', { nonNullable: true, validators: [obligatorio, maximoCaracteres(100)] }),
    correo: new FormControl('', {
      nonNullable: true,
      validators: [
        obligatorio,
        correo,
        maximoCaracteres(120),
        unico(
          () =>
            this.datos
              .empleados()
              .filter((e) => e.cedula !== this.empleado()?.cedula)
              .map((e) => e.correo),
          'Ya existe un empleado con este correo.',
        ),
      ],
    }),
    sueldo: new FormControl<number | null>(null, [obligatorio, mayorQue(0), numerico(12, 2)]),
    id_sede: new FormControl<number | null>(null, [obligatorio]),
  });

  private readonly sedeElegida = toSignal(this.form.controls.id_sede.valueChanges, {
    initialValue: null,
  });

  protected readonly sedesOrdenadas = computed(() =>
    [...this.datos.sedes()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
  );

  /** Sede que administra el empleado (si es administrador). */
  protected readonly sedeAdministrada = computed(() => {
    const e = this.empleado();
    return e ? this.datos.sedes().find((s) => s.id_admin === e.cedula) : undefined;
  });

  /** Aviso: si un administrador cambia de sede, su sede anterior queda sin administrador. */
  protected readonly avisoCambioSede = computed(() => {
    const e = this.empleado();
    const admin = this.sedeAdministrada();
    const nueva = this.sedeElegida();
    return !!e && !!admin && nueva !== null && Number(nueva) !== e.id_sede;
  });

  iniciar(empleado: Empleado | null): void {
    this.empleado.set(empleado);
    if (empleado) {
      this.form.controls.cedula.disable();
      this.form.patchValue(empleado);
    }
  }

  protected async guardar(): Promise<void> {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.guardando()) return;
    this.guardando.set(true);
    const v = this.form.getRawValue();
    const cambios = {
      nombre: v.nombre.trim(),
      correo: v.correo.trim(),
      sueldo: Number(v.sueldo),
      id_sede: Number(v.id_sede),
    };
    try {
      const e = this.empleado();
      if (e) {
        const r = await this.operaciones.actualizarEmpleado(e.cedula, cambios);
        await this.datos.recargar('empleados', 'sedes');
        if (!r.ok) {
          this.alertas.aviso(r.detalle);
          return;
        }
        this.alertas.exito(r.detalle);
      } else {
        await this.api.crear({ cedula: v.cedula.trim(), ...cambios });
        await this.datos.recargar('empleados');
        this.alertas.exito('Empleado registrado.');
      }
      this.modal.close(true);
    } catch {
      // El interceptor ya mostró el error del backend.
    } finally {
      this.guardando.set(false);
    }
  }
}
