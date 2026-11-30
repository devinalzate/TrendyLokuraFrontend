import { Component, computed, input } from '@angular/core';

/** "Foto" del empleado: círculo arena con la inicial en vino. */
@Component({
  selector: 'app-inicial',
  template: `<span class="inicial" [style.--tam]="tamano()" aria-hidden="true">{{ letra() }}</span>`,
  styles: `
    .inicial {
      --tam: 2.5rem;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: var(--tam);
      height: var(--tam);
      border-radius: 50%;
      background: var(--tl-arena);
      color: var(--tl-vino);
      font-weight: 700;
      font-size: calc(var(--tam) * 0.45);
      flex-shrink: 0;
    }
  `,
})
export class Inicial {
  readonly nombre = input.required<string>();
  readonly tamano = input('2.5rem');
  protected readonly letra = computed(() => this.nombre().trim().charAt(0).toUpperCase() || '?');
}
