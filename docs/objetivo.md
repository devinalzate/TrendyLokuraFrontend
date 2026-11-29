# Objetivo principal

> **Estado (2026-11-29):** borrador para revisión, a partir de la conversación sobre pantallas e interfaz. Lo marcado **Por confirmar** no se ha aprobado.

## Objetivo general

Ofrecer a un administrador de Trendy Lokura una aplicación web que sirva como **fuente de verdad** de sus sedes, empleados y productos, y que le permita consultar, registrar, modificar y eliminar esa información sobre la API REST del backend.

## Objetivos específicos

1. Mostrar en el inicio los indicadores de ventas: producto más vendido, las 3 sedes con menos ventas, el total de ventas y el empleado que más vende, con acceso directo al detalle de cada uno.
2. Gestionar las **sedes**: listarlas, ver su administrador, sus ventas y sus empleados, y registrarlas, editarlas y eliminarlas.
3. Gestionar los **empleados**: buscarlos y filtrarlos por sede y por número de ventas, ver su detalle (incluidos su comisión y su acumulado de ventas), y registrarlos, editarlos y eliminarlos.
4. Gestionar los **productos**: filtrarlos por categoría, ver en qué sedes tienen stock y cómo se venden en cada una, y registrarlos, editarlos y eliminarlos junto con su stock, sus categorías y sus proveedores.
5. **Por confirmar:** registrar y gestionar las ventas, comisiones y acumulados desde la sección de Empleados (ver la propuesta en `spec.md`, sección 2.5).
6. Respetar las reglas del contrato v2 y la regla de la sede de una venta, validando los formularios antes de enviarlos y explicando al usuario los errores del backend.

## Usuarios de la aplicación

- **Administrador:** único rol. El contrato v2 no tiene login ni roles, así que quien abre la aplicación puede ver y modificar toda la información.

## Fuera de alcance

> **Por confirmar:** se derivan de los límites del contrato v2 y de lo decidido en la conversación.

- Inicio de sesión, roles y permisos.
- Gestión de clientes: `venta.id_cliente` es solo una cédula, no hay tabla de clientes.
- Cálculo del monto de las comisiones: `comisiones` no guarda monto ni tasa.
- Descuento automático de stock al registrar ventas.
- Edad de los empleados: el modelo no tiene ese dato.
- Cambios al modelo de datos o al backend.
