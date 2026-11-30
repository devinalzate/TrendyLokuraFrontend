import { Component, inject, Injectable, signal } from '@angular/core';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';

@Component({
  selector: 'app-confirmacion',
  template: `
    <div class="modal-header">
      <h2 class="modal-title h5">{{ titulo() }}</h2>
      <button type="button" class="btn-close btn-close-white" aria-label="Cerrar" (click)="modal.dismiss()"></button>
    </div>
    <div class="modal-body">
      <p class="mb-0">{{ mensaje() }}</p>
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-outline-secondary" (click)="modal.dismiss()">Cancelar</button>
      <button type="button" class="btn btn-danger" (click)="modal.close(true)">{{ boton() }}</button>
    </div>
  `,
})
export class ConfirmacionModal {
  protected readonly modal = inject(NgbActiveModal);
  readonly titulo = signal('');
  readonly mensaje = signal('');
  readonly boton = signal('Eliminar');
}

/** Pide confirmación antes de eliminar (nunca con los diálogos del navegador). */
@Injectable({ providedIn: 'root' })
export class Confirmacion {
  private readonly modales = inject(NgbModal);

  async preguntar(titulo: string, mensaje: string, boton = 'Eliminar'): Promise<boolean> {
    const ref = this.modales.open(ConfirmacionModal, { centered: true });
    const c = ref.componentInstance as ConfirmacionModal;
    c.titulo.set(titulo);
    c.mensaje.set(mensaje);
    c.boton.set(boton);
    try {
      return (await ref.result) === true;
    } catch {
      return false;
    }
  }
}
