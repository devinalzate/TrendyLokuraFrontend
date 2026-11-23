import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'inicio' },
  { path: 'inicio', title: 'Inicio · Trendy Lokura', loadComponent: () => import('./features/inicio/inicio').then((m) => m.Inicio) },
  { path: 'sedes', title: 'Sedes · Trendy Lokura', loadComponent: () => import('./features/sedes/sedes').then((m) => m.Sedes) },
  { path: 'empleados', title: 'Empleados · Trendy Lokura', loadComponent: () => import('./features/empleados/empleados').then((m) => m.Empleados) },
  { path: 'productos', title: 'Productos · Trendy Lokura', loadComponent: () => import('./features/productos/productos').then((m) => m.Productos) },
  { path: '**', redirectTo: 'inicio' },
];
