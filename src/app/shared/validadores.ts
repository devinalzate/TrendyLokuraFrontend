import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/**
 * Validadores con las mismas reglas del contrato v2 (formatos, rangos, obligatorios).
 * Cada error lleva su mensaje para mostrarlo junto al campo.
 */

const INT_MAX = 2147483647;
const INT_MIN = -2147483648;

function vacio(v: unknown): boolean {
  return v === null || v === undefined || v === '';
}

/** Entero dentro del rango de INT (Java Integer). */
export const entero: ValidatorFn = (c: AbstractControl): ValidationErrors | null => {
  if (vacio(c.value)) return null;
  const n = Number(c.value);
  if (!Number.isInteger(n)) return { mensaje: 'Debe ser un número entero.' };
  if (n < INT_MIN || n > INT_MAX) return { mensaje: 'El número está fuera de rango.' };
  return null;
};

/** Número con como máximo `decimales` decimales y `digitosTotales` dígitos (NUMERIC(p, s)). */
export function numerico(digitosTotales: number, decimales: number): ValidatorFn {
  return (c) => {
    if (vacio(c.value)) return null;
    const n = Number(c.value);
    if (!Number.isFinite(n)) return { mensaje: 'Debe ser un número.' };
    const [ent, dec = ''] = Math.abs(n).toString().split('.');
    if (dec.length > decimales) return { mensaje: `Máximo ${decimales} decimales.` };
    if (ent.replace(/^0+/, '').length > digitosTotales - decimales) {
      return { mensaje: 'El número es demasiado grande.' };
    }
    return null;
  };
}

export function mayorQue(minimo: number): ValidatorFn {
  return (c) =>
    vacio(c.value) || Number(c.value) > minimo ? null : { mensaje: `Debe ser mayor que ${minimo}.` };
}

/** Mayor o igual que `minimo`. */
export function minimo(min: number): ValidatorFn {
  return (c) =>
    vacio(c.value) || Number(c.value) >= min ? null : { mensaje: `Debe ser ${min} o mayor.` };
}

export function entre(minimo: number, maximo: number): ValidatorFn {
  return (c) => {
    if (vacio(c.value)) return null;
    const n = Number(c.value);
    return n >= minimo && n <= maximo ? null : { mensaje: `Debe estar entre ${minimo} y ${maximo}.` };
  };
}

export const obligatorio: ValidatorFn = (c) =>
  vacio(c.value) || (typeof c.value === 'string' && !c.value.trim())
    ? { mensaje: 'Este campo es obligatorio.' }
    : null;

export function maximoCaracteres(n: number): ValidatorFn {
  return (c) =>
    typeof c.value === 'string' && c.value.length > n ? { mensaje: `Máximo ${n} caracteres.` } : null;
}

/** Cédula como texto de 6 a 15 dígitos (chk_empleados_cedula_num, chk_venta_cliente_num). */
export const cedula: ValidatorFn = (c) =>
  vacio(c.value) || /^[0-9]{6,15}$/.test(String(c.value))
    ? null
    : { mensaje: 'Debe tener entre 6 y 15 dígitos, sin puntos ni espacios.' };

/** Formato `%@%.%` (chk_empleados_correo_formato). */
export const correo: ValidatorFn = (c) =>
  vacio(c.value) || /@.*\./.test(String(c.value))
    ? null
    : { mensaje: 'Debe tener el formato nombre@dominio.ext.' };

/** Valor que no puede repetirse entre los existentes (UNIQUE). */
export function unico(existentes: () => string[], mensaje: string): ValidatorFn {
  return (c) => {
    if (vacio(c.value)) return null;
    const v = String(c.value).trim().toLowerCase();
    return existentes().some((e) => e.trim().toLowerCase() === v) ? { mensaje } : null;
  };
}

/** Id que no puede repetirse (PK). */
export function idLibre(existentes: () => (string | number)[], mensaje: string): ValidatorFn {
  return (c) => {
    if (vacio(c.value)) return null;
    return existentes().some((e) => String(e) === String(c.value).trim()) ? { mensaje } : null;
  };
}

