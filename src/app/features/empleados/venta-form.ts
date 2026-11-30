import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormArray,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
} from '@angular/forms';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { startWith } from 'rxjs';
import { Datos } from '../../core/api/datos';
import { Operaciones } from '../../core/api/operaciones';
import { Alertas } from '../../core/errores/alertas';
import { claveStock } from '../../core/calculos/ventas';
import { ErrorCampo } from '../../shared/error-campo';
import { cedula, entre, numerico, obligatorio } from '../../shared/validadores';

type Linea = FormGroup<{
  id_producto: FormControl<number | null>;
  descuento: FormControl<number | null>;
}>;

/** Un producto no puede repetirse en la misma venta (pk_venta). */
function sinRepetidos(c: AbstractControl): ValidationErrors | null {
  const ids = (c as FormArray<Linea>).controls
    .map((l) => l.controls.id_producto.value)
    .filter((v) => v !== null);
  return new Set(ids).size !== ids.length
    ? { mensaje: 'Un producto no puede repetirse en la misma venta.' }
    : null;
}

/**
 * Registrar una venta con varias líneas (contrato v3). Se envía en un solo POST: el backend
 * asigna `id_venta`, descuenta una unidad de stock por línea en la sede del empleado y guarda
 * todo o nada. Si falla, el formulario queda igual para corregir y reintentar.
 */
@Component({
  selector: 'app-venta-form',
  imports: [ReactiveFormsModule, ErrorCampo],
  templateUrl: './venta-form.html',
})
export class VentaForm {
  protected readonly modal = inject(NgbActiveModal);
  protected readonly datos = inject(Datos);
  private readonly operaciones = inject(Operaciones);
  private readonly alertas = inject(Alertas);

  protected readonly guardando = signal(false);

  protected readonly lineas = new FormArray<Linea>([], sinRepetidos);

  protected readonly form = new FormGroup({
    id_empleado: new FormControl<string | null>(null, [obligatorio]),
    id_cliente: new FormControl('', { nonNullable: true, validators: [obligatorio, cedula] }),
    lineas: this.lineas,
  });

  private readonly empleadoElegido = toSignal(
    this.form.controls.id_empleado.valueChanges.pipe(startWith(this.form.controls.id_empleado.value)),
    { initialValue: null },
  );

  protected readonly empleadosOrdenados = computed(() =>
    [...this.datos.empleados()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
  );

  protected readonly sedeEmpleado = computed(() => {
    const ced = this.empleadoElegido();
    const e = ced ? this.datos.empleadoPorCedula().get(ced) : undefined;
    return e ? this.datos.sedePorId().get(e.id_sede) : undefined;
  });

  /** Solo productos con stock en la sede del empleado; los de cantidad 0 no se pueden elegir. */
  protected readonly productosDisponibles = computed(() => {
    const sede = this.sedeEmpleado();
    if (!sede) return [];
    return this.datos
      .productos()
      .map((p) => ({
        producto: p,
        stock: this.datos.stockPorClave().get(claveStock(p.id_producto, sede.id_sede)),
      }))
      .filter((x) => x.stock !== undefined)
      .sort((a, b) => a.producto.nombre.localeCompare(b.producto.nombre, 'es'));
  });

  constructor() {
    this.agregarLinea();
  }

  iniciar(cedulaEmpleado: string | null): void {
    if (cedulaEmpleado) this.form.controls.id_empleado.setValue(cedulaEmpleado);
  }

  protected agregarLinea(): void {
    this.lineas.push(
      new FormGroup({
        id_producto: new FormControl<number | null>(null, [obligatorio]),
        descuento: new FormControl<number | null>(0, [obligatorio, entre(0, 99.99), numerico(5, 2)]),
      }),
    );
  }

  protected quitarLinea(i: number): void {
    if (this.lineas.length > 1) this.lineas.removeAt(i);
  }

  /** Al cambiar de empleado, las líneas elegidas pueden dejar de ser válidas. */
  protected alCambiarEmpleado(): void {
    for (const l of this.lineas.controls) l.controls.id_producto.setValue(null);
  }

  protected async guardar(): Promise<void> {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.guardando()) return;
    this.guardando.set(true);
    const v = this.form.getRawValue();
    try {
      const r = await this.operaciones.registrarVenta({
        id_empleado: v.id_empleado!,
        id_cliente: v.id_cliente.trim(),
        lineas: v.lineas.map((l) => ({ id_producto: Number(l.id_producto), descuento: Number(l.descuento) })),
      });
      if (r.ok) {
        this.alertas.exito(r.detalle);
        this.modal.close(true);
      } else {
        // No se guardó nada; el formulario queda igual para corregir y reintentar.
        this.alertas.aviso(r.detalle);
      }
    } finally {
      this.guardando.set(false);
    }
  }
}
