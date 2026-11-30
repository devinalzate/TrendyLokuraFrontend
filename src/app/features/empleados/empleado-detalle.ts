import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { Datos } from '../../core/api/datos';
import { Venta } from '../../core/api/modelos';
import { Operaciones } from '../../core/api/operaciones';
import { ComisionesApi, EmpleadosApi, VentasPorEmpleadoApi } from '../../core/api/recursos';
import { Alertas } from '../../core/errores/alertas';
import { agruparPorVenta, esVentaValida } from '../../core/calculos/ventas';
import { Confirmacion } from '../../shared/confirmacion';
import { Inicial } from '../../shared/inicial';
import { AcumuladoForm } from './acumulado-form';
import { ComisionForm } from './comision-form';
import { EmpleadoForm } from './empleado-form';
import { VentaEditar } from './venta-editar';
import { VentaForm } from './venta-form';

/** Pop-up de detalles del empleado: datos, ventas, acumulado y comisión. */
@Component({
  selector: 'app-empleado-detalle',
  imports: [Inicial, CurrencyPipe],
  templateUrl: './empleado-detalle.html',
  styles: `
    .bloque {
      border-top: 1px solid var(--tl-arena);
      padding: 1rem 0;
    }
    .venta {
      border: 1px solid var(--tl-malva);
      border-radius: var(--bs-border-radius);
      padding: 0.75rem 1rem;
      margin-bottom: 0.75rem;
    }
    .linea {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.5rem 1rem;
      padding: 0.35rem 0;
      border-top: 1px dashed var(--tl-arena);
    }
  `,
})
export class EmpleadoDetalle {
  protected readonly modal = inject(NgbActiveModal);
  private readonly modales = inject(NgbModal);
  protected readonly datos = inject(Datos);
  private readonly empleadosApi = inject(EmpleadosApi);
  private readonly acumuladosApi = inject(VentasPorEmpleadoApi);
  private readonly comisionesApi = inject(ComisionesApi);
  private readonly operaciones = inject(Operaciones);
  private readonly alertas = inject(Alertas);
  private readonly confirmacion = inject(Confirmacion);

  readonly cedula = signal('');

  protected readonly empleado = computed(() => this.datos.empleadoPorCedula().get(this.cedula()));
  protected readonly sede = computed(() => {
    const e = this.empleado();
    return e ? this.datos.sedePorId().get(e.id_sede) : undefined;
  });
  protected readonly sedeAdministrada = computed(() =>
    this.datos.sedes().find((s) => s.id_admin === this.cedula()),
  );
  protected readonly ventasEmpleado = computed(() =>
    this.datos.ventas().filter((v) => v.id_empleado === this.cedula()),
  );
  protected readonly grupos = computed(() => agruparPorVenta(this.ventasEmpleado()));
  protected readonly acumulado = computed(() =>
    this.datos.ventasPorEmpleado().find((a) => a.id_empleado === this.cedula()),
  );
  protected readonly comision = computed(() =>
    this.datos.comisiones().find((c) => c.id_empleado === this.cedula()),
  );

  /** Motivo por el que no se puede registrar comisión, o null si se puede. */
  protected readonly motivoSinComision = computed(() => {
    if (this.comision()) return 'El empleado ya tiene una comisión (máximo una).';
    if (!this.acumulado()) return 'Primero registra el acumulado del empleado.';
    if (!this.ventasEmpleado().length) return 'El empleado no tiene ventas.';
    return null;
  });

  protected nombreProducto(id: number): string {
    return this.datos.productoPorId().get(id)?.nombre ?? `Producto ${id}`;
  }

  protected esValida(v: Venta): boolean {
    return esVentaValida(v, this.datos.empleadoPorCedula(), this.datos.stockPorClave());
  }

  // --- Empleado ---
  protected editar(): void {
    const ref = this.modales.open(EmpleadoForm);
    (ref.componentInstance as EmpleadoForm).iniciar(this.empleado() ?? null);
  }

  protected async eliminar(): Promise<void> {
    const e = this.empleado();
    if (!e) return;
    const extra = this.sedeAdministrada() ? ` La sede ${this.sedeAdministrada()!.nombre} quedará sin administrador.` : '';
    const ok = await this.confirmacion.preguntar(
      'Eliminar empleado',
      `¿Eliminar a ${e.nombre}? No se puede si tiene ventas o acumulado.${extra}`,
    );
    if (!ok) return;
    try {
      await this.empleadosApi.eliminar(e.cedula);
      this.alertas.exito('Empleado eliminado.');
      this.modal.close();
      await this.datos.recargar('empleados', 'sedes');
    } catch {
      // El interceptor ya mostró el motivo.
    }
  }

  // --- Ventas ---
  protected registrarVenta(): void {
    const ref = this.modales.open(VentaForm, { size: 'lg' });
    (ref.componentInstance as VentaForm).iniciar(this.cedula());
  }

  protected editarVenta(lineas: Venta[]): void {
    const ref = this.modales.open(VentaEditar);
    (ref.componentInstance as VentaEditar).iniciar(lineas);
  }

  protected async eliminarLinea(v: Venta): Promise<void> {
    const ok = await this.confirmacion.preguntar(
      'Eliminar línea de venta',
      `¿Eliminar "${this.nombreProducto(v.id_producto)}" de la venta #${v.id_venta}? La unidad vuelve al stock de la sede.`,
    );
    if (!ok) return;
    const r = await this.operaciones.eliminarLinea(v);
    await this.datos.recargar('ventas', 'stock');
    if (r.ok) this.alertas.exito(r.detalle);
    else if (r.hecho) this.alertas.aviso(r.detalle);
  }

  protected async eliminarVenta(idVenta: number, lineas: Venta[]): Promise<void> {
    const ok = await this.confirmacion.preguntar(
      'Eliminar venta',
      `¿Eliminar la venta #${idVenta} completa (${lineas.length} ${lineas.length === 1 ? 'producto' : 'productos'})? Las unidades vuelven al stock.`,
    );
    if (!ok) return;
    const resultados = [];
    for (const l of lineas) resultados.push(await this.operaciones.eliminarLinea(l));
    await this.datos.recargar('ventas', 'stock');
    if (resultados.every((r) => r.ok)) this.alertas.exito(`Venta #${idVenta} eliminada.`);
    else this.alertas.aviso(resultados.filter((r) => !r.ok).map((r) => r.detalle).join(' '));
  }

  // --- Acumulado ---
  protected gestionarAcumulado(): void {
    const ref = this.modales.open(AcumuladoForm);
    (ref.componentInstance as AcumuladoForm).iniciar(this.cedula(), this.acumulado() ?? null);
  }

  protected async eliminarAcumulado(): Promise<void> {
    const ok = await this.confirmacion.preguntar(
      'Eliminar acumulado',
      '¿Eliminar el acumulado del empleado? No se puede si tiene comisión.',
    );
    if (!ok) return;
    try {
      await this.acumuladosApi.eliminar(this.cedula());
      await this.datos.recargar('ventasPorEmpleado');
      this.alertas.exito('Acumulado eliminado.');
    } catch {
      // El interceptor ya mostró el motivo.
    }
  }

  // --- Comisión ---
  protected gestionarComision(): void {
    const ref = this.modales.open(ComisionForm);
    (ref.componentInstance as ComisionForm).iniciar(this.cedula(), this.comision() ?? null);
  }

  protected async eliminarComision(): Promise<void> {
    const c = this.comision();
    if (!c) return;
    const ok = await this.confirmacion.preguntar(
      'Eliminar comisión',
      '¿Eliminar la comisión? No se borran la venta ni el acumulado.',
    );
    if (!ok) return;
    try {
      await this.comisionesApi.eliminar(c.id_comision);
      await this.datos.recargar('comisiones');
      this.alertas.exito('Comisión eliminada.');
    } catch {
      // El interceptor ya mostró el motivo.
    }
  }
}
