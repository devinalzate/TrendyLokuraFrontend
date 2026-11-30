import { Component, inject, OnInit, TemplateRef } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { Datos } from './core/api/datos';
import { Alertas } from './shared/alertas';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Alertas],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit {
  private readonly offcanvas = inject(NgbOffcanvas);
  protected readonly datos = inject(Datos);

  protected readonly secciones = [
    { ruta: '/inicio', nombre: 'Inicio' },
    { ruta: '/sedes', nombre: 'Sedes' },
    { ruta: '/empleados', nombre: 'Empleados' },
    { ruta: '/productos', nombre: 'Productos' },
  ];

  ngOnInit(): void {
    void this.datos.recargar();
  }

  protected abrirMenu(menu: TemplateRef<unknown>): void {
    this.offcanvas.open(menu, { panelClass: 'menu-lateral', ariaLabelledBy: 'menu-titulo' });
  }
}
