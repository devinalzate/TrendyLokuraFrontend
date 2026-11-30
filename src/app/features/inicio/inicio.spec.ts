import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Datos } from '../../core/api/datos';
import { Inicio } from './inicio';

describe('Inicio', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Inicio],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  async function renderizar(): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(Inicio);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('sin ventas muestra 0 en todas las tarjetas', async () => {
    const el = await renderizar();
    const valores = [...el.querySelectorAll('.indicador .valor')].map((v) => v.textContent?.trim());
    expect(valores).toEqual(['0', '0', '0', '0']);
    expect(el.querySelectorAll('a.ver')).toHaveLength(0);
  });

  it('calcula los indicadores y enlaza los detalles con sus parámetros', async () => {
    const datos = TestBed.inject(Datos);
    datos.sedes.set([
      { id_sede: 1, nombre: 'Bogotá', id_admin: null },
      { id_sede: 2, nombre: 'Medellín', id_admin: null },
    ]);
    datos.empleados.set([
      { cedula: '111', nombre: 'Ana', correo: 'a@x.co', sueldo: 1, id_sede: 1 },
      { cedula: '222', nombre: 'Beto', correo: 'b@x.co', sueldo: 1, id_sede: 2 },
    ]);
    datos.productos.set([
      { id_producto: 1, nombre: 'Labial', id_categoria: 1, id_proveedor: 1, id_sede: 1, precio: 10 },
      { id_producto: 2, nombre: 'Base', id_categoria: 1, id_proveedor: 1, id_sede: 1, precio: 20 },
    ]);
    datos.ventas.set([
      { id_venta: 1, id_producto: 2, id_empleado: '222', id_cliente: '9', descuento: 0 },
      { id_venta: 1, id_producto: 1, id_empleado: '222', id_cliente: '9', descuento: 0 },
      { id_venta: 2, id_producto: 1, id_empleado: '111', id_cliente: '9', descuento: 0 },
    ]);
    const el = await renderizar();

    const valores = [...el.querySelectorAll('.indicador .valor')].map((v) => v.textContent?.trim());
    expect(valores).toEqual(['Labial', '2', 'Beto']);
    const enlaces = [...el.querySelectorAll<HTMLAnchorElement>('a.ver')].map((a) => a.getAttribute('href'));
    expect(enlaces).toEqual(['/productos?id=1', '/sedes?resaltar=1,2', '/empleados?cedula=222']);
  });
});
