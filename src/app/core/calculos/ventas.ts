/**
 * Cálculos del front (docs/spec.md, secciones 1 y 7). Funciones puras.
 *
 * Regla de la sede de una venta (definida por el equipo):
 * - La sede de una venta es la sede del empleado que la realizó.
 * - Una venta es válida si esa sede tiene una fila de stock del producto.
 * - Al registrarla, además, esa fila debe tener al menos una unidad.
 * Cada línea de `venta` cuenta como una unidad vendida.
 * Empates: gana el de menor id.
 */
import { Empleado, Sede, Stock, Venta } from '../api/modelos';

type Id = string | number;

/** Compara ids: números como números; cédulas (texto de dígitos) por su valor numérico. */
export function compararId(a: Id, b: Id): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  const sa = String(a);
  const sb = String(b);
  if (/^\d+$/.test(sa) && /^\d+$/.test(sb)) {
    const x = sa.replace(/^0+(?=\d)/, '');
    const y = sb.replace(/^0+(?=\d)/, '');
    if (x.length !== y.length) return x.length - y.length;
  }
  return sa < sb ? -1 : sa > sb ? 1 : 0;
}

export function claveStock(idProducto: number, idSede: number): string {
  return `${idProducto}|${idSede}`;
}

/** Sede de una venta: la del empleado. undefined si el empleado no existe. */
export function sedeDeVenta(v: Venta, empleados: Map<string, Empleado>): number | undefined {
  return empleados.get(v.id_empleado)?.id_sede;
}

/** Una venta es válida si la sede del empleado tiene fila de stock del producto. */
export function esVentaValida(
  v: Venta,
  empleados: Map<string, Empleado>,
  stock: Map<string, Stock>,
): boolean {
  const sede = sedeDeVenta(v, empleados);
  return sede !== undefined && stock.has(claveStock(v.id_producto, sede));
}

export function ventasInvalidas(
  ventas: Venta[],
  empleados: Map<string, Empleado>,
  stock: Map<string, Stock>,
): Venta[] {
  return ventas.filter((v) => !esVentaValida(v, empleados, stock));
}

/** Total vendido: número de id_venta distintos. */
export function totalVentas(ventas: Venta[]): number {
  return new Set(ventas.map((v) => v.id_venta)).size;
}

/** Conteo de líneas de venta por clave. */
export function contar<K>(ventas: Venta[], clave: (v: Venta) => K | undefined): Map<K, number> {
  const conteo = new Map<K, number>();
  for (const v of ventas) {
    const k = clave(v);
    if (k === undefined) continue;
    conteo.set(k, (conteo.get(k) ?? 0) + 1);
  }
  return conteo;
}

export function ventasPorEmpleado(ventas: Venta[]): Map<string, number> {
  return contar(ventas, (v) => v.id_empleado);
}

export function ventasPorProducto(ventas: Venta[]): Map<number, number> {
  return contar(ventas, (v) => v.id_producto);
}

/** Líneas de venta por sede (la sede es la del empleado). */
export function ventasPorSede(ventas: Venta[], empleados: Map<string, Empleado>): Map<number, number> {
  return contar(ventas, (v) => sedeDeVenta(v, empleados));
}

export interface ConConteo<T> {
  item: T;
  ventas: number;
}

/** El de más ventas (empate: menor id). null si nadie tiene ventas. */
export function masVendido<T>(
  items: T[],
  id: (t: T) => Id,
  conteo: Map<Id, number>,
): ConConteo<T> | null {
  let mejor: ConConteo<T> | null = null;
  for (const item of items) {
    const n = conteo.get(id(item)) ?? 0;
    if (n === 0) continue;
    if (!mejor || n > mejor.ventas || (n === mejor.ventas && compararId(id(item), id(mejor.item)) < 0)) {
      mejor = { item, ventas: n };
    }
  }
  return mejor;
}

/** Las n sedes con menos ventas; las sedes sin ventas cuentan con 0. Empate: menor id. */
export function sedesConMenosVentas(
  sedes: Sede[],
  ventas: Venta[],
  empleados: Map<string, Empleado>,
  n = 3,
): ConConteo<Sede>[] {
  const conteo = ventasPorSede(ventas, empleados);
  return sedes
    .map((s) => ({ item: s, ventas: conteo.get(s.id_sede) ?? 0 }))
    .sort((a, b) => a.ventas - b.ventas || compararId(a.item.id_sede, b.item.id_sede))
    .slice(0, n);
}

/** Líneas de venta de un producto hechas por empleados de una sede. */
export function ventasProductoEnSede(
  ventas: Venta[],
  empleados: Map<string, Empleado>,
  idProducto: number,
  idSede: number,
): Venta[] {
  return ventas.filter(
    (v) => v.id_producto === idProducto && sedeDeVenta(v, empleados) === idSede,
  );
}

/** Empleado que más vende un producto en una sede (empate: menor cédula). */
export function empleadoTopProductoEnSede(
  ventas: Venta[],
  empleados: Map<string, Empleado>,
  idProducto: number,
  idSede: number,
): ConConteo<Empleado> | null {
  const lineas = ventasProductoEnSede(ventas, empleados, idProducto, idSede);
  const conteo = ventasPorEmpleado(lineas) as Map<Id, number>;
  const candidatos = [...empleados.values()].filter((e) => e.id_sede === idSede);
  return masVendido(candidatos, (e) => e.cedula, conteo);
}

/** Página `pagina` (desde 1) de tamaño `tamano`. */
export function paginar<T>(items: T[], pagina: number, tamano = 20): T[] {
  const inicio = (Math.max(1, pagina) - 1) * tamano;
  return items.slice(inicio, inicio + tamano);
}

/**
 * Productos de una venta nueva que no se pueden vender: la sede del empleado no los tiene
 * o no le quedan unidades. El backend también lo revisa (409); el front avisa antes de enviar.
 * Devuelve los id_producto con problema, en el orden recibido.
 */
export function lineasSinStock(
  idEmpleado: string,
  idsProducto: number[],
  empleados: Map<string, Empleado>,
  stock: Map<string, Stock>,
): number[] {
  const sede = empleados.get(idEmpleado)?.id_sede;
  return idsProducto.filter((id) => {
    const fila = sede === undefined ? undefined : stock.get(claveStock(id, sede));
    return !fila || fila.cantidad < 1;
  });
}

/** Agrupa las líneas por id_venta, en orden de id. */
export function agruparPorVenta(ventas: Venta[]): { id_venta: number; lineas: Venta[] }[] {
  const grupos = new Map<number, Venta[]>();
  for (const v of ventas) {
    const g = grupos.get(v.id_venta) ?? [];
    g.push(v);
    grupos.set(v.id_venta, g);
  }
  return [...grupos.entries()]
    .sort(([a], [b]) => a - b)
    .map(([id_venta, lineas]) => ({
      id_venta,
      lineas: lineas.sort((a, b) => a.id_producto - b.id_producto),
    }));
}

/** Búsqueda sin tildes ni mayúsculas. */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}
