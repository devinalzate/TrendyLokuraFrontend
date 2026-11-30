import { Component, computed, inject, signal } from '@angular/core';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { Datos } from '../../core/api/datos';
import { StockApi } from '../../core/api/recursos';
import { Alertas } from '../../core/errores/alertas';
import { claveStock, empleadoTopProductoEnSede, ventasProductoEnSede } from '../../core/calculos/ventas';
import { Confirmacion } from '../../shared/confirmacion';
import { StockForm } from './stock-form';

/** Pop-up por sede: stock, punto de recompra, ventas del producto en la sede y su mejor vendedor. */
@Component({
  selector: 'app-stock-sede',
  template: `
    @if (stock(); as st) {
      <div class="modal-header">
        <h2 class="modal-title h5">{{ sede()?.nombre ?? 'Sede ' + st.id_sede }}</h2>
        <button type="button" class="btn-close btn-close-white" aria-label="Cerrar" (click)="modal.dismiss()"></button>
      </div>
      <div class="modal-body">
        <p class="texto-ayuda">{{ producto()?.nombre }}</p>
        <div class="row g-3">
          <div class="col-6">
            <p class="etiqueta-dato">Stock</p>
            <p class="mb-0 fw-bold">
              {{ st.cantidad }}
              @if (st.cantidad === 0) {
                <span class="badge insignia-arena ms-1">Sin unidades</span>
              }
            </p>
          </div>
          <div class="col-6">
            <p class="etiqueta-dato">Punto de recompra</p>
            <p class="mb-0">{{ st.pto_recompra }}</p>
          </div>
          <div class="col-6">
            <p class="etiqueta-dato">Ventas en esta sede</p>
            <p class="mb-0 fw-bold">{{ ventas().length }}</p>
          </div>
          <div class="col-6">
            <p class="etiqueta-dato">Empleado que más lo vende</p>
            <p class="mb-0">{{ top()?.item?.nombre ?? 'Sin ventas' }}</p>
          </div>
        </div>
        @if (ventas().length) {
          <p class="texto-ayuda mt-3 mb-0">
            Tiene ventas en esta sede, así que no se puede quitar de ella. Si ya no se vende, deja la cantidad en 0.
          </p>
        }
      </div>
      <div class="modal-footer">
        <button
          type="button"
          class="btn btn-danger me-auto"
          [disabled]="ventas().length > 0"
          [attr.title]="ventas().length ? 'Tiene ventas en esta sede: deja la cantidad en 0' : null"
          (click)="quitar()"
        >
          Quitar de la sede
        </button>
        <button type="button" class="btn btn-primary" (click)="editar()">Editar stock</button>
      </div>
    } @else {
      <div class="modal-header">
        <h2 class="modal-title h5">Stock</h2>
        <button type="button" class="btn-close btn-close-white" aria-label="Cerrar" (click)="modal.dismiss()"></button>
      </div>
      <div class="modal-body"><p class="mb-0">El producto ya no está en esta sede.</p></div>
    }
  `,
})
export class StockSede {
  protected readonly modal = inject(NgbActiveModal);
  private readonly modales = inject(NgbModal);
  private readonly datos = inject(Datos);
  private readonly api = inject(StockApi);
  private readonly alertas = inject(Alertas);
  private readonly confirmacion = inject(Confirmacion);

  readonly idProducto = signal(0);
  readonly idSede = signal(0);

  protected readonly stock = computed(() =>
    this.datos.stockPorClave().get(claveStock(this.idProducto(), this.idSede())),
  );
  protected readonly sede = computed(() => this.datos.sedePorId().get(this.idSede()));
  protected readonly producto = computed(() => this.datos.productoPorId().get(this.idProducto()));
  protected readonly ventas = computed(() =>
    ventasProductoEnSede(this.datos.ventas(), this.datos.empleadoPorCedula(), this.idProducto(), this.idSede()),
  );
  protected readonly top = computed(() =>
    empleadoTopProductoEnSede(this.datos.ventas(), this.datos.empleadoPorCedula(), this.idProducto(), this.idSede()),
  );

  protected editar(): void {
    const ref = this.modales.open(StockForm);
    (ref.componentInstance as StockForm).iniciar(this.idProducto(), this.stock() ?? null);
  }

  /** Solo si no hay ventas del producto hechas por empleados de esta sede. */
  protected async quitar(): Promise<void> {
    if (this.ventas().length) return;
    const ok = await this.confirmacion.preguntar(
      'Quitar de la sede',
      `¿Quitar "${this.producto()?.nombre}" de la sede ${this.sede()?.nombre}? Se borra su fila de stock.`,
      'Quitar',
    );
    if (!ok) return;
    try {
      await this.api.eliminar(this.idProducto(), this.idSede());
      await this.datos.recargar('stock');
      this.alertas.exito('Producto quitado de la sede.');
      this.modal.close();
    } catch {
      // El interceptor ya mostró el error.
    }
  }
}
