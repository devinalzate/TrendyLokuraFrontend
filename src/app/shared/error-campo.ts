import { Component, computed, effect, input, signal } from '@angular/core';
import { AbstractControl } from '@angular/forms';

/** Muestra el mensaje del primer error de un campo, cuando ya se tocó. */
@Component({
  selector: 'app-error-campo',
  template: `
    @if (mensaje(); as m) {
      <div class="invalid-feedback d-block">{{ m }}</div>
    }
  `,
})
export class ErrorCampo {
  readonly control = input<AbstractControl | null>(null);

  /** Cambia con cada evento del control (valor, estado, tocado), para recalcular el mensaje. */
  private readonly version = signal(0);

  constructor() {
    effect((alLimpiar) => {
      const c = this.control();
      if (!c) return;
      const sub = c.events.subscribe(() => this.version.update((v) => v + 1));
      alLimpiar(() => sub.unsubscribe());
    });
  }

  protected readonly mensaje = computed(() => {
    this.version();
    const c = this.control();
    if (!c || !c.invalid || !(c.touched || c.dirty)) return null;
    return (c.errors?.['mensaje'] as string | undefined) ?? 'Valor no válido.';
  });
}
