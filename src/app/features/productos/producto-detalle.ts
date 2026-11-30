import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { Datos } from '../../core/api/datos';
import { ProductosApi } from '../../core/api/recursos';
import { Alertas } from '../../core/errores/alertas';
import { Confirmacion } from '../../shared/confirmacion';
import { ProductoForm } from './producto-form';
import { StockForm } from './stock-form';
import { StockSede } from './stock-sede';

/** Detalle del producto: sus datos y las sedes donde tiene stock (incluidas las de cantidad 0). */
@Component({
  selector: 'app-producto-detalle',
  imports: [CurrencyPipe],
  template: `
    @if (producto(); as p) {
      <div class="modal-header">
        <h2 class="modal-title h5">{{ p.nombre }}</h2>
        <button type="button" class="btn-close btn-close-white" aria-label="Cerrar" (click)="modal.dismiss()"></button>
      </div>
      <div class="modal-body">
        <div class="row g-3 mb-4">
          <div class="col-sm-4">
            <p class="etiqueta-dato">Precio</p>
            <p class="mb-0 fw-bold">{{ p.precio | currency: 'COP' : 'symbol-narrow' : '1.0-2' }}</p>
          </div>
          <div class="col-sm-4">
            <p class="etiqueta-dato">Categoría</p>
            <p class="mb-0">{{ datos.categoriaPorId().get(p.id_categoria)?.nombre ?? '—' }}</p>
          </div>
          <div class="col-sm-4">
            <p class="etiqueta-dato">Proveedor</p>
            <p class="mb-0">{{ datos.proveedorPorId().get(p.id_proveedor)?.nombre ?? '—' }}</p>
          </div>
          <div class="col-sm-4">
            <p class="etiqueta-dato">Sede de registro</p>
            <p class="mb-0">{{ datos.sedePorId().get(p.id_sede)?.nombre ?? '—' }}</p>
          </div>
          <div class="col-sm-4">
            <p class="etiqueta-dato">Id</p>
            <p class="mb-0">{{ p.id_producto }}</p>
          </div>
        </div>

        <div class="d-flex align-items-center gap-2 mb-2">
          <h3 class="h6 fw-bold mb-0">Sedes con stock</h3>
          <button type="button" class="btn btn-sm btn-primary ms-auto" (click)="agregarASede()">Agregar a una sede</button>
        </div>
        @for (st of stocks(); track st.id_sede) {
          <button type="button" class="sede-stock" (click)="verSede(st.id_sede)">
            <span class="fw-semibold">{{ datos.sedePorId().get(st.id_sede)?.nombre ?? 'Sede ' + st.id_sede }}</span>
            @if (st.cantidad === 0) {
              <span class="badge insignia-arena">Sin unidades</span>
            } @else {
              <span>{{ st.cantidad }} {{ st.cantidad === 1 ? 'unidad' : 'unidades' }}</span>
            }
          </button>
        } @empty {
          <p class="mb-0">El producto no está en ninguna sede todavía.</p>
        }
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-danger me-auto" (click)="eliminar()">Eliminar</button>
        <button type="button" class="btn btn-outline-secondary" (click)="editar()">Editar</button>
      </div>
    } @else {
      <div class="modal-header">
        <h2 class="modal-title h5">Producto</h2>
        <button type="button" class="btn-close btn-close-white" aria-label="Cerrar" (click)="modal.dismiss()"></button>
      </div>
      <div class="modal-body"><p class="mb-0">El producto no existe.</p></div>
    }
  `,
  styles: `
    .sede-stock {
      display: flex;
      width: 100%;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
      padding: 0.65rem 1rem;
      margin-bottom: 0.5rem;
      background: var(--bs-white);
      color: var(--tl-vino);
      text-align: left;
      border: 1px solid var(--tl-malva);
      border-radius: var(--bs-border-radius);
    }
    .sede-stock:hover {
      background: var(--tl-rosa);
    }
    .sede-stock:focus-visible {
      outline: 0;
      box-shadow: 0 0 0 0.25rem var(--bs-focus-ring-color);
    }
  `,
})
export class ProductoDetalle {
  protected readonly modal = inject(NgbActiveModal);
  private readonly modales = inject(NgbModal);
  protected readonly datos = inject(Datos);
  private readonly api = inject(ProductosApi);
  private readonly alertas = inject(Alertas);
  private readonly confirmacion = inject(Confirmacion);

  readonly idProducto = signal(0);

  protected readonly producto = computed(() => this.datos.productoPorId().get(this.idProducto()));
  protected readonly stocks = computed(() =>
    this.datos
      .stock()
      .filter((s) => s.id_producto === this.idProducto())
      .sort((a, b) =>
        (this.datos.sedePorId().get(a.id_sede)?.nombre ?? '').localeCompare(
          this.datos.sedePorId().get(b.id_sede)?.nombre ?? '',
          'es',
        ),
      ),
  );

  protected verSede(idSede: number): void {
    const ref = this.modales.open(StockSede);
    const c = ref.componentInstance as StockSede;
    c.idProducto.set(this.idProducto());
    c.idSede.set(idSede);
  }

  protected agregarASede(): void {
    const ref = this.modales.open(StockForm);
    (ref.componentInstance as StockForm).iniciar(this.idProducto(), null);
  }

  protected editar(): void {
    const ref = this.modales.open(ProductoForm, { size: 'lg' });
    (ref.componentInstance as ProductoForm).iniciar(this.producto() ?? null);
  }

  protected async eliminar(): Promise<void> {
    const p = this.producto();
    if (!p) return;
    const ok = await this.confirmacion.preguntar(
      'Eliminar producto',
      `¿Eliminar "${p.nombre}"? No se puede si tiene ventas o acumulados. Si se elimina, su stock se borra con él.`,
    );
    if (!ok) return;
    try {
      await this.api.eliminar(p.id_producto);
      this.alertas.exito('Producto eliminado.');
      this.modal.close();
      await this.datos.recargar('productos', 'stock');
    } catch {
      // El interceptor ya mostró el motivo.
    }
  }
}
