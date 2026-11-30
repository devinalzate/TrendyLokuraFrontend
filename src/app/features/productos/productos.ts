import { CurrencyPipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { Datos } from '../../core/api/datos';
import { ProductosApi } from '../../core/api/recursos';
import { paginar } from '../../core/calculos/ventas';
import { Paginador } from '../../shared/paginador';
import { Categorias } from './categorias';
import { ProductoDetalle } from './producto-detalle';
import { ProductoForm } from './producto-form';
import { Proveedores } from './proveedores';

/**
 * Consultas del backend (contrato v3, sección 7.1) que se combinan con el filtro por categoría:
 * - `sin-ventas`: GET /api/productos/sin-ventas.
 * - `sobre-promedio`: GET /api/productos/sobre-promedio-categoria.
 */
export type Consulta = 'todos' | 'sin-ventas' | 'sobre-promedio';

@Component({
  selector: 'app-productos',
  imports: [Paginador, CurrencyPipe],
  templateUrl: './productos.html',
  styleUrl: './productos.css',
})
export class Productos {
  protected readonly datos = inject(Datos);
  private readonly api = inject(ProductosApi);
  private readonly modales = inject(NgbModal);
  private readonly router = inject(Router);

  /** Query param `?id=X`: abre el detalle de ese producto. */
  readonly id = input<string | undefined>();

  protected readonly categoriaFiltro = signal<number | null>(null);
  protected readonly consulta = signal<Consulta>('todos');
  protected readonly pagina = signal(1);

  /** Ids que devolvió la consulta del backend; null mientras carga o si falló. */
  protected readonly idsConsulta = signal<Set<number> | null>(null);
  protected readonly consultando = signal(false);
  protected readonly consultaFallida = signal(false);

  protected readonly consultas: { valor: Consulta; texto: string }[] = [
    { valor: 'todos', texto: 'Todos' },
    { valor: 'sin-ventas', texto: 'Sin ventas' },
    { valor: 'sobre-promedio', texto: 'Precio sobre el promedio de su categoría' },
  ];

  protected readonly categorias = computed(() =>
    [...this.datos.categorias()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
  );

  protected readonly filtrados = computed(() => {
    const cat = this.categoriaFiltro();
    const ids = this.consulta() === 'todos' ? null : this.idsConsulta();
    if (this.consulta() !== 'todos' && !ids) return [];
    return this.datos
      .productos()
      .filter((p) => (cat === null || p.id_categoria === cat) && (!ids || ids.has(p.id_producto)));
  });

  protected readonly visibles = computed(() => paginar(this.filtrados(), this.pagina()));

  /** Cuenta las consultas para descartar respuestas viejas si el usuario cambia rápido. */
  private turno = 0;

  constructor() {
    effect(() => {
      const id = Number(this.id());
      if (!this.id() || !Number.isInteger(id) || !this.datos.cargado()) return;
      untracked(() => this.verDetalles(id, true));
    });

    // Vuelve a pedir la consulta al elegirla y cada vez que cambian los productos o las ventas.
    effect(() => {
      const consulta = this.consulta();
      this.datos.productos();
      this.datos.ventas();
      if (consulta === 'todos') return;
      untracked(() => void this.cargarConsulta(consulta));
    });
  }

  private async cargarConsulta(consulta: Exclude<Consulta, 'todos'>): Promise<void> {
    const turno = ++this.turno;
    this.consultando.set(true);
    this.consultaFallida.set(false);
    try {
      const productos =
        consulta === 'sin-ventas' ? await this.api.sinVentas() : await this.api.sobrePromedioCategoria();
      if (turno !== this.turno) return;
      this.idsConsulta.set(new Set(productos.map((p) => p.id_producto)));
    } catch {
      // El interceptor ya mostró el error del backend.
      if (turno !== this.turno) return;
      this.idsConsulta.set(null);
      this.consultaFallida.set(true);
    } finally {
      if (turno === this.turno) this.consultando.set(false);
    }
  }

  protected filtrar(cat: number | null): void {
    this.categoriaFiltro.set(cat);
    this.pagina.set(1);
  }

  protected elegirConsulta(consulta: Consulta): void {
    if (consulta === this.consulta()) return;
    this.turno++;
    this.idsConsulta.set(null);
    this.consultando.set(false);
    this.consultaFallida.set(false);
    this.consulta.set(consulta);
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
