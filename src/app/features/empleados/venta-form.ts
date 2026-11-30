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
import { Operaciones, Resultado } from '../../core/api/operaciones';
import { Alertas } from '../../core/errores/alertas';
import { claveStock, siguienteId } from '../../core/calculos/ventas';
import { ErrorCampo } from '../../shared/error-campo';
import { cedula, entero, entre, numerico, obligatorio } from '../../shared/validadores';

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
 * Registrar una venta con varias líneas. Cada línea es un POST /api/ventas y descuenta
 * una unidad del stock de la sede del empleado. Si alguna falla, se indica cuál y se puede
 * reintentar con el mismo id_venta.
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
  protected readonly resultados = signal<Resultado[]>([]);
  /** Tras un guardado parcial, el id y el empleado quedan fijos para reintentar. */
  protected readonly bloqueado = signal(false);

  protected readonly lineas = new FormArray<Linea>([], sinRepetidos);

  protected readonly form = new FormGroup({
    id_venta: new FormControl<number | null>(siguienteId(this.datos.ventas().map((v) => v.id_venta)), [
      obligatorio,
      entero,
    ]),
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

  protected readonly idExistente = toSignal(
    this.form.controls.id_venta.valueChanges.pipe(startWith(this.form.controls.id_venta.value)),
    { initialValue: null },
  );
  protected readonly ventaYaExiste = computed(() => {
    const id = Number(this.idExistente());
    return !this.bloqueado() && this.datos.ventas().some((v) => v.id_venta === id);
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
    const resultados: Resultado[] = [];
    const fallidas: number[] = [];
    // Un POST por línea, en orden.
    for (let i = 0; i < v.lineas.length; i++) {
      const l = v.lineas[i];
      const r = await this.operaciones.registrarLinea({
        id_venta: Number(v.id_venta),
        id_producto: Number(l.id_producto),
        id_empleado: v.id_empleado!,
        id_cliente: v.id_cliente.trim(),
        descuento: Number(l.descuento),
      });
      resultados.push(r);
      if (!r.hecho) fallidas.push(i);
    }
    await this.datos.recargar('ventas', 'stock');
    this.guardando.set(false);

    if (resultados.every((r) => r.ok)) {
      this.alertas.exito(
        resultados.length === 1 ? 'Venta registrada.' : `Venta registrada con ${resultados.length} productos.`,
      );
      this.modal.close(true);
      return;
    }
    // Quedan en el formulario solo las líneas que no se guardaron, para reintentarlas.
    for (let i = this.lineas.length - 1; i >= 0; i--) {
      if (!fallidas.includes(i)) this.lineas.removeAt(i);
    }
    this.resultados.set(resultados);
    if (resultados.some((r) => r.hecho)) {
      this.bloqueado.set(true);
      this.form.controls.id_venta.disable();
      this.form.controls.id_empleado.disable();
      this.form.controls.id_cliente.disable();
    }
    if (!this.lineas.length) {
      this.alertas.aviso('La venta se guardó con avisos. Revisa el detalle.');
    }
  }
}
