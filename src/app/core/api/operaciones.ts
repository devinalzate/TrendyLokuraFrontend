import { inject, Injectable } from '@angular/core';
import { lineasSinStock } from '../calculos/ventas';
import { Datos } from './datos';
import { Empleado, VentaNueva, VentaRegistrada } from './modelos';
import { EmpleadosApi, SedesApi, VentasApi } from './recursos';

/** Resultado de una operación de negocio, para informarlo al usuario. */
export interface Resultado {
  /** Todo salió bien, incluidos los pasos secundarios. */
  ok: boolean;
  /** La acción principal se hizo, aunque un paso secundario fallara. */
  hecho: boolean;
  /** Qué se guardó y qué falló. */
  detalle: string;
}

/** Operaciones de negocio sobre el contrato v3. */
@Injectable({ providedIn: 'root' })
export class Operaciones {
  private readonly datos = inject(Datos);
  private readonly ventas = inject(VentasApi);
  private readonly sedes = inject(SedesApi);
  private readonly empleados = inject(EmpleadosApi);

  /**
   * Registra una venta con todas sus líneas en un solo POST. El backend asigna `id_venta`,
   * descuenta una unidad de stock por línea en la sede del empleado y guarda todo o nada.
   * Antes de enviar, el front revisa la regla de la sede con los datos cargados.
   */
  async registrarVenta(venta: VentaNueva): Promise<Resultado & { registrada?: VentaRegistrada }> {
    const sinStock = lineasSinStock(
      venta.id_empleado,
      venta.lineas.map((l) => l.id_producto),
      this.datos.empleadoPorCedula(),
      this.datos.stockPorClave(),
    );
    if (sinStock.length) {
      const nombres = sinStock.map((id) => this.nombreProducto(id)).join(', ');
      return {
        ok: false,
        hecho: false,
        detalle: `Sin unidades en la sede del empleado: ${nombres}. No se registró la venta.`,
      };
    }
    try {
      const registrada = await this.ventas.crear(venta);
      await this.datos.recargar('ventas', 'stock');
      return {
        ok: true,
        hecho: true,
        detalle: `Venta ${registrada.id_venta} registrada (${registrada.lineas.length} ${registrada.lineas.length === 1 ? 'producto' : 'productos'}).`,
        registrada,
      };
    } catch {
      // El interceptor ya mostró el error del backend (por ejemplo, 409 sin stock suficiente).
      return { ok: false, hecho: false, detalle: 'No se registró la venta; no se guardó ninguna línea.' };
    }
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
