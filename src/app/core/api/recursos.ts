import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  Categoria,
  Comision,
  Empleado,
  Producto,
  Proveedor,
  Sede,
  Stock,
  Venta,
  VentaNueva,
  VentaPorEmpleado,
  VentaRegistrada,
} from './modelos';

type Clave = string | number;

/**
 * Lectura y escritura de un recurso del contrato v3.
 * - `Nuevo`: cuerpo del POST. No lleva los ids que genera el backend (enviarlos da 400).
 * - `Cuerpo`: cuerpo del PUT. Completo y sin la PK, que solo va en la ruta.
 * - `Creado`: lo que responde el POST (el registro con su id, o el envelope de la venta).
 * - GET de colección con filtros de igualdad (AND), sin paginación.
 */
abstract class RecursoApi<T, Nuevo, Cuerpo, Creado = T> {
  protected readonly http = inject(HttpClient);
  protected abstract readonly ruta: string;

  protected url(clave: Clave[] = []): string {
    const partes = clave.map((c) => '/' + encodeURIComponent(String(c))).join('');
    return `${environment.apiUrl}/${this.ruta}${partes}`;
  }

  listar(filtros: Partial<Record<keyof T, Clave>> = {}): Promise<T[]> {
    let params = new HttpParams();
    for (const [campo, valor] of Object.entries(filtros)) {
      if (valor !== undefined && valor !== null) params = params.set(campo, String(valor));
    }
    return firstValueFrom(this.http.get<T[]>(this.url(), { params }));
  }

  consultar(...clave: Clave[]): Promise<T> {
    return firstValueFrom(this.http.get<T>(this.url(clave)));
  }

  crear(registro: Nuevo): Promise<Creado> {
    return firstValueFrom(this.http.post<Creado>(this.url(), registro));
  }

  actualizar(clave: Clave[], cuerpo: Cuerpo): Promise<T> {
    return firstValueFrom(this.http.put<T>(this.url(clave), cuerpo));
  }
}

/** Recurso que además se puede eliminar (DELETE responde 204 sin cuerpo). */
abstract class RecursoEliminable<T, Nuevo, Cuerpo> extends RecursoApi<T, Nuevo, Cuerpo> {
  async eliminar(...clave: Clave[]): Promise<void> {
    await firstValueFrom(this.http.delete(this.url(clave), { responseType: 'text' }));
  }
}

@Injectable({ providedIn: 'root' })
export class SedesApi extends RecursoEliminable<Sede, Omit<Sede, 'id_sede'>, Omit<Sede, 'id_sede'>> {
  protected readonly ruta = 'sedes';
}

/** La cédula la escribe el usuario: va en el POST, pero no en el PUT. */
@Injectable({ providedIn: 'root' })
export class EmpleadosApi extends RecursoEliminable<Empleado, Empleado, Omit<Empleado, 'cedula'>> {
  protected readonly ruta = 'empleados';
}

@Injectable({ providedIn: 'root' })
export class ProveedoresApi extends RecursoEliminable<
  Proveedor,
  Omit<Proveedor, 'id_proveedor'>,
  Omit<Proveedor, 'id_proveedor'>
> {
  protected readonly ruta = 'proveedores';
}

@Injectable({ providedIn: 'root' })
export class CategoriasApi extends RecursoEliminable<
  Categoria,
  Omit<Categoria, 'id_categoria'>,
  Omit<Categoria, 'id_categoria'>
> {
  protected readonly ruta = 'categorias';
}

@Injectable({ providedIn: 'root' })
export class ProductosApi extends RecursoEliminable<
  Producto,
  Omit<Producto, 'id_producto'>,
  Omit<Producto, 'id_producto'>
> {
  protected readonly ruta = 'productos';

  /** GET /api/productos/sin-ventas: productos que nunca aparecieron en una venta. */
  sinVentas(): Promise<Producto[]> {
    return firstValueFrom(this.http.get<Producto[]>(this.url(['sin-ventas'])));
  }

  /** GET /api/productos/sobre-promedio-categoria: precio mayor al promedio de su categoría. */
  sobrePromedioCategoria(): Promise<Producto[]> {
    return firstValueFrom(this.http.get<Producto[]>(this.url(['sobre-promedio-categoria'])));
  }
}

@Injectable({ providedIn: 'root' })
export class StockApi extends RecursoEliminable<Stock, Stock, Omit<Stock, 'id_producto' | 'id_sede'>> {
  protected readonly ruta = 'stock';
}

/**
 * Ventas: un POST registra todas las líneas en una transacción, el backend asigna
 * `id_venta` y descuenta el stock. No hay DELETE (405).
 */
@Injectable({ providedIn: 'root' })
export class VentasApi extends RecursoApi<
  Venta,
  VentaNueva,
  Omit<Venta, 'id_venta' | 'id_producto'>,
  VentaRegistrada
> {
  protected readonly ruta = 'ventas';
}

@Injectable({ providedIn: 'root' })
export class VentasPorEmpleadoApi extends RecursoEliminable<
  VentaPorEmpleado,
  VentaPorEmpleado,
  Omit<VentaPorEmpleado, 'id_empleado'>
> {
  protected readonly ruta = 'ventas-por-empleado';
}

/** Comisiones: el backend genera `id_comision`. No hay DELETE (405). */
@Injectable({ providedIn: 'root' })
export class ComisionesApi extends RecursoApi<
  Comision,
  Omit<Comision, 'id_comision'>,
  Omit<Comision, 'id_comision'>
> {
  protected readonly ruta = 'comisiones';
}
