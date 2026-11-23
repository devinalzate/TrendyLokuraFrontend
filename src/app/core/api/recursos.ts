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
  VentaPorEmpleado,
} from './modelos';

type Clave = string | number;

/**
 * CRUD genérico de un recurso del contrato v2.
 * - GET de colección con filtros de igualdad (AND), sin paginación.
 * - PUT completo: la PK solo va en la ruta, nunca en el cuerpo.
 * - DELETE responde 204 sin cuerpo.
 */
abstract class RecursoApi<T, Cuerpo> {
  protected readonly http = inject(HttpClient);
  protected abstract readonly ruta: string;

  private url(clave: Clave[] = []): string {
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

  crear(registro: T): Promise<T> {
    return firstValueFrom(this.http.post<T>(this.url(), registro));
  }

  actualizar(clave: Clave[], cuerpo: Cuerpo): Promise<T> {
    return firstValueFrom(this.http.put<T>(this.url(clave), cuerpo));
  }

  async eliminar(...clave: Clave[]): Promise<void> {
    await firstValueFrom(this.http.delete(this.url(clave), { responseType: 'text' }));
  }
}

@Injectable({ providedIn: 'root' })
export class SedesApi extends RecursoApi<Sede, Omit<Sede, 'id_sede'>> {
  protected readonly ruta = 'sedes';
}

@Injectable({ providedIn: 'root' })
export class EmpleadosApi extends RecursoApi<Empleado, Omit<Empleado, 'cedula'>> {
  protected readonly ruta = 'empleados';
}

@Injectable({ providedIn: 'root' })
export class ProveedoresApi extends RecursoApi<Proveedor, Omit<Proveedor, 'id_proveedor'>> {
  protected readonly ruta = 'proveedores';
}

@Injectable({ providedIn: 'root' })
export class CategoriasApi extends RecursoApi<Categoria, Omit<Categoria, 'id_categoria'>> {
  protected readonly ruta = 'categorias';
}

@Injectable({ providedIn: 'root' })
export class ProductosApi extends RecursoApi<Producto, Omit<Producto, 'id_producto'>> {
  protected readonly ruta = 'productos';
}

@Injectable({ providedIn: 'root' })
export class StockApi extends RecursoApi<Stock, Omit<Stock, 'id_producto' | 'id_sede'>> {
  protected readonly ruta = 'stock';
}

@Injectable({ providedIn: 'root' })
export class VentasApi extends RecursoApi<Venta, Omit<Venta, 'id_venta' | 'id_producto'>> {
  protected readonly ruta = 'ventas';
}

@Injectable({ providedIn: 'root' })
export class VentasPorEmpleadoApi extends RecursoApi<
  VentaPorEmpleado,
  Omit<VentaPorEmpleado, 'id_empleado'>
> {
  protected readonly ruta = 'ventas-por-empleado';
}

@Injectable({ providedIn: 'root' })
export class ComisionesApi extends RecursoApi<Comision, Omit<Comision, 'id_comision'>> {
  protected readonly ruta = 'comisiones';
}
