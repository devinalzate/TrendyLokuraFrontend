import { Component, inject, signal } from '@angular/core';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { Datos } from '../../core/api/datos';
import { Venta } from '../../core/api/modelos';
import { VentasApi } from '../../core/api/recursos';
import { Alertas } from '../../core/errores/alertas';
import { ErrorCampo } from '../../shared/error-campo';
import { cedula, entre, numerico, obligatorio } from '../../shared/validadores';

/**
 * Editar una venta: la cédula del cliente (se aplica a todas sus líneas) y el descuento
 * de cada línea. El empleado no se cambia, para no romper la regla de la sede.
 */
@Component({
  selector: 'app-venta-editar',
  imports: [ReactiveFormsModule, ErrorCampo],
  templateUrl: './venta-editar.html',
})
export class VentaEditar {
  protected readonly modal = inject(NgbActiveModal);
  protected readonly datos = inject(Datos);
  private readonly api = inject(VentasApi);
  private readonly alertas = inject(Alertas);

  protected readonly idVenta = signal(0);
  protected readonly lineasVenta = signal<Venta[]>([]);
  protected readonly guardando = signal(false);

  protected readonly descuentos = new FormArray<FormControl<number | null>>([]);
  protected readonly form = new FormGroup({
    id_cliente: new FormControl('', { nonNullable: true, validators: [obligatorio, cedula] }),
    descuentos: this.descuentos,
  });

  iniciar(lineas: Venta[]): void {
    this.idVenta.set(lineas[0]?.id_venta ?? 0);
    this.lineasVenta.set(lineas);
    this.form.controls.id_cliente.setValue(lineas[0]?.id_cliente ?? '');
    for (const l of lineas) {
      this.descuentos.push(new FormControl<number | null>(l.descuento, [obligatorio, entre(0, 99.99), numerico(5, 2)]));
    }
  }

  protected nombreProducto(id: number): string {
    return this.datos.productoPorId().get(id)?.nombre ?? `Producto ${id}`;
  }

  protected async guardar(): Promise<void> {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.guardando()) return;
    this.guardando.set(true);
    const v = this.form.getRawValue();
    const fallidas: string[] = [];
    // PUT completo de cada línea (id_empleado, id_cliente, descuento).
    const lineas = this.lineasVenta();
    for (let i = 0; i < lineas.length; i++) {
      const l = lineas[i];
      try {
        await this.api.actualizar([l.id_venta, l.id_producto], {
          id_empleado: l.id_empleado,
          id_cliente: v.id_cliente.trim(),
          descuento: Number(v.descuentos[i]),
        });
      } catch {
        fallidas.push(this.nombreProducto(l.id_producto));
      }
    }
    await this.datos.recargar('ventas');
    this.guardando.set(false);
    if (fallidas.length) {
      this.alertas.aviso(`No se actualizaron estas líneas: ${fallidas.join(', ')}. Las demás sí.`);
      return;
    }
    this.alertas.exito('Venta actualizada.');
    this.modal.close(true);
  }
}
