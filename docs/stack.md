# Stack tecnológico

> **Estado (2026-11-29):** acordado con el equipo. Versiones revisadas en npm ese día.

| Tecnología | Versión | Notas |
|---|---|---|
| Node.js | **24 LTS** (24.18.1 o posterior; probado con 24.22.3) | Angular 22 exige Node `^22.22.3`, `^24.15.0` o `>=26`. Un Node 22 anterior a 22.22.3 no sirve. |
| npm | 11.x | Viene con Node 24. Se sube `package-lock.json` para que todos instalen las mismas versiones. |
| Angular y Angular CLI | **22.3.0** | Última estable. |
| Vite | 8.3.8, **incluido en Angular** | El builder `@angular/build` ya usa Vite y esbuild para el servidor de desarrollo y el build. No se instala ni se configura aparte. |
| Vitest | 5.x | Ejecutor de pruebas de Angular (`ng test`). Angular 22 acepta Vitest 4 o 5. |
| Bootstrap | **5.3.9** | Bootstrap 6 sigue en alfa. |
| ng-bootstrap | **21.0.0** | Componentes de Bootstrap hechos para Angular: modales (pop-ups), *offcanvas* (menú lateral), paginación y alertas. Compatible con Angular 22. Requiere `@popperjs/core` y `@angular/localize`. |
| TypeScript | 6.0.x | La que instala Angular 22. |
| Prettier | 3.x | Formato de código; configuración en `.prettierrc` (generada por el CLI). |
| Configuración | `environment.ts` | Archivos de entorno nativos de Angular, en lugar de `.env`. |

## Por qué ng-bootstrap y no el JavaScript de Bootstrap

El JavaScript de Bootstrap manipula el DOM por fuera de Angular. ng-bootstrap ofrece los mismos componentes con el aspecto de Bootstrap, pero manejados por Angular.
