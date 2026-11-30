import { Injectable, signal } from '@angular/core';

export type TipoAlerta = 'danger' | 'success' | 'warning';

export interface Alerta {
  id: number;
  tipo: TipoAlerta;
  mensaje: string;
}

/**
 * Alertas propias de la aplicación (no los diálogos del navegador).
 * Se muestran arriba como tarjetas; los errores usan fondo rojo claro (danger).
 */
@Injectable({ providedIn: 'root' })
export class Alertas {
  private siguienteId = 1;
  readonly lista = signal<Alerta[]>([]);

  error(mensaje: string): void {
    this.mostrar('danger', mensaje);
  }

  exito(mensaje: string): void {
    this.mostrar('success', mensaje, 4000);
  }

  aviso(mensaje: string): void {
    this.mostrar('warning', mensaje, 8000);
  }

  cerrar(id: number): void {
    this.lista.update((l) => l.filter((a) => a.id !== id));
  }

  private mostrar(tipo: TipoAlerta, mensaje: string, duracionMs?: number): void {
    // Evita repetir la misma alerta (por ejemplo, 9 colecciones sin conexión).
    if (this.lista().some((a) => a.tipo === tipo && a.mensaje === mensaje)) return;
    const id = this.siguienteId++;
    this.lista.update((l) => [...l, { id, tipo, mensaje }]);
    if (duracionMs) setTimeout(() => this.cerrar(id), duracionMs);
  }
}
