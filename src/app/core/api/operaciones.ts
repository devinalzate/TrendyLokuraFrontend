import { inject, Injectable } from '@angular/core';
import { claveStock } from '../calculos/ventas';
import { Datos } from './datos';
import { Empleado, Venta } from './modelos';
import { EmpleadosApi, SedesApi, StockApi, VentasApi } from './recursos';

/** Resultado de una operación de varias peticiones (no hay transacción conjunta). */
export interface Resultado {
  /** Todo salió bien, incluidos los pasos secundarios (por ejemplo, el stock). */
  ok: boolean;
  /** La acción principal se hizo (la línea se guardó o se eliminó), aunque un paso secundario fallara. */
  hecho: boolean;
  /** Qué se guardó y qué falló, para informarlo al usuario. */
  detalle: string;
}

/**
 * Operaciones que necesitan varias peticiones al backend. Se envían en orden y,
 * si una falla, se informa qué quedó guardado.
 */
@Injectable({ providedIn: 'root' })
export class Operaciones {
  private readonly datos = inject(Datos);
  private readonly ventas = inject(VentasApi);
  private readonly stock = inject(StockApi);
  private readonly sedes = inject(SedesApi);
  private readonly empleados = inject(EmpleadosApi);

  /**
   * Registra una línea de venta y descuenta una unidad del stock de la sede del empleado.
   * Regla: la sede del empleado debe tener el producto y al menos una unidad.
   */
  async registrarLinea(v: Venta): Promise<Resultado> {
    const nombre = this.nombreProducto(v.id_producto);
    const sede = this.datos.empleadoPorCedula().get(v.id_empleado)?.id_sede;
    if (sede === undefined || !this.datos.stockPorClave().has(claveStock(v.id_producto, sede))) {
      return { ok: false, hecho: false, detalle: `${nombre}: la sede del empleado no tiene este producto.` };
    }
    let actual;
    try {
      actual = await this.stock.consultar(v.id_producto, sede);
    } catch {
      return { ok: false, hecho: false, detalle: `${nombre}: no se pudo consultar el stock.` };
    }
    if (actual.cantidad < 1) {
      return { ok: false, hecho: false, detalle: `${nombre}: sin unidades en la sede; no se puede vender.` };
    }
    try {
      await this.ventas.crear(v);
    } catch {
      return { ok: false, hecho: false, detalle: `${nombre}: no se guardó la línea de venta.` };
    }
    try {
      await this.stock.actualizar([v.id_producto, sede], {
        cantidad: actual.cantidad - 1,
        pto_recompra: actual.pto_recompra,
      });
    } catch {
      return {
        ok: false,
        hecho: true,
        detalle: `${nombre}: la venta se guardó, pero no se descontó el stock. Ajústalo desde Productos.`,
      };
    }
    return { ok: true, hecho: true, detalle: `${nombre}: guardada.` };
  }

  /** Elimina una línea de venta y devuelve la unidad al stock de la sede del empleado. */
  async eliminarLinea(v: Venta): Promise<Resultado> {
    const nombre = this.nombreProducto(v.id_producto);
    try {
      await this.ventas.eliminar(v.id_venta, v.id_producto);
    } catch {
      return { ok: false, hecho: false, detalle: `${nombre}: no se eliminó la línea.` };
    }
    const sede = this.datos.empleadoPorCedula().get(v.id_empleado)?.id_sede;
    // Si la sede no tiene el producto (venta inválida), no hay unidad que devolver.
    if (sede === undefined || !this.datos.stockPorClave().has(claveStock(v.id_producto, sede))) {
      return { ok: true, hecho: true, detalle: `${nombre}: eliminada (sin stock que devolver).` };
    }
    try {
      const actual = await this.stock.consultar(v.id_producto, sede);
      await this.stock.actualizar([v.id_producto, sede], {
        cantidad: actual.cantidad + 1,
        pto_recompra: actual.pto_recompra,
      });
    } catch {
      return {
        ok: false,
        hecho: true,
        detalle: `${nombre}: la línea se eliminó, pero no se devolvió la unidad al stock.`,
      };
    }
    return { ok: true, hecho: true, detalle: `${nombre}: eliminada y unidad devuelta al stock.` };
  }

  /**
   * Actualiza un empleado. Si es administrador y cambia de sede, primero deja su
   * sede anterior sin administrador (el backend no lo hace solo).
   */
  async actualizarEmpleado(cedula: string, cambios: Omit<Empleado, 'cedula'>): Promise<Resultado> {
    const antes = this.datos.empleadoPorCedula().get(cedula);
    const sedeAdministrada = this.datos.sedes().find((s) => s.id_admin === cedula);
    const cambiaDeSede = antes !== undefined && antes.id_sede !== cambios.id_sede;
    if (sedeAdministrada && cambiaDeSede) {
      try {
        await this.sedes.actualizar([sedeAdministrada.id_sede], {
          nombre: sedeAdministrada.nombre,
          id_admin: null,
        });
      } catch {
        return {
          ok: false,
          hecho: false,
          detalle: 'No se pudo quitar el administrador de la sede anterior; el empleado no se modificó.',
        };
      }
    }
    try {
      await this.empleados.actualizar([cedula], cambios);
    } catch {
      return {
        ok: false,
        hecho: false,
        detalle:
          sedeAdministrada && cambiaDeSede
            ? `La sede ${sedeAdministrada.nombre} quedó sin administrador, pero no se guardaron los cambios del empleado.`
            : 'No se guardaron los cambios del empleado.',
      };
    }
    return {
      ok: true,
      hecho: true,
      detalle:
        sedeAdministrada && cambiaDeSede
          ? `Empleado actualizado. La sede ${sedeAdministrada.nombre} quedó sin administrador.`
          : 'Empleado actualizado.',
    };
  }

  private nombreProducto(id: number): string {
    return this.datos.productoPorId().get(id)?.nombre ?? `Producto ${id}`;
  }
}
