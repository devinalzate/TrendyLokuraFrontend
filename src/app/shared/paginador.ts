import { Component, input, model } from '@angular/core';
import { NgbPagination } from '@ng-bootstrap/ng-bootstrap';

/** Paginador de 20 elementos por página. Se oculta si todo cabe en una página. */
@Component({
  selector: 'app-paginador',
  imports: [NgbPagination],
  template: `
    @if (total() > tamano()) {
      <nav class="d-flex justify-content-center mt-4" aria-label="Paginación">
        <ngb-pagination
          [collectionSize]="total()"
          [pageSize]="tamano()"
          [page]="pagina()"
          (pageChange)="pagina.set($event)"
          [maxSize]="7"
          [rotate]="true"
          [boundaryLinks]="true"
        />
      </nav>
    }
  `,
})
export class Paginador {
  readonly total = input.required<number>();
  readonly tamano = input(20);
  readonly pagina = model(1);
}
