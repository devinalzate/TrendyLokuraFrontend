import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { Datos } from '../../core/api/datos';
import { normalizar, paginar, ventasPorEmpleado } from '../../core/calculos/ventas';
import { Inicial } from '../../shared/inicial';
import { Paginador } from '../../shared/paginador';
import { EmpleadoDetalle } from './empleado-detalle';
import { EmpleadoForm } from './empleado-form';
import { VentaForm } from './venta-form';

@Component({
  selector: 'app-empleados',
  imports: [Inicial, Paginador],
  templateUrl: './empleados.html',
  styleUrl: './empleados.css',
})
export class Empleados {
  protected readonly datos = inject(Datos);
  private readonly modales = inject(NgbModal);
  private readonly router = inject(Router);

  /** Query param `?cedula=X`: abre el pop-up de ese empleado. */
  readonly cedula = input<string | undefined>();

  protected readonly busqueda = signal('');
  protected readonly sedeFiltro = signal<number | null>(null);
  protected readonly ventasMin = signal<number | null>(null);
  protected readonly ventasMax = signal<number | null>(null);
  protected readonly pagina = signal(1);

  protected readonly conteoVentas = computed(() => ventasPorEmpleado(this.datos.ventas()));

  protected readonly sedesOrdenadas = computed(() =>
    [...this.datos.sedes()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
  );

  /** Búsqueda por nombre o cédula (coincidencia parcial) y filtros por sede y rango de ventas. */
  protected readonly filtrados = computed(() => {
    const q = normalizar(this.busqueda());
    const sede = this.sedeFiltro();
    const min = this.ventasMin();
    const max = this.ventasMax();
    const conteo = this.conteoVentas();
    return this.datos
      .empleados()
      .filter((e) => {
        if (q && !normalizar(e.nombre).includes(q) && !e.cedula.includes(q)) return false;
        if (sede !== null && e.id_sede !== sede) return false;
        const n = conteo.get(e.cedula) ?? 0;
        if (min !== null && n < min) return false;
        if (max !== null && n > max) return false;
        return true;
      })
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  });

  protected readonly visibles = computed(() => paginar(this.filtrados(), this.pagina()));

  constructor() {
    // Abre el pop-up pedido por la ruta cuando los datos ya están cargados.
    effect(() => {
      const ced = this.cedula();
      if (!ced || !this.datos.cargado()) return;
      untracked(() => this.verDetalles(ced, true));
    });
  }

  private numeroONulo(valor: string): number | null {
    return valor === '' || Number.isNaN(Number(valor)) ? null : Number(valor);
  }

  // Cada filtro vuelve a la primera página.
  protected alBuscar(valor: string): void {
    this.busqueda.set(valor);
    this.pagina.set(1);
  }

  protected alFiltrarSede(valor: string): void {
    this.sedeFiltro.set(this.numeroONulo(valor));
    this.pagina.set(1);
  }

  protected alCambiarMin(valor: string): void {
    this.ventasMin.set(this.numeroONulo(valor));
    this.pagina.set(1);
  }

  protected alCambiarMax(valor: string): void {
    this.ventasMax.set(this.numeroONulo(valor));
    this.pagina.set(1);
  }

  protected limpiarFiltros(): void {
    this.busqueda.set('');
    this.sedeFiltro.set(null);
    this.ventasMin.set(null);
    this.ventasMax.set(null);
    this.pagina.set(1);
  }

  protected verDetalles(cedula: string, desdeRuta = false): void {
    const ref = this.modales.open(EmpleadoDetalle, { size: 'lg', scrollable: true });
    (ref.componentInstance as EmpleadoDetalle).cedula.set(cedula);
    if (desdeRuta) {
      // Al cerrarlo se limpia el parámetro, para poder volver a abrirlo desde otro enlace.
      const limpiar = () =>
        void this.router.navigate([], { queryParams: { cedula: null }, queryParamsHandling: 'merge', replaceUrl: true });
      ref.result.then(limpiar, limpiar);
    }
  }

  protected registrar(): void {
    const ref = this.modales.open(EmpleadoForm);
    (ref.componentInstance as EmpleadoForm).iniciar(null);
  }

  protected registrarVenta(): void {
    const ref = this.modales.open(VentaForm, { size: 'lg' });
    (ref.componentInstance as VentaForm).iniciar(null);
  }
}
