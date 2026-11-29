import { Component, computed, inject, input, signal } from '@angular/core';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { Datos } from '../../core/api/datos';
import { Sede } from '../../core/api/modelos';
import { paginar } from '../../core/calculos/ventas';
import { Paginador } from '../../shared/paginador';
import { SedeDetalle } from './sede-detalle';
import { SedeForm } from './sede-form';

@Component({
  selector: 'app-sedes',
  imports: [Paginador],
  templateUrl: './sedes.html',
  styleUrl: './sedes.css',
})
export class Sedes {
  private readonly datos = inject(Datos);
  private readonly modales = inject(NgbModal);

  /** Query param `?resaltar=1,2,3`: esas sedes van primero y resaltadas. */
  readonly resaltar = input<string | undefined>();

  protected readonly pagina = signal(1);
  protected readonly ampliada = signal<number | null>(null);

  protected readonly idsResaltados = computed(() =>
    (this.resaltar() ?? '')
      .split(',')
      .filter((x) => x.trim() !== '')
      .map((x) => Number(x))
      .filter((x) => Number.isInteger(x) && this.datos.sedePorId().has(x)),
  );

  /** Orden normal por nombre; las resaltadas primero, en el orden recibido. */
  protected readonly ordenadas = computed<Sede[]>(() => {
    const resaltadas = this.idsResaltados();
    const porNombre = [...this.datos.sedes()].sort((a, b) =>
      a.nombre.localeCompare(b.nombre, 'es'),
    );
    const primero = resaltadas.map((id) => this.datos.sedePorId().get(id)!);
    return [...primero, ...porNombre.filter((s) => !resaltadas.includes(s.id_sede))];
  });

  protected readonly visibles = computed(() => paginar(this.ordenadas(), this.pagina()));

  protected esResaltada(id: number): boolean {
    return this.idsResaltados().includes(id);
  }

  protected alternar(id: number): void {
    this.ampliada.update((a) => (a === id ? null : id));
  }

  protected verDetalles(id: number, evento: Event): void {
    evento.stopPropagation();
    const ref = this.modales.open(SedeDetalle, { size: 'lg' });
    (ref.componentInstance as SedeDetalle).idSede.set(id);
  }

  protected registrar(): void {
    const ref = this.modales.open(SedeForm);
    (ref.componentInstance as SedeForm).iniciar(null);
  }
}
