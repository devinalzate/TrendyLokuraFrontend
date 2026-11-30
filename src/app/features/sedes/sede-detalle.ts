import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { Datos } from '../../core/api/datos';
import { SedesApi } from '../../core/api/recursos';
import { Alertas } from '../../core/errores/alertas';
import { ventasPorSede } from '../../core/calculos/ventas';
import { Confirmacion } from '../../shared/confirmacion';
import { SedeForm } from './sede-form';

/** Pop-up de detalles: administrador, número de ventas y empleados de la sede. */
@Component({
  selector: 'app-sede-detalle',
  templateUrl: './sede-detalle.html',
})
export class SedeDetalle {
  protected readonly modal = inject(NgbActiveModal);
  private readonly modales = inject(NgbModal);
  private readonly datos = inject(Datos);
  private readonly api = inject(SedesApi);
  private readonly alertas = inject(Alertas);
  private readonly confirmacion = inject(Confirmacion);
  private readonly router = inject(Router);

  readonly idSede = signal<number | null>(null);

  protected readonly sede = computed(() => this.datos.sedePorId().get(this.idSede() ?? NaN));
  protected readonly admin = computed(() => {
    const id = this.sede()?.id_admin;
    return id ? this.datos.empleadoPorCedula().get(id) : undefined;
  });
  protected readonly ventas = computed(
    () =>
      ventasPorSede(this.datos.ventas(), this.datos.empleadoPorCedula()).get(this.idSede() ?? NaN) ?? 0,
  );
  protected readonly empleados = computed(() =>
    this.datos
      .empleados()
      .filter((e) => e.id_sede === this.idSede())
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
  );

  protected verEmpleado(cedula: string): void {
    this.modal.close();
    void this.router.navigate(['/empleados'], { queryParams: { cedula } });
  }

  protected editar(): void {
    const ref = this.modales.open(SedeForm);
    (ref.componentInstance as SedeForm).iniciar(this.sede() ?? null);
  }

  protected async eliminar(): Promise<void> {
    const s = this.sede();
    if (!s) return;
    const ok = await this.confirmacion.preguntar(
      'Eliminar sede',
      `¿Eliminar la sede "${s.nombre}"? No se puede si tiene empleados, proveedores, productos o stock.`,
    );
    if (!ok) return;
    try {
      await this.api.eliminar(s.id_sede);
      this.alertas.exito('Sede eliminada.');
      this.modal.close();
      await this.datos.recargar('sedes');
    } catch {
      // El interceptor ya mostró el motivo (por ejemplo, 409 por registros relacionados).
    }
  }
}
