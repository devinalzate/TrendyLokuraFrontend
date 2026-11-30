import { computed, inject, Injectable, signal, WritableSignal } from '@angular/core';
import {
  CategoriasApi,
  ComisionesApi,
  EmpleadosApi,
  ProductosApi,
  ProveedoresApi,
  SedesApi,
  StockApi,
  VentasApi,
  VentasPorEmpleadoApi,
} from './recursos';
import {
  Categoria,
  Comision,
  Empleado,
  Producto,
  Proveedor,
  Sede,
  Stock,
  Venta,
  VentaPorEmpleado,
} from './modelos';
import { claveStock } from '../calculos/ventas';

export type Coleccion =
  | 'sedes'
  | 'empleados'
  | 'proveedores'
  | 'categorias'
  | 'productos'
  | 'stock'
  | 'ventas'
  | 'ventasPorEmpleado'
  | 'comisiones';

const TODAS: Coleccion[] = [
  'sedes',
  'empleados',
  'proveedores',
  'categorias',
  'productos',
  'stock',
  'ventas',
  'ventasPorEmpleado',
  'comisiones',
];

/**
 * Colecciones completas del backend en memoria.
 * El backend no tiene reportes ni paginación: el front pide todo y calcula.
 * Después de cada escritura se recargan las colecciones afectadas (sin caché).
 */
@Injectable({ providedIn: 'root' })
export class Datos {
  private readonly api = {
    sedes: inject(SedesApi),
    empleados: inject(EmpleadosApi),
    proveedores: inject(ProveedoresApi),
    categorias: inject(CategoriasApi),
    productos: inject(ProductosApi),
    stock: inject(StockApi),
    ventas: inject(VentasApi),
    ventasPorEmpleado: inject(VentasPorEmpleadoApi),
    comisiones: inject(ComisionesApi),
  };

  readonly sedes = signal<Sede[]>([]);
  readonly empleados = signal<Empleado[]>([]);
  readonly proveedores = signal<Proveedor[]>([]);
  readonly categorias = signal<Categoria[]>([]);
  readonly productos = signal<Producto[]>([]);
  readonly stock = signal<Stock[]>([]);
  readonly ventas = signal<Venta[]>([]);
  readonly ventasPorEmpleado = signal<VentaPorEmpleado[]>([]);
  readonly comisiones = signal<Comision[]>([]);

  /** true cuando la primera carga completa terminó (con o sin errores). */
  readonly cargado = signal(false);
  readonly cargando = signal(false);

  // Índices para búsquedas rápidas.
  readonly sedePorId = computed(() => new Map(this.sedes().map((s) => [s.id_sede, s])));
  readonly empleadoPorCedula = computed(
    () => new Map(this.empleados().map((e) => [e.cedula, e])),
  );
  readonly proveedorPorId = computed(
    () => new Map(this.proveedores().map((p) => [p.id_proveedor, p])),
  );
  readonly categoriaPorId = computed(
    () => new Map(this.categorias().map((c) => [c.id_categoria, c])),
  );
  readonly productoPorId = computed(
    () => new Map(this.productos().map((p) => [p.id_producto, p])),
  );
  readonly stockPorClave = computed(
    () => new Map(this.stock().map((s) => [claveStock(s.id_producto, s.id_sede), s])),
  );

  /** Recarga las colecciones indicadas, o todas si no se indica ninguna. */
  async recargar(...colecciones: Coleccion[]): Promise<void> {
    const lista = colecciones.length ? colecciones : TODAS;
    this.cargando.set(true);
    try {
      await Promise.all(lista.map((c) => this.cargar(c)));
    } finally {
      this.cargando.set(false);
      this.cargado.set(true);
    }
  }

  private async cargar(c: Coleccion): Promise<void> {
    try {
      const filas: unknown[] = await this.api[c].listar();
      // Cada señal guarda las filas de su colección.
      (this[c] as WritableSignal<unknown[]>).set(filas);
    } catch {
      // El interceptor ya mostró la alerta; se conserva lo que había.
    }
  }
}
