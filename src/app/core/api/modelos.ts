/**
 * Modelos de datos del contrato v3 (docs/backend/contrato-endpoints-v3.md).
 * Los campos se copian tal cual, en snake_case.
 */

export interface Sede {
  id_sede: number;
  nombre: string;
  id_admin: string | null;
}

export interface Empleado {
  cedula: string;
  nombre: string;
  correo: string;
  sueldo: number;
  id_sede: number;
}

export interface Proveedor {
  id_proveedor: number;
  nombre: string;
  id_sede: number;
}

export interface Categoria {
  id_categoria: number;
  nombre: string;
  id_proveedor: number;
}

export interface Producto {
  id_producto: number;
  nombre: string;
  id_categoria: number;
  id_proveedor: number;
  id_sede: number;
  precio: number;
}

export interface Stock {
  id_producto: number;
  id_sede: number;
  cantidad: number;
  pto_recompra: number;
}

/** Una línea de venta: la PK es (id_venta, id_producto). */
export interface Venta {
  id_venta: number;
  id_producto: number;
  id_empleado: string;
  id_cliente: string;
  descuento: number;
}

/** Una línea al registrar una venta. Sin descuento, el backend usa 0. */
export interface LineaNueva {
  id_producto: number;
  descuento?: number;
}

/** Cuerpo de POST /api/ventas: el backend asigna `id_venta` y descuenta el stock. */
export interface VentaNueva {
  id_empleado: string;
  id_cliente: string;
  lineas: LineaNueva[];
}

/** Respuesta de POST /api/ventas y de GET /api/ventas/{id_venta}. */
export interface VentaRegistrada {
  id_venta: number;
  id_empleado: string;
  id_cliente: string;
  lineas: Venta[];
}

/** Acumulado de ventas (tabla ventas_por_empleado): uno por empleado. */
export interface VentaPorEmpleado {
  id_empleado: string;
  id_producto: number;
  cantidad: number;
  descuento: number;
}

export interface Comision {
  id_comision: number;
  id_empleado: string;
  id_venta: number;
  id_producto: number;
}

/** Formato de error del backend. */
export interface ErrorApi {
  status: number;
  error: string;
  constraint: string | null;
}
