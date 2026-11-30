import { CurrencyPipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { Datos } from '../../core/api/datos';
import { paginar } from '../../core/calculos/ventas';
import { Paginador } from '../../shared/paginador';
import { Categorias } from './categorias';
import { ProductoDetalle } from './producto-detalle';
import { ProductoForm } from './producto-form';
import { Proveedores } from './proveedores';

@Component({
  selector: 'app-productos',
  imports: [Paginador, CurrencyPipe],
  templateUrl: './productos.html',
  styleUrl: './productos.css',
})
export class Productos {
  protected readonly datos = inject(Datos);
  private readonly modales = inject(NgbModal);
  private readonly router = inject(Router);

  /** Query param `?id=X`: abre el detalle de ese producto. */
  readonly id = input<string | undefined>();

  protected readonly categoriaFiltro = signal<number | null>(null);
  protected readonly pagina = signal(1);

  protected readonly categorias = computed(() =>
    [...this.datos.categorias()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
  );

  protected readonly filtrados = computed(() => {
    const cat = this.categoriaFiltro();
    return this.datos.productos().filter((p) => cat === null || p.id_categoria === cat);
  });

  protected readonly visibles = computed(() => paginar(this.filtrados(), this.pagina()));

  constructor() {
    effect(() => {
      const id = Number(this.id());
      if (!this.id() || !Number.isInteger(id) || !this.datos.cargado()) return;
      untracked(() => this.verDetalles(id, true));
    });
  }

  protected filtrar(cat: number | null): void {
    this.categoriaFiltro.set(cat);
    this.pagina.set(1);
  }

  protected verDetalles(id: number, desdeRuta = false): void {
    const ref = this.modales.open(ProductoDetalle, { size: 'lg', scrollable: true });
    (ref.componentInstance as ProductoDetalle).idProducto.set(id);
    if (desdeRuta) {
      const limpiar = () =>
        void this.router.navigate([], { queryParams: { id: null }, queryParamsHandling: 'merge', replaceUrl: true });
      ref.result.then(limpiar, limpiar);
    }
  }

  protected crear(): void {
    const ref = this.modales.open(ProductoForm, { size: 'lg' });
    (ref.componentInstance as ProductoForm).iniciar(null);
  }

  protected abrirCategorias(): void {
    this.modales.open(Categorias, { size: 'lg', scrollable: true });
  }

  protected abrirProveedores(): void {
    this.modales.open(Proveedores, { size: 'lg', scrollable: true });
  }
}
