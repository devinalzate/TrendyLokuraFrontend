# Especificaciones del proyecto

> **Estado (2026-11-29):** revisado con el equipo. El detalle de cada pantalla está en [`spec.md`](spec.md).

## Requisitos funcionales

### Navegación
- **RF-01.** La aplicación muestra un recuadro principal a pantalla completa con el contenido de la sección activa.
- **RF-02.** Un menú lateral, que se despliega con un ícono de tres líneas, da acceso a Inicio, Sedes, Empleados y Productos.

### Inicio
- **RF-03.** Muestra en una cuadrícula de 2×2: el producto más vendido, las 3 sedes con menos ventas, el número total de ventas y el empleado que más vende.
- **RF-04.** Cada tarjeta, salvo la del total, tiene "ver detalles" que lleva a la sección correspondiente con el registro ya abierto o resaltado.
- **RF-05.** Si no hay ventas registradas, todas las tarjetas muestran 0. Los empates se resuelven por orden de id (gana el menor).

### Sedes
- **RF-06.** Lista las sedes como tarjetas (nombre e id), ordenadas por nombre, con paginación de 20.
- **RF-07.** Al llegar desde Inicio, las 3 sedes con menos ventas aparecen primero y resaltadas.
- **RF-08.** El detalle de una sede muestra su administrador, su número de ventas y sus empleados (con enlace al detalle de cada uno).
- **RF-09.** Permite registrar, editar y eliminar sedes. El administrador solo se elige entre los empleados de la sede.

### Empleados
- **RF-10.** Lista los empleados, con paginación de 20, mostrando su inicial estilizada, su nombre y "ver detalles".
- **RF-11.** Permite buscar empleados por nombre o cédula (coincidencia parcial) y filtrarlos por sede y por un rango de número de ventas.
- **RF-12.** El detalle muestra cédula, nombre, correo, sueldo, sede, si es administrador, número de ventas, comisión y acumulado.
- **RF-13.** Permite registrar, editar y eliminar empleados. Si a un administrador se le cambia la sede, la sede anterior queda sin administrador.
- **RF-14.** Permite registrar, consultar y editar ventas (el contrato v3 no permite eliminarlas), y gestionar la comisión y el acumulado de cada empleado.

### Productos
- **RF-15.** Lista los productos como tarjetas, con paginación de 20 y filtro por categoría. Cada tarjeta muestra los datos del producto sin ids: nombre, precio y los nombres de su categoría, proveedor y sede de registro.
- **RF-16.** El detalle muestra las sedes donde el producto tiene stock, incluidas las de cantidad 0.
- **RF-17.** El detalle por sede muestra el nombre de la sede, el stock y su punto de recompra, el número de ventas del producto en esa sede y el empleado que más lo vende.
- **RF-18.** Permite crear (con stock inicial opcional), editar y eliminar productos, agregar un producto a una sede y editar su stock.
- **RF-19.** Permite registrar, editar y eliminar categorías y proveedores desde sus propios pop-ups.
- **RF-20.** Permite quitar un producto de una sede si no tiene ventas en ella.
- **RF-21.** Al registrar una venta, cada línea descuenta una unidad del stock del producto en la sede del empleado (lo hace el backend); si la cantidad es 0, el front bloquea la línea antes de enviarla.
- **RF-22.** Categoría y proveedor de un producto se eligen por separado; el proveedor puede ser distinto al de la categoría.

## Requisitos no funcionales

No se definen requisitos de idioma, adaptación a celular, navegadores soportados ni despliegue (ver "Fuera de alcance" en [`objetivo.md`](objetivo.md)).

Derivados del contrato v3:
- **RNF-01.** Validar los formularios antes de enviarlos, con las mismas reglas del contrato (formatos, rangos, obligatorios).
- **RNF-02.** Mostrar mensajes de error comprensibles y no exponer detalles internos ante un 500. Se muestra el texto `error` que envía el backend. Los errores se muestran como alertas propias en la parte superior de la pantalla (tarjeta con fondo rojo claro), no con los diálogos del navegador.
- **RNF-03.** Pedir confirmación antes de cualquier eliminación.

## Restricciones

- **Stack:** Angular, Bootstrap y, de ser posible, Vite (ver [`stack.md`](stack.md)).
- **Backend:** solo se usan los endpoints del contrato v3 (`docs/backend/contrato-endpoints-v3.md`); no se inventan endpoints ni campos.
- **Datos:** JSON en snake_case; cédulas como texto; decimales como número.
- **Identificadores:** los de sedes, proveedores, categorías, productos, comisiones y ventas los genera el backend (enviarlos da 400); la cédula del empleado la escribe el usuario. La PK solo va en la ruta en PUT y no se puede modificar.
- **Actualizaciones:** PUT completo con todos los campos no PK; no hay PATCH.
- **Consultas:** filtros solo por igualdad exacta y sin paginación; la búsqueda parcial, la paginación y los cálculos se hacen en el front.
- **Transacciones:** cada petición es una transacción independiente (una venta con varias líneas es una sola petición); las operaciones de varias peticiones deben informar fallos parciales.
- **Sin eliminación de ventas ni comisiones:** el contrato v3 responde 405.
- **Orden de registro:** sede (sin administrador) → empleado → asignar administrador → proveedor → categoría → producto → stock → venta → acumulado → comisión.
- **Historial:** ante un 409 por dependencias, no borrar registros relacionados para forzar la eliminación.
- **Estilo visual:** paleta aprobada en [`spec.md`](spec.md), sección 3. Los cambios los aprueba la compañera encargada del estilo.

## Supuestos y dependencias del backend

### Supuestos
- **Regla de la sede de una venta:** la sede de una venta es la del empleado, y la venta es válida si esa sede tiene stock del producto. La define el equipo; desde el v3 el backend la aplica al registrar (409 sin existencias). Al registrar, la sede además debe tener al menos una unidad. El front la verifica por su cuenta: detecta y señala las ventas que no la cumplen (que siguen contando en los indicadores). Cómo corregirlas está pendiente (spec, sección 9).
- Cada línea de `venta` cuenta como una unidad vendida, porque `venta` no tiene cantidad.
- Los indicadores de ventas se calculan sobre `venta`, no sobre `ventas_por_empleado`.
- `productos.id_sede` es la sede de registro del producto y no interviene en la regla de la sede.

### Dependencias
- **CORS:** el v3 lo configura con `CORS_ALLOWED_ORIGINS`; debe incluir `http://localhost:4200`.
- **Descuento:** confirmar si `descuento` es un porcentaje.
- **Estado del backend:** el contrato v3 está implementado y corre con PostgreSQL 17 en Docker (`compose.yaml` del backend).
- **Endpoints nuevos del v3** (reportes, stock bajo recompra, traslado): fuera del alcance mientras el equipo no decida usarlos.
