import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { Alertas } from './alertas';

export const MENSAJE_SIN_CONEXION =
  'No se pudo conectar con el servidor. Verifica que el backend esté en ejecución.';
export const MENSAJE_500 = 'Ocurrió un error en el servidor. Intenta de nuevo más tarde.';

/** Texto que se le muestra al usuario para un error HTTP. */
export function mensajeDeError(e: unknown): string {
  if (!(e instanceof HttpErrorResponse)) return 'Ocurrió un error inesperado.';
  if (e.status === 0) return MENSAJE_SIN_CONEXION;
  // Ante un 500 no se exponen detalles internos.
  if (e.status >= 500) return MENSAJE_500;
  let cuerpo: unknown = e.error;
  if (typeof cuerpo === 'string') {
    try {
      cuerpo = JSON.parse(cuerpo);
    } catch {
      /* cuerpo no JSON */
    }
  }
  const texto = (cuerpo as { error?: unknown } | null)?.error;
  return typeof texto === 'string' && texto.trim() ? texto : `Error ${e.status} en la petición.`;
}

/** Convierte cada error del backend {status, error, constraint} en una alerta roja. */
export const erroresInterceptor: HttpInterceptorFn = (req, next) => {
  const alertas = inject(Alertas);
  return next(req).pipe(
    catchError((e: unknown) => {
      alertas.error(mensajeDeError(e));
      return throwError(() => e);
    }),
  );
};
