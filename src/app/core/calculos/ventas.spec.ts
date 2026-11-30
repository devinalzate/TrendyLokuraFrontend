import { Empleado, Sede, Stock, Venta } from '../api/modelos';
import {
  agruparPorVenta,
  claveStock,
  compararId,
  empleadoTopProductoEnSede,
  esVentaValida,
  lineasSinStock,
  masVendido,
  paginar,
  sedesConMenosVentas,
  totalVentas,
  ventasInvalidas,
  ventasPorEmpleado,
  ventasPorProducto,
  ventasPorSede,
  ventasProductoEnSede,
} from './ventas';

const sedes: Sede[] = [
  { id_sede: 1, nombre: 'Bogotá', id_admin: null },
  { id_sede: 2, nombre: 'Medellín', id_admin: null },
  { id_sede: 3, nombre: 'Cali', id_admin: null },
  { id_sede: 4, nombre: 'Pasto', id_admin: null },
];

const empleados: Empleado[] = [
  { cedula: '1000001', nombre: 'Ana', correo: 'a@x.co', sueldo: 1, id_sede: 1 },
  { cedula: '1000002', nombre: 'Beto', correo: 'b@x.co', sueldo: 1, id_sede: 1 },
  { cedula: '200003', nombre: 'Caro', correo: 'c@x.co', sueldo: 1, id_sede: 2 },
];
const porCedula = new Map(empleados.map((e) => [e.cedula, e]));

const stock: Stock[] = [
  { id_producto: 10, id_sede: 1, cantidad: 5, pto_recompra: 2 },
  { id_producto: 11, id_sede: 1, cantidad: 0, pto_recompra: 2 },
  { id_producto: 10, id_sede: 2, cantidad: 3, pto_recompra: 1 },
];
const stockPorClave = new Map(stock.map((s) => [claveStock(s.id_producto, s.id_sede), s]));

function venta(id_venta: number, id_producto: number, id_empleado: string): Venta {
  return { id_venta, id_producto, id_empleado, id_cliente: '123456', descuento: 0 };
}

describe('compararId', () => {
  it('compara cédulas por su valor numérico, no como texto', () => {
    expect(compararId('200003', '1000001')).toBeLessThan(0);
    expect(compararId('1000001', '1000002')).toBeLessThan(0);
    expect(compararId(3, 10)).toBeLessThan(0);
  });
});

describe('regla de la sede de una venta', () => {
  it('es válida si la sede del empleado tiene fila de stock del producto, aunque sea 0', () => {
    expect(esVentaValida(venta(1, 10, '1000001'), porCedula, stockPorClave)).toBe(true);
    expect(esVentaValida(venta(1, 11, '1000001'), porCedula, stockPorClave)).toBe(true);
  });

  it('no es válida si la sede del empleado no tiene el producto', () => {
    expect(esVentaValida(venta(1, 11, '200003'), porCedula, stockPorClave)).toBe(false);
  });

  it('detecta las ventas inválidas', () => {
    const ventas = [venta(1, 10, '1000001'), venta(2, 11, '200003')];
    expect(ventasInvalidas(ventas, porCedula, stockPorClave)).toEqual([ventas[1]]);
  });
});

describe('conteos', () => {
  const ventas = [
    venta(1, 10, '1000001'),
    venta(1, 11, '1000001'),
    venta(2, 10, '1000002'),
    venta(3, 10, '200003'),
  ];

  it('el total vendido cuenta id_venta distintos', () => {
    expect(totalVentas(ventas)).toBe(3);
    expect(totalVentas([])).toBe(0);
  });

  it('cuenta líneas por empleado, producto y sede (la del empleado)', () => {
    expect(ventasPorEmpleado(ventas).get('1000001')).toBe(2);
    expect(ventasPorProducto(ventas).get(10)).toBe(3);
    expect(ventasPorSede(ventas, porCedula).get(1)).toBe(3);
    expect(ventasPorSede(ventas, porCedula).get(2)).toBe(1);
  });

  it('las ventas de un producto en una sede son las de los empleados de esa sede', () => {
    expect(ventasProductoEnSede(ventas, porCedula, 10, 1)).toHaveLength(2);
    expect(ventasProductoEnSede(ventas, porCedula, 10, 2)).toHaveLength(1);
  });
});

describe('rankings y empates', () => {
  it('el más vendido gana por conteo y, en empate, el de menor id', () => {
    const ventas = [venta(1, 10, '1000002'), venta(2, 11, '1000001')];
    const top = masVendido(empleados, (e) => e.cedula, ventasPorEmpleado(ventas));
    expect(top?.item.cedula).toBe('1000001');
    expect(top?.ventas).toBe(1);
  });

  it('sin ventas no hay más vendido', () => {
    expect(masVendido(empleados, (e) => e.cedula, ventasPorEmpleado([]))).toBeNull();
  });

  it('las 3 sedes con menos ventas cuentan las de 0 y desempatan por id', () => {
    const ventas = [venta(1, 10, '1000001'), venta(2, 10, '200003'), venta(3, 10, '200003')];
    const r = sedesConMenosVentas(sedes, ventas, porCedula);
    expect(r.map((x) => x.item.id_sede)).toEqual([3, 4, 1]);
    expect(r.map((x) => x.ventas)).toEqual([0, 0, 1]);
  });

  it('el empleado que más vende un producto en una sede', () => {
    const ventas = [venta(1, 10, '1000002'), venta(2, 10, '1000002'), venta(3, 10, '1000001')];
    expect(empleadoTopProductoEnSede(ventas, porCedula, 10, 1)?.item.cedula).toBe('1000002');
    expect(empleadoTopProductoEnSede(ventas, porCedula, 10, 2)).toBeNull();
  });
});

describe('utilidades', () => {
  it('pagina de a 20', () => {
    const items = Array.from({ length: 45 }, (_, i) => i);
    expect(paginar(items, 1)).toHaveLength(20);
    expect(paginar(items, 3)).toEqual([40, 41, 42, 43, 44]);
  });

  it('detecta las líneas sin stock en la sede del empleado antes de vender', () => {
    // 10: 5 unidades en la sede 1; 11: fila con 0; 12: la sede no lo tiene.
    expect(lineasSinStock('1000001', [10, 11, 12], porCedula, stockPorClave)).toEqual([11, 12]);
    expect(lineasSinStock('200003', [10], porCedula, stockPorClave)).toEqual([]);
    expect(lineasSinStock('999', [10], porCedula, stockPorClave)).toEqual([10]);
  });

  it('agrupa las líneas por venta', () => {
    const g = agruparPorVenta([venta(2, 11, 'x'), venta(1, 10, 'x'), venta(2, 10, 'x')]);
    expect(g.map((x) => x.id_venta)).toEqual([1, 2]);
    expect(g[1].lineas.map((l) => l.id_producto)).toEqual([10, 11]);
  });
});
