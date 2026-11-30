import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Datos } from '../../core/api/datos';
import {
  masVendido,
  sedesConMenosVentas,
  totalVentas,
  ventasPorEmpleado,
  ventasPorProducto,
} from '../../core/calculos/ventas';

@Component({
  selector: 'app-inicio',
  imports: [RouterLink],
  templateUrl: './inicio.html',
  styleUrl: './inicio.css',
})
export class Inicio {
  protected readonly datos = inject(Datos);

  protected readonly hayVentas = computed(() => this.datos.ventas().length > 0);

  protected readonly productoTop = computed(() =>
    masVendido(this.datos.productos(), (p) => p.id_producto, ventasPorProducto(this.datos.ventas())),
  );

  protected readonly empleadoTop = computed(() =>
    masVendido(this.datos.empleados(), (e) => e.cedula, ventasPorEmpleado(this.datos.ventas())),
  );

  protected readonly sedesMenos = computed(() =>
    this.hayVentas()
      ? sedesConMenosVentas(this.datos.sedes(), this.datos.ventas(), this.datos.empleadoPorCedula())
      : [],
  );

  protected readonly total = computed(() => totalVentas(this.datos.ventas()));

  protected readonly idsSedesMenos = computed(() =>
    this.sedesMenos()
      .map((s) => s.item.id_sede)
      .join(','),
  );
}
