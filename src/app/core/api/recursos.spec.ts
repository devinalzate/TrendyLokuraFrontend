import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { Producto } from './modelos';
import { ProductosApi } from './recursos';

describe('ProductosApi: consultas del contrato v3', () => {
  let api: ProductosApi;
  let http: HttpTestingController;

  const producto: Producto = {
    id_producto: 1,
    nombre: 'Labial',
    id_categoria: 1,
    id_proveedor: 1,
    id_sede: 1,
    precio: 25000,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(ProductosApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('sinVentas pide GET /productos/sin-ventas', async () => {
    const promesa = api.sinVentas();
    const req = http.expectOne(`${environment.apiUrl}/productos/sin-ventas`);
    expect(req.request.method).toBe('GET');
    req.flush([producto]);
    expect(await promesa).toEqual([producto]);
  });

  it('sobrePromedioCategoria pide GET /productos/sobre-promedio-categoria', async () => {
    const promesa = api.sobrePromedioCategoria();
    const req = http.expectOne(`${environment.apiUrl}/productos/sobre-promedio-categoria`);
    expect(req.request.method).toBe('GET');
    req.flush([]);
    expect(await promesa).toEqual([]);
  });
});
