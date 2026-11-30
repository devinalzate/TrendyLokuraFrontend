import { Component, inject } from '@angular/core';
import { Alertas as AlertasServicio } from '../core/errores/alertas';

/** Alertas propias en la parte superior: una tarjeta pequeña por mensaje. */
@Component({
  selector: 'app-alertas',
  template: `
    <div class="alertas" aria-live="polite">
      @for (a of alertas.lista(); track a.id) {
        <div class="alert alert-{{ a.tipo }} alert-dismissible shadow-sm mb-2" role="alert">
          {{ a.mensaje }}
          <button type="button" class="btn-close" aria-label="Cerrar" (click)="alertas.cerrar(a.id)"></button>
        </div>
      }
    </div>
  `,
  styles: `
    .alertas {
      position: fixed;
      top: 0.75rem;
      left: 50%;
      transform: translateX(-50%);
      z-index: 2000;
      width: min(36rem, calc(100% - 2rem));
    }
  `,
})
export class Alertas {
  protected readonly alertas = inject(AlertasServicio);
}
