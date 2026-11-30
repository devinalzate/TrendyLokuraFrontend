# Trendy Lokura — Documentación de endpoints REST

> **Reemplazado por [`contrato-endpoints-v3.md`](contrato-endpoints-v3.md)** (2026-11-29). Se conserva como referencia histórica.

*Versión documental 2.0  |  Noviembre de 2026*

*Contrato técnico de los tres bloques • 45 operaciones CRUD • PostgreSQL / Spring Boot*

### Convenciones generales

| **Aspecto** | **Contrato** |
|---|---|
| Ruta base | /api; recursos en plural, salvo stock; guiones entre palabras. |
| Identificadores | PK en ruta; compuestas en el orden indicado. POST recibe IDs; PUT no los admite en JSON. |
| Filtros | GET de colección: igualdad por cualquier columna; combinación AND; orden por PK. Sin paginación; sin filtro IS NULL. |
| JSON | snake_case; INT numérico entero; VARCHAR texto; NUMERIC número decimal (BigDecimal). |
| POST / PUT | POST aplica DEFAULT solo si se omite el campo. PUT reemplaza todos los campos no PK; no aplica DEFAULT. |
| Respuestas | 200 consulta/actualización, 201 creación, 204 eliminación sin cuerpo. Lista vacía: 200 []. |
| Errores | 400 validación o FK inexistente al escribir; 404 inexistente; 409 duplicado o RESTRICT; 500 acceso a BD. |
| Transporte | http://localhost:8080; Content-Type: application/json para POST/PUT. 405 método no permitido; 415 tipo no admitido. |

### Formato de error

```json
{
  "status": 409,
  "error": "No se puede eliminar: existen registros relacionados.",
  "constraint": "fk_productos_categoria"
}
```

constraint es null cuando PostgreSQL no informa un nombre o el error se origina en la API. Los ejemplos son ilustrativos y requieren datos relacionados existentes.

### Alcance y fuentes

Estándar para documentar endpoints (16/11/2026), Entregable 3 de Bases de Datos (pp. 2–18) y código del backend v1.0 (Resource, CrudService, CrudRepository, ApiErrorHandler y esquema SQL). Contrato derivado del código; ejecución contra PostgreSQL pendiente. No incluye autenticación, cálculo de comisiones ni descuento automático de stock.

---

## Fundamentos tecnológicos y alcance

El backend v1.0 constituye una API REST académica para administrar organización, catálogo, inventario y registros de ventas de Trendy Lokura. La versión documental 2.0 amplía el contrato sin modificar el código ni el esquema. El servidor procesa peticiones HTTP y devuelve representaciones JSON; PostgreSQL conserva los datos y aplica sus restricciones de integridad.

| **Tecnología** | **Función y justificación** |
|---|---|
| Java 21 | Lenguaje de implementación; permite tipado de enteros y texto, BigDecimal para importes y uso de records para las estructuras internas. |
| Spring Boot 3.5.7 | Configura servidor web, inyección de dependencias y conexión a datos mediante starters. Versión fijada en pom.xml. |
| Spring Web / MVC | Expone controladores REST, vincula parámetros de ruta y consulta, deserializa JSON y construye respuestas HTTP. |
| Spring JDBC / JdbcTemplate | Ejecuta SQL parametrizado y recupera filas. Se eligió en lugar de JPA/Hibernate para respetar el esquema existente, defaults y llaves compuestas. |
| PostgreSQL / driver JDBC | Motor relacional y conexión Java. Gestiona PK, FK, CHECK, UNIQUE y NOT NULL; Docker Compose utiliza PostgreSQL 16. |
| Jackson | Convierte JSON a JsonNode y mapas a JSON. Los números decimales se manejan como BigDecimal para evitar aproximaciones binarias. |
| Maven | Resuelve dependencias, compila y empaqueta el JAR. Se recomienda Maven 3.9 o superior. |
| OpenAPI / Swagger UI | Contrato estático openapi.json y cliente interactivo. Springdoc 2.8.13 sirve la interfaz; no se genera automáticamente el contrato. |
| Postman / Python | Colección manual de solicitudes y script smoke.py de integración HTTP con biblioteca estándar. |
| Docker / Compose y Git | Dockerfile para empaquetar el servidor y Compose para levantar PostgreSQL aislado. Git se recomienda para versionar código y documentación. |

### Decisiones y límites de implementación

No se utiliza Hibernate, Spring Data JPA ni Jakarta Validation como dependencia explícita. La validación de tipos y campos se realiza en CrudService; PostgreSQL verifica restricciones de negocio. No se incluye autenticación ni autorización en esta versión. El servidor escucha en localhost por defecto.

---

## Arquitectura y responsabilidades

Se utiliza una arquitectura por capas con nueve controladores especializados y un servicio y repositorio compartidos. Esto evita repetir la misma lógica CRUD para cada tabla; Resource define los metadatos permitidos de cada recurso.

| **Capa / archivo** | **Responsabilidad** |
|---|---|
| Cliente: frontend, Swagger o Postman | Construye método, URI, parámetros y JSON; interpreta el código HTTP y el cuerpo. |
| controller/*Controller.java | @RestController y @RequestMapping definen el recurso. @GetMapping, @PostMapping, @PutMapping y @DeleteMapping seleccionan la operación. |
| service/CrudService.java | Convierte tipos, valida nombres de campos, comprueba las PK y prepara los valores. Las escrituras se ejecutan con @Transactional. |
| model/Resource.java | Enum con tabla, columnas, tipo INT/TEXT/DECIMAL, claves y presencia de DEFAULT. Limita los identificadores SQL aceptados. |
| repository/CrudRepository.java | Construye SELECT, INSERT, UPDATE y DELETE con JdbcTemplate. Los valores se enlazan con marcadores ? y no se concatenan al SQL. |
| PostgreSQL | Persiste cambios, verifica integridad y aplica RESTRICT, CASCADE o SET NULL. |
| api/ApiErrorHandler.java | @RestControllerAdvice transforma excepciones de la API y SQLSTATE a respuestas uniformes en español. |

### Flujo de una petición

Cliente HTTP → controlador → servicio → repositorio → PostgreSQL → repositorio → servicio → controlador → respuesta JSON. Si se produce un error, el manejador central devuelve el estado y la restricción informada por PostgreSQL.

### Ejemplo trazable: registrar un producto

```http
POST /api/productos llega a ProductosController.create. CrudService identifica Resource.PRODUCTOS, exige un objeto JSON, acepta exclusivamente columnas conocidas y convierte precio a BigDecimal. CrudRepository realiza INSERT ... RETURNING con parámetros. PostgreSQL valida las FK de categoría, proveedor y sede, la PK, el nombre único por categoría y el precio positivo. Si el INSERT es válido, se devuelve 201 con la fila realmente persistida; si falla una restricción, se revierte la escritura y se devuelve el error correspondiente.
```

### Transacciones e integridad

Las consultas están marcadas como de solo lectura; crear, actualizar y borrar son transacciones de escritura. Cada petición de escritura tiene su propia transacción. No existe una transacción conjunta que englobe varias peticiones HTTP de venta, stock y comisión. Los cambios en cascada pertenecen a la misma operación SQL.

---

## Cómo interpretar y utilizar los endpoints

Un endpoint es la combinación de un método HTTP y una ruta que identifica una operación de la API. Por ejemplo, GET /api/productos/101 consulta un producto, mientras PUT /api/productos/101 modifica el mismo recurso. Una ruta base identifica una colección; una ruta con la llave primaria identifica un registro.

| **Método** | **Semántica y comportamiento del proyecto** |
|---|---|
| GET colección | SELECT de todas las columnas; filtros opcionales de igualdad unidos con AND; orden por PK. Sin coincidencias retorna 200 y []. No cambia datos. |
| GET individual | SELECT con todas las columnas de la PK. Retorna un objeto o 404 si no existe. Para stock y venta se necesitan ambos identificadores. |
| POST | Recibe el identificador y atributos en JSON, crea una fila mediante INSERT ... RETURNING y retorna 201. Repetir un ID genera 409. No es idempotente. |
| PUT | Actualización completa de campos no PK mediante UPDATE ... RETURNING. La PK se obtiene de la ruta; no se admite en el JSON. No crea filas inexistentes; devuelve 404. |
| DELETE | Borra la fila identificada por su PK. Devuelve 204 sin cuerpo, 404 si no existe o 409 si una FK impide borrarla. Repetir el borrado no vuelve a modificar el estado. |

### Parámetros, cuerpo y tipos

Los parámetros de ruta identifican un registro, por ejemplo /api/stock/101/102. Los parámetros query filtran una colección, por ejemplo /api/productos?id_sede=101&id_categoria=101. Para POST y PUT se utiliza Content-Type: application/json. GET y DELETE no requieren cuerpo. Los nombres de campos coinciden con las columnas SQL en snake_case.

INT exige enteros JSON dentro del rango de Java Integer. VARCHAR requiere cadenas JSON, incluso las cédulas. NUMERIC se representa como número JSON y BigDecimal. Los filtros llegan como texto en la URL y se convierten según el metadato. Los filtros son de igualdad exacta, no búsquedas parciales ni rangos; no se admite IS NULL.

### Omisión, null y valores por defecto

En POST, omitir cantidad de stock o descuento de venta y ventas_por_empleado activa DEFAULT 0. Enviar null explícitamente no activa el DEFAULT. En PUT deben enviarse todos los campos no PK que sean NOT NULL; omitir un campo nullable lo deja en null. No existe PATCH ni actualización parcial. Una colección vacía no es un error 404.

---

## Integridad, errores y comunicación con el cliente

El contrato diferencia errores de formato de errores de base de datos. El atributo constraint conserva el nombre de PostgreSQL cuando existe; los errores de API y los NOT NULL sin nombre reportado utilizan null.

| **HTTP / SQLSTATE** | **Causa y tratamiento** |
|---|---|
| 400 / 23514 | CHECK incumplido, por ejemplo precio <= 0. El cliente debe corregir el valor. |
| 400 / 23502 | NOT NULL incumplido; el mensaje identifica la columna si PostgreSQL la reporta. |
| 400 / 23503 | FK inexistente al crear o actualizar; seleccionar un registro padre válido. |
| 400 / 22001, 22003, 22P02 | Longitud, rango o representación inválidos. También 400 para JSON incorrecto, campo desconocido o PK en PUT. |
| 404 / API | Registro inexistente en GET individual, PUT o DELETE; también ruta no encontrada. |
| 409 / 23505 | PK o UNIQUE duplicada; usar identificadores o valores únicos. |
| 409 / 23503 en DELETE | FK bloquea eliminación; conservar o resolver las dependencias de acuerdo con las reglas del negocio. |
| 405 / 415 | Método no admitido o tipo de contenido no soportado. |
| 500 | Error de acceso a datos no clasificado. No exponer detalles internos al usuario. |

### Reglas de eliminación

RESTRICT conserva registros dependientes y puede bloquear la operación. CASCADE elimina automáticamente las filas de stock cuando se elimina su producto, siempre que no haya otros bloqueos. SET NULL permite que una sede sobreviva a la eliminación de su administrador. Todas las FK documentadas tienen ON UPDATE CASCADE, aunque la API no ofrece cambios de PK. Las restricciones y los efectos se ejecutan en PostgreSQL.

### Responsabilidad del frontend

Validar formularios antes de enviar, mantener las cédulas como texto, usar los códigos HTTP para decidir el flujo y mostrar mensajes de error comprensibles. Ante 409 por dependencia no se debe borrar automáticamente el historial para forzar la eliminación. Para 204 no se debe intentar deserializar un cuerpo JSON.

---

## Configuración, ejecución y pruebas

### Entorno de desarrollo

Requisitos: JDK 21, Maven 3.9+, PostgreSQL accesible y un editor como VS Code o IntelliJ. Verificar con java -version y mvn -version. Desde la raíz del proyecto, configurar las variables en PowerShell:

```powershell
$env:DB_URL = "jdbc:postgresql://localhost:5432/trendy_lokura"
$env:DB_USER = "postgres"
$env:DB_PASSWORD = "TU_CONTRASEÑA"
mvn spring-boot:run
```

En Linux/macOS usar export en lugar de $env:. La configuración usa PORT (8080 por defecto), SERVER_ADDRESS (127.0.0.1), DB_URL, DB_USER y DB_PASSWORD. Spring no ejecuta el SQL automáticamente. En una base existente no ejecutar los scripts de creación ni de datos demo. Para una base nueva y desechable, ejecutar 01_schema.sql y opcionalmente 02_demo.sql, o utilizar docker compose up -d db con DB_PASSWORD configurado.

### Herramientas de prueba

Swagger UI: http://localhost:8080/swagger-ui/index.html. Contrato: http://localhost:8080/openapi.json. Importar en Postman el archivo Trendy_Lokura.postman_collection.json y ajustar el servidor. Ejecutar python tests/smoke.py únicamente sobre una base vacía desechable, con el backend iniciado. El script crea registros, verifica errores y elimina sus datos de prueba.

| **Caso** | **Resultado esperado** |
|---|---|
| GET registro inexistente | 404 en cada recurso, incluidas llaves compuestas. |
| POST sede duplicada | 409 / pk_sedes. |
| POST empleado sin sueldo | 400 / NOT NULL. |
| POST producto con precio negativo | 400 / chk_productos_precio_positivo. |
| DELETE categoría referenciada | 409 / fk_productos_categoria. |
| POST stock sin cantidad; PUT stock | 201 con cantidad 0; 200 con cantidad actualizada. |
| PUT producto incluyendo PK | 400; la PK solo va en la ruta. |
| POST venta sin descuento | 201 con descuento 0. |
| DELETE venta con comisión | 409 / fk_comisiones_venta. |

**Estado:** código y contrato disponibles; compilación y pruebas de integración contra PostgreSQL pendientes de confirmación. Los resultados anteriores son expectativas del script, no resultados ejecutados.

---

## Integración de módulos y evolución del sistema

### Orden recomendado de registro

1. Crear sede con id_admin null.
2. Registrar empleado en esa sede.
3. Actualizar la sede para asignar administrador.
4. Crear proveedor.
5. Crear categoría vinculada al proveedor.
6. Crear producto con categoría, proveedor y sede existentes.
7. Registrar stock por producto y sede.
8. Registrar línea de venta.
9. Registrar acumulado de ventas por empleado.
10. Registrar comisión vinculada al acumulado y a la línea de venta.

Este orden respeta las dependencias del modelo. En una base nueva, la FK circular sedes–empleados se crea después de las tablas correspondientes. Los identificadores son asignados por el cliente y deben ser únicos según su PK.

### Consideraciones de negocio y seguridad

| **Aspecto** | **Alcance actual / propuesta futura** |
|---|---|
| Inventario | El CRUD de stock no descuenta cantidades al registrar ventas. Definir cantidad por línea y una transacción de venta antes de automatizarlo. |
| Ventas | La PK (id_venta, id_producto) representa líneas. No hay fecha, cantidad por línea ni precio histórico. No se puede calcular un total histórico confiable con el esquema actual. |
| Acumulado | La PK id_empleado solo permite un registro por empleado. Cambiarla a una clave compuesta requeriría rediseñar la FK de comisiones y una migración acordada. |
| Comisiones | Registra referencias, no monto ni tasa. Las FK no garantizan por sí mismas que el empleado de la comisión sea quien realizó la venta; definir esa regla antes de imponerla. |
| Clientes | id_cliente valida formato, no existencia; no hay entidad cliente en el entregable. |
| Seguridad | No hay login, roles ni autorización. Antes de exponer la API, incorporar seguridad, HTTPS, permisos mínimos, gestión de secretos y política CORS para el frontend. |
| Escalabilidad y auditoría | Proponer paginación, índices según consultas, pruebas automatizadas completas y reglas de anulación/auditoría de ventas. No están implementadas en v1.0. |

### Fuentes y trazabilidad

Estándar para documentar endpoints, Trendy Lokura (16 de noviembre de 2026), pp. 1–2: convenciones y fichas. Entregable 3 de Bases de Datos, pp. 2–9: diccionario; pp. 10–13: relaciones; pp. 14–18: integridad y limitaciones. Backend v1.0: pom.xml, application.properties, Resource.java, CrudService.java, CrudRepository.java, ApiErrorHandler.java, controladores, 01_schema.sql, README.md y smoke.py. Las propuestas de evolución se distinguen de las funciones implementadas.

---

## 1. Organización

#### Tabla resumen de endpoints

| **N.º** | **Método** | **Ruta** | **Descripción** |
|---|---|---|---|
| 01 | GET | `/api/sedes` | Listar sedes |
| 02 | GET | `/api/sedes/{id_sede}` | Consultar sedes |
| 03 | POST | `/api/sedes` | Registrar sedes |
| 04 | PUT | `/api/sedes/{id_sede}` | Actualizar sedes |
| 05 | DELETE | `/api/sedes/{id_sede}` | Eliminar sedes |
| 06 | GET | `/api/empleados` | Listar empleados |
| 07 | GET | `/api/empleados/{cedula}` | Consultar empleados |
| 08 | POST | `/api/empleados` | Registrar empleados |
| 09 | PUT | `/api/empleados/{cedula}` | Actualizar empleados |
| 10 | DELETE | `/api/empleados/{cedula}` | Eliminar empleados |

Cada ficha a continuación identifica las tablas, parámetros, campos de entrada y salida, ejemplos y restricciones aplicables.

---

### 01 · `GET /api/sedes`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Lista los registros de sedes. |
| Tabla(s) | sedes |
| Parámetros de ruta / query | Query opcional: id_sede, nombre, id_admin; igualdad. |
| Respuesta exitosa | 200 OK |

**Funcionamiento:** Consulta de colección para sede comercial y asignación de administrador. El servicio convierte los filtros y el repositorio ejecuta SELECT sobre sedes; combina condiciones con AND, ordena por id_sede y devuelve una lista (vacía si no hay coincidencias).

#### Tipos de filtros (todos opcionales)

- `id_sede`: número / INT
- `nombre`: texto / VARCHAR(80)
- `id_admin`: texto / VARCHAR(15)

#### Cuerpo de la petición

Ninguno.

#### Ejemplo de petición

```http
GET /api/sedes?id_sede=101
```

#### Campos de respuesta

| **Campo** | **Tipo JSON / SQL** | **Nulabilidad** |
|---|---|---|
| id_sede | número / INT | No admite null |
| nombre | texto / VARCHAR(80) | No admite null |
| id_admin | texto / VARCHAR(15) | Admite null |

#### Ejemplo de respuesta

```json
[
  {
    "id_sede": 101,
    "nombre": "Trendy Bogotá Demo",
    "id_admin": null
  }
]
```

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 02 · `GET /api/sedes/{id_sede}`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Consulta un registro de sedes. |
| Tabla(s) | sedes |
| Parámetros de ruta / query | Ruta: id_sede (número / INT) |
| Respuesta exitosa | 200 OK |

**Funcionamiento:** Consulta individual de sede comercial y asignación de administrador. La ruta identifica la fila por id_sede; se ejecuta SELECT con todas las columnas de la clave y se devuelve un objeto o 404.

#### Cuerpo de la petición

Ninguno.

#### Ejemplo de petición

```http
GET /api/sedes/101
```

#### Campos de respuesta

| **Campo** | **Tipo JSON / SQL** | **Nulabilidad** |
|---|---|---|
| id_sede | número / INT | No admite null |
| nombre | texto / VARCHAR(80) | No admite null |
| id_admin | texto / VARCHAR(15) | Admite null |

#### Ejemplo de respuesta

```json
{
  "id_sede": 101,
  "nombre": "Trendy Bogotá Demo",
  "id_admin": null
}
```

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 404 | Registro no encontrado | `null` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 03 · `POST /api/sedes`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Registra un nuevo registro de sedes. |
| Tabla(s) | sedes |
| Parámetros de ruta / query | Ninguno |
| Respuesta exitosa | 201 Created |

**Funcionamiento:** Creación mediante INSERT ... RETURNING en sedes. La sede puede crearse sin administrador; si se informa, debe existir el empleado y no administrar otra sede. El objeto de respuesta representa la fila persistida, incluidos los defaults.

#### Cuerpo de la petición

| **Campo** | **Tipo JSON / SQL** | **Oblig.** | **Regla** |
|---|---|---|---|
| id_sede | número / INT | Sí | PK: pk_sedes; NOT NULL |
| nombre | texto / VARCHAR(80) | Sí | NOT NULL; uq_sedes_nombre  (nombre) |
| id_admin | texto / VARCHAR(15) | No | Admite NULL; uq_sedes_admin  (id_admin); fk_sedes_admin → empleados(cedula) |

#### Ejemplo de petición

```json
{
  "id_sede": 101,
  "nombre": "Trendy Bogotá Demo",
  "id_admin": null
}
```

#### Campos de respuesta

| **Campo** | **Tipo JSON / SQL** | **Nulabilidad** |
|---|---|---|
| id_sede | número / INT | No admite null |
| nombre | texto / VARCHAR(80) | No admite null |
| id_admin | texto / VARCHAR(15) | Admite null |

#### Ejemplo de respuesta

```json
{
  "id_sede": 101,
  "nombre": "Trendy Bogotá Demo",
  "id_admin": null
}
```

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 400 | Campo obligatorio nulo/omitido o valor fuera de rango SQL | `null` |
| 400 | No existe empleados para id_admin | `fk_sedes_admin` |
| 409 | Llave primaria duplicada | `pk_sedes` |
| 409 | Duplicado en UNIQUE (nombre) | `uq_sedes_nombre` |
| 409 | Duplicado en UNIQUE (id_admin) | `uq_sedes_admin` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 04 · `PUT /api/sedes/{id_sede}`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Reemplaza los campos no PK de un registro de sedes. |
| Tabla(s) | sedes |
| Parámetros de ruta / query | Ruta: id_sede (número / INT) |
| Respuesta exitosa | 200 OK |

**Funcionamiento:** Actualización completa mediante UPDATE ... RETURNING sobre sedes, utilizando id_sede de la ruta. Puede quedar sin administrador si id_admin se omite; los empleados y proveedores vinculados no se modifican. Si no existe la fila, responde 404.

#### Cuerpo de la petición

| **Campo** | **Tipo JSON / SQL** | **Oblig.** | **Regla** |
|---|---|---|---|
| nombre | texto / VARCHAR(80) | Sí | NOT NULL; uq_sedes_nombre  (nombre) |
| id_admin | texto / VARCHAR(15) | No | Admite NULL; uq_sedes_admin  (id_admin); fk_sedes_admin → empleados(cedula) |

#### Ejemplo de petición

```json
{
  "nombre": "Trendy Bogotá Demo",
  "id_admin": null
}
```

#### Campos de respuesta

| **Campo** | **Tipo JSON / SQL** | **Nulabilidad** |
|---|---|---|
| id_sede | número / INT | No admite null |
| nombre | texto / VARCHAR(80) | No admite null |
| id_admin | texto / VARCHAR(15) | Admite null |

#### Ejemplo de respuesta

```json
{
  "id_sede": 101,
  "nombre": "Trendy Bogotá Demo",
  "id_admin": null
}
```

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 400 | Campo obligatorio nulo/omitido o valor fuera de rango SQL | `null` |
| 400 | No existe empleados para id_admin | `fk_sedes_admin` |
| 409 | Duplicado en UNIQUE (nombre) | `uq_sedes_nombre` |
| 409 | Duplicado en UNIQUE (id_admin) | `uq_sedes_admin` |
| 404 | Registro no encontrado | `null` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 05 · `DELETE /api/sedes/{id_sede}`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Elimina un registro de sedes. |
| Tabla(s) | sedes |
| Parámetros de ruta / query | Ruta: id_sede (número / INT) |
| Respuesta exitosa | 204 No Content |

**Funcionamiento:** Eliminación mediante DELETE sobre sedes por id_sede. RESTRICT por empleados, proveedores, productos o stock vinculados. Una eliminación exitosa retorna 204 sin JSON.

#### Cuerpo de la petición

Ninguno.

#### Ejemplo de petición

```http
DELETE /api/sedes/101
```

#### Campos de respuesta

Ninguno (sin cuerpo).

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 404 | Registro no encontrado | `null` |
| 409 | Hay registros relacionados en empleados | `fk_empleados_sede` |
| 409 | Hay registros relacionados en proveedores | `fk_proveedores_sede` |
| 409 | Hay registros relacionados en productos | `fk_productos_sede` |
| 409 | Hay registros relacionados en stock | `fk_stock_sede` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 06 · `GET /api/empleados`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Lista los registros de empleados. |
| Tabla(s) | empleados |
| Parámetros de ruta / query | Query opcional: cedula, nombre, correo, sueldo, id_sede; igualdad. |
| Respuesta exitosa | 200 OK |

**Funcionamiento:** Consulta de colección para personal de la empresa, correo, sueldo y sede. El servicio convierte los filtros y el repositorio ejecuta SELECT sobre empleados; combina condiciones con AND, ordena por cedula y devuelve una lista (vacía si no hay coincidencias).

#### Tipos de filtros (todos opcionales)

- `cedula`: texto / VARCHAR(15)
- `nombre`: texto / VARCHAR(100)
- `correo`: texto / VARCHAR(120)
- `sueldo`: número / NUMERIC(12,2)
- `id_sede`: número / INT

#### Cuerpo de la petición

Ninguno.

#### Ejemplo de petición

```http
GET /api/empleados?cedula=1090909090
```

#### Campos de respuesta

| **Campo** | **Tipo JSON / SQL** | **Nulabilidad** |
|---|---|---|
| cedula | texto / VARCHAR(15) | No admite null |
| nombre | texto / VARCHAR(100) | No admite null |
| correo | texto / VARCHAR(120) | No admite null |
| sueldo | número / NUMERIC(12,2) | No admite null |
| id_sede | número / INT | No admite null |

#### Ejemplo de respuesta

```json
[
  {
    "cedula": "1090909090",
    "nombre": "Sara Medina",
    "correo": "sara.demo@example.com",
    "sueldo": 2500000,
    "id_sede": 101
  }
]
```

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 07 · `GET /api/empleados/{cedula}`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Consulta un registro de empleados. |
| Tabla(s) | empleados |
| Parámetros de ruta / query | Ruta: cedula (texto / VARCHAR(15)) |
| Respuesta exitosa | 200 OK |

**Funcionamiento:** Consulta individual de personal de la empresa, correo, sueldo y sede. La ruta identifica la fila por cedula; se ejecuta SELECT con todas las columnas de la clave y se devuelve un objeto o 404.

#### Cuerpo de la petición

Ninguno.

#### Ejemplo de petición

```http
GET /api/empleados/1090909090
```

#### Campos de respuesta

| **Campo** | **Tipo JSON / SQL** | **Nulabilidad** |
|---|---|---|
| cedula | texto / VARCHAR(15) | No admite null |
| nombre | texto / VARCHAR(100) | No admite null |
| correo | texto / VARCHAR(120) | No admite null |
| sueldo | número / NUMERIC(12,2) | No admite null |
| id_sede | número / INT | No admite null |

#### Ejemplo de respuesta

```json
{
  "cedula": "1090909090",
  "nombre": "Sara Medina",
  "correo": "sara.demo@example.com",
  "sueldo": 2500000,
  "id_sede": 101
}
```

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 404 | Registro no encontrado | `null` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 08 · `POST /api/empleados`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Registra un nuevo registro de empleados. |
| Tabla(s) | empleados |
| Parámetros de ruta / query | Ninguno |
| Respuesta exitosa | 201 Created |

**Funcionamiento:** Creación mediante INSERT ... RETURNING en empleados. La cédula es texto de 6 a 15 dígitos; el correo es único, el sueldo positivo y la sede debe existir. El objeto de respuesta representa la fila persistida, incluidos los defaults.

#### Cuerpo de la petición

| **Campo** | **Tipo JSON / SQL** | **Oblig.** | **Regla** |
|---|---|---|---|
| cedula | texto / VARCHAR(15) | Sí | PK: pk_empleados; NOT NULL; cedula ~ '^[0-9]{6,15}$' (chk_empleados_cedula_num) |
| nombre | texto / VARCHAR(100) | Sí | NOT NULL; length(trim(nombre)) > 0 (chk_empleados_nombre_no_vacio) |
| correo | texto / VARCHAR(120) | Sí | NOT NULL; uq_empleados_correo  (correo); correo LIKE '%@%.%' (chk_empleados_correo_formato) |
| sueldo | número / NUMERIC(12,2) | Sí | NOT NULL; sueldo > 0 (chk_empleados_sueldo_positivo) |
| id_sede | número / INT | Sí | NOT NULL; fk_empleados_sede → sedes(id_sede) |

#### Ejemplo de petición

```json
{
  "cedula": "1090909090",
  "nombre": "Sara Medina",
  "correo": "sara.demo@example.com",
  "sueldo": 2500000,
  "id_sede": 101
}
```

#### Campos de respuesta

| **Campo** | **Tipo JSON / SQL** | **Nulabilidad** |
|---|---|---|
| cedula | texto / VARCHAR(15) | No admite null |
| nombre | texto / VARCHAR(100) | No admite null |
| correo | texto / VARCHAR(120) | No admite null |
| sueldo | número / NUMERIC(12,2) | No admite null |
| id_sede | número / INT | No admite null |

#### Ejemplo de respuesta

```json
{
  "cedula": "1090909090",
  "nombre": "Sara Medina",
  "correo": "sara.demo@example.com",
  "sueldo": 2500000,
  "id_sede": 101
}
```

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 400 | Campo obligatorio nulo/omitido o valor fuera de rango SQL | `null` |
| 400 | Incumple: cedula ~ '^[0-9]{6,15}$' | `chk_empleados_cedula_num` |
| 400 | Incumple: length(trim(nombre)) > 0 | `chk_empleados_nombre_no_vacio` |
| 400 | Incumple: correo LIKE '%@%.%' | `chk_empleados_correo_formato` |
| 400 | Incumple: sueldo > 0 | `chk_empleados_sueldo_positivo` |
| 400 | No existe sedes para id_sede | `fk_empleados_sede` |
| 409 | Llave primaria duplicada | `pk_empleados` |
| 409 | Duplicado en UNIQUE (correo) | `uq_empleados_correo` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 09 · `PUT /api/empleados/{cedula}`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Reemplaza los campos no PK de un registro de empleados. |
| Tabla(s) | empleados |
| Parámetros de ruta / query | Ruta: cedula (texto / VARCHAR(15)) |
| Respuesta exitosa | 200 OK |

**Funcionamiento:** Actualización completa mediante UPDATE ... RETURNING sobre empleados, utilizando cedula de la ruta. Permite reasignar la sede y modificar datos laborales, sin cambiar la cédula. Si no existe la fila, responde 404.

#### Cuerpo de la petición

| **Campo** | **Tipo JSON / SQL** | **Oblig.** | **Regla** |
|---|---|---|---|
| nombre | texto / VARCHAR(100) | Sí | NOT NULL; length(trim(nombre)) > 0 (chk_empleados_nombre_no_vacio) |
| correo | texto / VARCHAR(120) | Sí | NOT NULL; uq_empleados_correo  (correo); correo LIKE '%@%.%' (chk_empleados_correo_formato) |
| sueldo | número / NUMERIC(12,2) | Sí | NOT NULL; sueldo > 0 (chk_empleados_sueldo_positivo) |
| id_sede | número / INT | Sí | NOT NULL; fk_empleados_sede → sedes(id_sede) |

#### Ejemplo de petición

```json
{
  "nombre": "Sara Medina",
  "correo": "sara.demo@example.com",
  "sueldo": 2500000,
  "id_sede": 101
}
```

#### Campos de respuesta

| **Campo** | **Tipo JSON / SQL** | **Nulabilidad** |
|---|---|---|
| cedula | texto / VARCHAR(15) | No admite null |
| nombre | texto / VARCHAR(100) | No admite null |
| correo | texto / VARCHAR(120) | No admite null |
| sueldo | número / NUMERIC(12,2) | No admite null |
| id_sede | número / INT | No admite null |

#### Ejemplo de respuesta

```json
{
  "cedula": "1090909090",
  "nombre": "Sara Medina",
  "correo": "sara.demo@example.com",
  "sueldo": 2500000,
  "id_sede": 101
}
```

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 400 | Campo obligatorio nulo/omitido o valor fuera de rango SQL | `null` |
| 400 | Incumple: cedula ~ '^[0-9]{6,15}$' | `chk_empleados_cedula_num` |
| 400 | Incumple: length(trim(nombre)) > 0 | `chk_empleados_nombre_no_vacio` |
| 400 | Incumple: correo LIKE '%@%.%' | `chk_empleados_correo_formato` |
| 400 | Incumple: sueldo > 0 | `chk_empleados_sueldo_positivo` |
| 400 | No existe sedes para id_sede | `fk_empleados_sede` |
| 409 | Duplicado en UNIQUE (correo) | `uq_empleados_correo` |
| 404 | Registro no encontrado | `null` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 10 · `DELETE /api/empleados/{cedula}`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Elimina un registro de empleados. |
| Tabla(s) | empleados |
| Parámetros de ruta / query | Ruta: cedula (texto / VARCHAR(15)) |
| Respuesta exitosa | 204 No Content |

**Funcionamiento:** Eliminación mediante DELETE sobre empleados por cedula. RESTRICT si hay ventas o acumulados; si se permite, id_admin en sedes pasa a null. Una eliminación exitosa retorna 204 sin JSON.

#### Cuerpo de la petición

Ninguno.

#### Ejemplo de petición

```http
DELETE /api/empleados/1090909090
```

#### Campos de respuesta

Ninguno (sin cuerpo).

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 404 | Registro no encontrado | `null` |
| 409 | Hay registros relacionados en venta | `fk_venta_empleado` |
| 409 | Hay registros relacionados en ventas_por_empleado | `fk_vpe_empleado` |
| 500 | Error de acceso a la base de datos | `null` |

**Efectos de eliminación:** sedes: SET NULL (fk_sedes_admin).

---

## 2. Catálogo e inventario

#### Tabla resumen de endpoints

| **N.º** | **Método** | **Ruta** | **Descripción** |
|---|---|---|---|
| 11 | GET | `/api/proveedores` | Listar proveedores |
| 12 | GET | `/api/proveedores/{id_proveedor}` | Consultar proveedores |
| 13 | POST | `/api/proveedores` | Registrar proveedores |
| 14 | PUT | `/api/proveedores/{id_proveedor}` | Actualizar proveedores |
| 15 | DELETE | `/api/proveedores/{id_proveedor}` | Eliminar proveedores |
| 16 | GET | `/api/categorias` | Listar categoria |
| 17 | GET | `/api/categorias/{id_categoria}` | Consultar categoria |
| 18 | POST | `/api/categorias` | Registrar categoria |
| 19 | PUT | `/api/categorias/{id_categoria}` | Actualizar categoria |
| 20 | DELETE | `/api/categorias/{id_categoria}` | Eliminar categoria |
| 21 | GET | `/api/productos` | Listar productos |
| 22 | GET | `/api/productos/{id_producto}` | Consultar productos |
| 23 | POST | `/api/productos` | Registrar productos |
| 24 | PUT | `/api/productos/{id_producto}` | Actualizar productos |
| 25 | DELETE | `/api/productos/{id_producto}` | Eliminar productos |
| 26 | GET | `/api/stock` | Listar stock |
| 27 | GET | `/api/stock/{id_producto}/{id_sede}` | Consultar stock |
| 28 | POST | `/api/stock` | Registrar stock |
| 29 | PUT | `/api/stock/{id_producto}/{id_sede}` | Actualizar stock |
| 30 | DELETE | `/api/stock/{id_producto}/{id_sede}` | Eliminar stock |

Cada ficha a continuación identifica las tablas, parámetros, campos de entrada y salida, ejemplos y restricciones aplicables.

---

### 11 · `GET /api/proveedores`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Lista los registros de proveedores. |
| Tabla(s) | proveedores |
| Parámetros de ruta / query | Query opcional: id_proveedor, nombre, id_sede; igualdad. |
| Respuesta exitosa | 200 OK |

**Funcionamiento:** Consulta de colección para proveedores registrados por sede. El servicio convierte los filtros y el repositorio ejecuta SELECT sobre proveedores; combina condiciones con AND, ordena por id_proveedor y devuelve una lista (vacía si no hay coincidencias).

#### Tipos de filtros (todos opcionales)

- `id_proveedor`: número / INT
- `nombre`: texto / VARCHAR(100)
- `id_sede`: número / INT

#### Cuerpo de la petición

Ninguno.

#### Ejemplo de petición

```http
GET /api/proveedores?id_proveedor=101
```

#### Campos de respuesta

| **Campo** | **Tipo JSON / SQL** | **Nulabilidad** |
|---|---|---|
| id_proveedor | número / INT | No admite null |
| nombre | texto / VARCHAR(100) | No admite null |
| id_sede | número / INT | No admite null |

#### Ejemplo de respuesta

```json
[
  {
    "id_proveedor": 101,
    "nombre": "Proveedor Demo",
    "id_sede": 101
  }
]
```

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 12 · `GET /api/proveedores/{id_proveedor}`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Consulta un registro de proveedores. |
| Tabla(s) | proveedores |
| Parámetros de ruta / query | Ruta: id_proveedor (número / INT) |
| Respuesta exitosa | 200 OK |

**Funcionamiento:** Consulta individual de proveedores registrados por sede. La ruta identifica la fila por id_proveedor; se ejecuta SELECT con todas las columnas de la clave y se devuelve un objeto o 404.

#### Cuerpo de la petición

Ninguno.

#### Ejemplo de petición

```http
GET /api/proveedores/101
```

#### Campos de respuesta

| **Campo** | **Tipo JSON / SQL** | **Nulabilidad** |
|---|---|---|
| id_proveedor | número / INT | No admite null |
| nombre | texto / VARCHAR(100) | No admite null |
| id_sede | número / INT | No admite null |

#### Ejemplo de respuesta

```json
{
  "id_proveedor": 101,
  "nombre": "Proveedor Demo",
  "id_sede": 101
}
```

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 404 | Registro no encontrado | `null` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 13 · `POST /api/proveedores`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Registra un nuevo registro de proveedores. |
| Tabla(s) | proveedores |
| Parámetros de ruta / query | Ninguno |
| Respuesta exitosa | 201 Created |

**Funcionamiento:** Creación mediante INSERT ... RETURNING en proveedores. El nombre no debe estar vacío y la sede debe existir. El objeto de respuesta representa la fila persistida, incluidos los defaults.

#### Cuerpo de la petición

| **Campo** | **Tipo JSON / SQL** | **Oblig.** | **Regla** |
|---|---|---|---|
| id_proveedor | número / INT | Sí | PK: pk_proveedores; NOT NULL |
| nombre | texto / VARCHAR(100) | Sí | NOT NULL; length(trim(nombre)) > 0 (chk_proveedores_nombre_no_vacio) |
| id_sede | número / INT | Sí | NOT NULL; fk_proveedores_sede → sedes(id_sede) |

#### Ejemplo de petición

```json
{
  "id_proveedor": 101,
  "nombre": "Proveedor Demo",
  "id_sede": 101
}
```

#### Campos de respuesta

| **Campo** | **Tipo JSON / SQL** | **Nulabilidad** |
|---|---|---|
| id_proveedor | número / INT | No admite null |
| nombre | texto / VARCHAR(100) | No admite null |
| id_sede | número / INT | No admite null |

#### Ejemplo de respuesta

```json
{
  "id_proveedor": 101,
  "nombre": "Proveedor Demo",
  "id_sede": 101
}
```

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 400 | Campo obligatorio nulo/omitido o valor fuera de rango SQL | `null` |
| 400 | Incumple: length(trim(nombre)) > 0 | `chk_proveedores_nombre_no_vacio` |
| 400 | No existe sedes para id_sede | `fk_proveedores_sede` |
| 409 | Llave primaria duplicada | `pk_proveedores` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 14 · `PUT /api/proveedores/{id_proveedor}`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Reemplaza los campos no PK de un registro de proveedores. |
| Tabla(s) | proveedores |
| Parámetros de ruta / query | Ruta: id_proveedor (número / INT) |
| Respuesta exitosa | 200 OK |

**Funcionamiento:** Actualización completa mediante UPDATE ... RETURNING sobre proveedores, utilizando id_proveedor de la ruta. Permite actualizar nombre y sede, conservando el identificador. Si no existe la fila, responde 404.

#### Cuerpo de la petición

| **Campo** | **Tipo JSON / SQL** | **Oblig.** | **Regla** |
|---|---|---|---|
| nombre | texto / VARCHAR(100) | Sí | NOT NULL; length(trim(nombre)) > 0 (chk_proveedores_nombre_no_vacio) |
| id_sede | número / INT | Sí | NOT NULL; fk_proveedores_sede → sedes(id_sede) |

#### Ejemplo de petición

```json
{
  "nombre": "Proveedor Demo",
  "id_sede": 101
}
```

#### Campos de respuesta

| **Campo** | **Tipo JSON / SQL** | **Nulabilidad** |
|---|---|---|
| id_proveedor | número / INT | No admite null |
| nombre | texto / VARCHAR(100) | No admite null |
| id_sede | número / INT | No admite null |

#### Ejemplo de respuesta

```json
{
  "id_proveedor": 101,
  "nombre": "Proveedor Demo",
  "id_sede": 101
}
```

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 400 | Campo obligatorio nulo/omitido o valor fuera de rango SQL | `null` |
| 400 | Incumple: length(trim(nombre)) > 0 | `chk_proveedores_nombre_no_vacio` |
| 400 | No existe sedes para id_sede | `fk_proveedores_sede` |
| 404 | Registro no encontrado | `null` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 15 · `DELETE /api/proveedores/{id_proveedor}`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Elimina un registro de proveedores. |
| Tabla(s) | proveedores |
| Parámetros de ruta / query | Ruta: id_proveedor (número / INT) |
| Respuesta exitosa | 204 No Content |

**Funcionamiento:** Eliminación mediante DELETE sobre proveedores por id_proveedor. RESTRICT si existe una categoría o producto que lo referencia. Una eliminación exitosa retorna 204 sin JSON.

#### Cuerpo de la petición

Ninguno.

#### Ejemplo de petición

```http
DELETE /api/proveedores/101
```

#### Campos de respuesta

Ninguno (sin cuerpo).

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 404 | Registro no encontrado | `null` |
| 409 | Hay registros relacionados en categoria | `fk_categoria_proveedor` |
| 409 | Hay registros relacionados en productos | `fk_productos_proveedor` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 16 · `GET /api/categorias`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Lista los registros de categoria. |
| Tabla(s) | categoria |
| Parámetros de ruta / query | Query opcional: id_categoria, nombre, id_proveedor; igualdad. |
| Respuesta exitosa | 200 OK |

**Funcionamiento:** Consulta de colección para clasificación de productos y proveedor asociado. El servicio convierte los filtros y el repositorio ejecuta SELECT sobre categoria; combina condiciones con AND, ordena por id_categoria y devuelve una lista (vacía si no hay coincidencias).

#### Tipos de filtros (todos opcionales)

- `id_categoria`: número / INT
- `nombre`: texto / VARCHAR(60)
- `id_proveedor`: número / INT

#### Cuerpo de la petición

Ninguno.

#### Ejemplo de petición

```http
GET /api/categorias?id_categoria=101
```

#### Campos de respuesta

| **Campo** | **Tipo JSON / SQL** | **Nulabilidad** |
|---|---|---|
| id_categoria | número / INT | No admite null |
| nombre | texto / VARCHAR(60) | No admite null |
| id_proveedor | número / INT | No admite null |

#### Ejemplo de respuesta

```json
[
  {
    "id_categoria": 101,
    "nombre": "Labiales Demo",
    "id_proveedor": 101
  }
]
```

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 17 · `GET /api/categorias/{id_categoria}`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Consulta un registro de categoria. |
| Tabla(s) | categoria |
| Parámetros de ruta / query | Ruta: id_categoria (número / INT) |
| Respuesta exitosa | 200 OK |

**Funcionamiento:** Consulta individual de clasificación de productos y proveedor asociado. La ruta identifica la fila por id_categoria; se ejecuta SELECT con todas las columnas de la clave y se devuelve un objeto o 404.

#### Cuerpo de la petición

Ninguno.

#### Ejemplo de petición

```http
GET /api/categorias/101
```

#### Campos de respuesta

| **Campo** | **Tipo JSON / SQL** | **Nulabilidad** |
|---|---|---|
| id_categoria | número / INT | No admite null |
| nombre | texto / VARCHAR(60) | No admite null |
| id_proveedor | número / INT | No admite null |

#### Ejemplo de respuesta

```json
{
  "id_categoria": 101,
  "nombre": "Labiales Demo",
  "id_proveedor": 101
}
```

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 404 | Registro no encontrado | `null` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 18 · `POST /api/categorias`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Registra un nuevo registro de categoria. |
| Tabla(s) | categoria |
| Parámetros de ruta / query | Ninguno |
| Respuesta exitosa | 201 Created |

**Funcionamiento:** Creación mediante INSERT ... RETURNING en categoria. Nombre único y proveedor existente y único en categoria. El objeto de respuesta representa la fila persistida, incluidos los defaults.

#### Cuerpo de la petición

| **Campo** | **Tipo JSON / SQL** | **Oblig.** | **Regla** |
|---|---|---|---|
| id_categoria | número / INT | Sí | PK: pk_categoria; NOT NULL |
| nombre | texto / VARCHAR(60) | Sí | NOT NULL; uq_categoria_nombre  (nombre) |
| id_proveedor | número / INT | Sí | NOT NULL; uq_categoria_proveedor  (id_proveedor); fk_categoria_proveedor → proveedores(id_proveedor) |

#### Ejemplo de petición

```json
{
  "id_categoria": 101,
  "nombre": "Labiales Demo",
  "id_proveedor": 101
}
```

#### Campos de respuesta

| **Campo** | **Tipo JSON / SQL** | **Nulabilidad** |
|---|---|---|
| id_categoria | número / INT | No admite null |
| nombre | texto / VARCHAR(60) | No admite null |
| id_proveedor | número / INT | No admite null |

#### Ejemplo de respuesta

```json
{
  "id_categoria": 101,
  "nombre": "Labiales Demo",
  "id_proveedor": 101
}
```

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 400 | Campo obligatorio nulo/omitido o valor fuera de rango SQL | `null` |
| 400 | No existe proveedores para id_proveedor | `fk_categoria_proveedor` |
| 409 | Llave primaria duplicada | `pk_categoria` |
| 409 | Duplicado en UNIQUE (nombre) | `uq_categoria_nombre` |
| 409 | Duplicado en UNIQUE (id_proveedor) | `uq_categoria_proveedor` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 19 · `PUT /api/categorias/{id_categoria}`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Reemplaza los campos no PK de un registro de categoria. |
| Tabla(s) | categoria |
| Parámetros de ruta / query | Ruta: id_categoria (número / INT) |
| Respuesta exitosa | 200 OK |

**Funcionamiento:** Actualización completa mediante UPDATE ... RETURNING sobre categoria, utilizando id_categoria de la ruta. Permite modificar nombre y proveedor sin alterar los productos relacionados. Si no existe la fila, responde 404.

#### Cuerpo de la petición

| **Campo** | **Tipo JSON / SQL** | **Oblig.** | **Regla** |
|---|---|---|---|
| nombre | texto / VARCHAR(60) | Sí | NOT NULL; uq_categoria_nombre  (nombre) |
| id_proveedor | número / INT | Sí | NOT NULL; uq_categoria_proveedor  (id_proveedor); fk_categoria_proveedor → proveedores(id_proveedor) |

#### Ejemplo de petición

```json
{
  "nombre": "Labiales Demo",
  "id_proveedor": 101
}
```

#### Campos de respuesta

| **Campo** | **Tipo JSON / SQL** | **Nulabilidad** |
|---|---|---|
| id_categoria | número / INT | No admite null |
| nombre | texto / VARCHAR(60) | No admite null |
| id_proveedor | número / INT | No admite null |

#### Ejemplo de respuesta

```json
{
  "id_categoria": 101,
  "nombre": "Labiales Demo",
  "id_proveedor": 101
}
```

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 400 | Campo obligatorio nulo/omitido o valor fuera de rango SQL | `null` |
| 400 | No existe proveedores para id_proveedor | `fk_categoria_proveedor` |
| 409 | Duplicado en UNIQUE (nombre) | `uq_categoria_nombre` |
| 409 | Duplicado en UNIQUE (id_proveedor) | `uq_categoria_proveedor` |
| 404 | Registro no encontrado | `null` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 20 · `DELETE /api/categorias/{id_categoria}`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Elimina un registro de categoria. |
| Tabla(s) | categoria |
| Parámetros de ruta / query | Ruta: id_categoria (número / INT) |
| Respuesta exitosa | 204 No Content |

**Funcionamiento:** Eliminación mediante DELETE sobre categoria por id_categoria. RESTRICT si hay productos que pertenecen a la categoría. Una eliminación exitosa retorna 204 sin JSON.

#### Cuerpo de la petición

Ninguno.

#### Ejemplo de petición

```http
DELETE /api/categorias/101
```

#### Campos de respuesta

Ninguno (sin cuerpo).

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 404 | Registro no encontrado | `null` |
| 409 | Hay registros relacionados en productos | `fk_productos_categoria` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 21 · `GET /api/productos`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Lista los registros de productos. |
| Tabla(s) | productos |
| Parámetros de ruta / query | Query opcional: id_producto, nombre, id_categoria, id_proveedor, id_sede, precio; igualdad. |
| Respuesta exitosa | 200 OK |

**Funcionamiento:** Consulta de colección para catálogo de artículos con precio, categoría, proveedor y sede. El servicio convierte los filtros y el repositorio ejecuta SELECT sobre productos; combina condiciones con AND, ordena por id_producto y devuelve una lista (vacía si no hay coincidencias).

#### Tipos de filtros (todos opcionales)

- `id_producto`: número / INT
- `nombre`: texto / VARCHAR(100)
- `id_categoria`: número / INT
- `id_proveedor`: número / INT
- `id_sede`: número / INT
- `precio`: número / NUMERIC(12,2)

#### Cuerpo de la petición

Ninguno.

#### Ejemplo de petición

```http
GET /api/productos?id_producto=101
```

#### Campos de respuesta

| **Campo** | **Tipo JSON / SQL** | **Nulabilidad** |
|---|---|---|
| id_producto | número / INT | No admite null |
| nombre | texto / VARCHAR(100) | No admite null |
| id_categoria | número / INT | No admite null |
| id_proveedor | número / INT | No admite null |
| id_sede | número / INT | No admite null |
| precio | número / NUMERIC(12,2) | No admite null |

#### Ejemplo de respuesta

```json
[
  {
    "id_producto": 101,
    "nombre": "Labial Demo",
    "id_categoria": 101,
    "id_proveedor": 101,
    "id_sede": 101,
    "precio": 32000
  }
]
```

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 22 · `GET /api/productos/{id_producto}`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Consulta un registro de productos. |
| Tabla(s) | productos |
| Parámetros de ruta / query | Ruta: id_producto (número / INT) |
| Respuesta exitosa | 200 OK |

**Funcionamiento:** Consulta individual de catálogo de artículos con precio, categoría, proveedor y sede. La ruta identifica la fila por id_producto; se ejecuta SELECT con todas las columnas de la clave y se devuelve un objeto o 404.

#### Cuerpo de la petición

Ninguno.

#### Ejemplo de petición

```http
GET /api/productos/101
```

#### Campos de respuesta

| **Campo** | **Tipo JSON / SQL** | **Nulabilidad** |
|---|---|---|
| id_producto | número / INT | No admite null |
| nombre | texto / VARCHAR(100) | No admite null |
| id_categoria | número / INT | No admite null |
| id_proveedor | número / INT | No admite null |
| id_sede | número / INT | No admite null |
| precio | número / NUMERIC(12,2) | No admite null |

#### Ejemplo de respuesta

```json
{
  "id_producto": 101,
  "nombre": "Labial Demo",
  "id_categoria": 101,
  "id_proveedor": 101,
  "id_sede": 101,
  "precio": 32000
}
```

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 404 | Registro no encontrado | `null` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 23 · `POST /api/productos`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Registra un nuevo registro de productos. |
| Tabla(s) | productos |
| Parámetros de ruta / query | Ninguno |
| Respuesta exitosa | 201 Created |

**Funcionamiento:** Creación mediante INSERT ... RETURNING en productos. Precio positivo, nombre único dentro de su categoría y tres FK válidas. El objeto de respuesta representa la fila persistida, incluidos los defaults.

#### Cuerpo de la petición

| **Campo** | **Tipo JSON / SQL** | **Oblig.** | **Regla** |
|---|---|---|---|
| id_producto | número / INT | Sí | PK: pk_productos; NOT NULL |
| nombre | texto / VARCHAR(100) | Sí | NOT NULL; uq_productos_nombre_categoria  (nombre, id_categoria) |
| id_categoria | número / INT | Sí | NOT NULL; uq_productos_nombre_categoria  (nombre, id_categoria); fk_productos_categoria → categoria(id_categoria) |
| id_proveedor | número / INT | Sí | NOT NULL; fk_productos_proveedor → proveedores(id_proveedor) |
| id_sede | número / INT | Sí | NOT NULL; fk_productos_sede → sedes(id_sede) |
| precio | número / NUMERIC(12,2) | Sí | NOT NULL; precio > 0 (chk_productos_precio_positivo) |

#### Ejemplo de petición

```json
{
  "id_producto": 101,
  "nombre": "Labial Demo",
  "id_categoria": 101,
  "id_proveedor": 101,
  "id_sede": 101,
  "precio": 32000
}
```

#### Campos de respuesta

| **Campo** | **Tipo JSON / SQL** | **Nulabilidad** |
|---|---|---|
| id_producto | número / INT | No admite null |
| nombre | texto / VARCHAR(100) | No admite null |
| id_categoria | número / INT | No admite null |
| id_proveedor | número / INT | No admite null |
| id_sede | número / INT | No admite null |
| precio | número / NUMERIC(12,2) | No admite null |

#### Ejemplo de respuesta

```json
{
  "id_producto": 101,
  "nombre": "Labial Demo",
  "id_categoria": 101,
  "id_proveedor": 101,
  "id_sede": 101,
  "precio": 32000
}
```

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 400 | Campo obligatorio nulo/omitido o valor fuera de rango SQL | `null` |
| 400 | Incumple: precio > 0 | `chk_productos_precio_positivo` |
| 400 | No existe categoria para id_categoria | `fk_productos_categoria` |
| 400 | No existe proveedores para id_proveedor | `fk_productos_proveedor` |
| 400 | No existe sedes para id_sede | `fk_productos_sede` |
| 409 | Llave primaria duplicada | `pk_productos` |
| 409 | Duplicado en UNIQUE (nombre, id_categoria) | `uq_productos_nombre_categoria` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 24 · `PUT /api/productos/{id_producto}`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Reemplaza los campos no PK de un registro de productos. |
| Tabla(s) | productos |
| Parámetros de ruta / query | Ruta: id_producto (número / INT) |
| Respuesta exitosa | 200 OK |

**Funcionamiento:** Actualización completa mediante UPDATE ... RETURNING sobre productos, utilizando id_producto de la ruta. Actualiza el precio y datos de catálogo; no guarda un historial de precios. Si no existe la fila, responde 404.

#### Cuerpo de la petición

| **Campo** | **Tipo JSON / SQL** | **Oblig.** | **Regla** |
|---|---|---|---|
| nombre | texto / VARCHAR(100) | Sí | NOT NULL; uq_productos_nombre_categoria  (nombre, id_categoria) |
| id_categoria | número / INT | Sí | NOT NULL; uq_productos_nombre_categoria  (nombre, id_categoria); fk_productos_categoria → categoria(id_categoria) |
| id_proveedor | número / INT | Sí | NOT NULL; fk_productos_proveedor → proveedores(id_proveedor) |
| id_sede | número / INT | Sí | NOT NULL; fk_productos_sede → sedes(id_sede) |
| precio | número / NUMERIC(12,2) | Sí | NOT NULL; precio > 0 (chk_productos_precio_positivo) |

#### Ejemplo de petición

```json
{
  "nombre": "Labial Demo",
  "id_categoria": 101,
  "id_proveedor": 101,
  "id_sede": 101,
  "precio": 32000
}
```

#### Campos de respuesta

| **Campo** | **Tipo JSON / SQL** | **Nulabilidad** |
|---|---|---|
| id_producto | número / INT | No admite null |
| nombre | texto / VARCHAR(100) | No admite null |
| id_categoria | número / INT | No admite null |
| id_proveedor | número / INT | No admite null |
| id_sede | número / INT | No admite null |
| precio | número / NUMERIC(12,2) | No admite null |

#### Ejemplo de respuesta

```json
{
  "id_producto": 101,
  "nombre": "Labial Demo",
  "id_categoria": 101,
  "id_proveedor": 101,
  "id_sede": 101,
  "precio": 32000
}
```

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 400 | Campo obligatorio nulo/omitido o valor fuera de rango SQL | `null` |
| 400 | Incumple: precio > 0 | `chk_productos_precio_positivo` |
| 400 | No existe categoria para id_categoria | `fk_productos_categoria` |
| 400 | No existe proveedores para id_proveedor | `fk_productos_proveedor` |
| 400 | No existe sedes para id_sede | `fk_productos_sede` |
| 409 | Duplicado en UNIQUE (nombre, id_categoria) | `uq_productos_nombre_categoria` |
| 404 | Registro no encontrado | `null` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 25 · `DELETE /api/productos/{id_producto}`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Elimina un registro de productos. |
| Tabla(s) | productos |
| Parámetros de ruta / query | Ruta: id_producto (número / INT) |
| Respuesta exitosa | 204 No Content |

**Funcionamiento:** Eliminación mediante DELETE sobre productos por id_producto. RESTRICT si hay ventas o acumulados; si procede, CASCADE elimina su stock. Una eliminación exitosa retorna 204 sin JSON.

#### Cuerpo de la petición

Ninguno.

#### Ejemplo de petición

```http
DELETE /api/productos/101
```

#### Campos de respuesta

Ninguno (sin cuerpo).

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 404 | Registro no encontrado | `null` |
| 409 | Hay registros relacionados en venta | `fk_venta_producto` |
| 409 | Hay registros relacionados en ventas_por_empleado | `fk_vpe_producto` |
| 500 | Error de acceso a la base de datos | `null` |

**Efectos de eliminación:** stock: CASCADE (fk_stock_producto).

---

### 26 · `GET /api/stock`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Lista los registros de stock. |
| Tabla(s) | stock |
| Parámetros de ruta / query | Query opcional: id_producto, id_sede, cantidad, pto_recompra; igualdad. |
| Respuesta exitosa | 200 OK |

**Funcionamiento:** Consulta de colección para existencias de un producto en una sede. El servicio convierte los filtros y el repositorio ejecuta SELECT sobre stock; combina condiciones con AND, ordena por id_producto, id_sede y devuelve una lista (vacía si no hay coincidencias).

#### Tipos de filtros (todos opcionales)

- `id_producto`: número / INT
- `id_sede`: número / INT
- `cantidad`: número / INT
- `pto_recompra`: número / INT

#### Cuerpo de la petición

Ninguno.

#### Ejemplo de petición

```http
GET /api/stock?id_producto=101
```

#### Campos de respuesta

| **Campo** | **Tipo JSON / SQL** | **Nulabilidad** |
|---|---|---|
| id_producto | número / INT | No admite null |
| id_sede | número / INT | No admite null |
| cantidad | número / INT | No admite null |
| pto_recompra | número / INT | No admite null |

#### Ejemplo de respuesta

```json
[
  {
    "id_producto": 101,
    "id_sede": 101,
    "cantidad": 20,
    "pto_recompra": 5
  }
]
```

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 27 · `GET /api/stock/{id_producto}/{id_sede}`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Consulta un registro de stock. |
| Tabla(s) | stock |
| Parámetros de ruta / query | Ruta: id_producto (número / INT), id_sede (número / INT) |
| Respuesta exitosa | 200 OK |

**Funcionamiento:** Consulta individual de existencias de un producto en una sede. La ruta identifica la fila por id_producto, id_sede; se ejecuta SELECT con todas las columnas de la clave y se devuelve un objeto o 404.

#### Cuerpo de la petición

Ninguno.

#### Ejemplo de petición

```http
GET /api/stock/101/101
```

#### Campos de respuesta

| **Campo** | **Tipo JSON / SQL** | **Nulabilidad** |
|---|---|---|
| id_producto | número / INT | No admite null |
| id_sede | número / INT | No admite null |
| cantidad | número / INT | No admite null |
| pto_recompra | número / INT | No admite null |

#### Ejemplo de respuesta

```json
{
  "id_producto": 101,
  "id_sede": 101,
  "cantidad": 20,
  "pto_recompra": 5
}
```

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 404 | Registro no encontrado | `null` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 28 · `POST /api/stock`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Registra un nuevo registro de stock. |
| Tabla(s) | stock |
| Parámetros de ruta / query | Ninguno |
| Respuesta exitosa | 201 Created |

**Funcionamiento:** Creación mediante INSERT ... RETURNING en stock. Ambas FK deben existir; cantidad y punto de recompra no negativos. Cantidad omitida toma 0. El objeto de respuesta representa la fila persistida, incluidos los defaults.

#### Cuerpo de la petición

| **Campo** | **Tipo JSON / SQL** | **Oblig.** | **Regla** |
|---|---|---|---|
| id_producto | número / INT | Sí | PK: pk_stock; NOT NULL; fk_stock_producto → productos(id_producto) |
| id_sede | número / INT | Sí | PK: pk_stock; NOT NULL; fk_stock_sede → sedes(id_sede) |
| cantidad | número / INT | No | NOT NULL; DEFAULT 0 (POST omitido); cantidad >= 0 (chk_stock_cantidad_no_negativa) |
| pto_recompra | número / INT | Sí | NOT NULL; pto_recompra >= 0 (chk_stock_pto_recompra_no_negativo) |

#### Ejemplo de petición

```json
{
  "id_producto": 101,
  "id_sede": 101,
  "cantidad": 20,
  "pto_recompra": 5
}
```

#### Campos de respuesta

| **Campo** | **Tipo JSON / SQL** | **Nulabilidad** |
|---|---|---|
| id_producto | número / INT | No admite null |
| id_sede | número / INT | No admite null |
| cantidad | número / INT | No admite null |
| pto_recompra | número / INT | No admite null |

#### Ejemplo de respuesta

```json
{
  "id_producto": 101,
  "id_sede": 101,
  "cantidad": 20,
  "pto_recompra": 5
}
```

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 400 | Campo obligatorio nulo/omitido o valor fuera de rango SQL | `null` |
| 400 | Incumple: cantidad >= 0 | `chk_stock_cantidad_no_negativa` |
| 400 | Incumple: pto_recompra >= 0 | `chk_stock_pto_recompra_no_negativo` |
| 400 | No existe productos para id_producto | `fk_stock_producto` |
| 400 | No existe sedes para id_sede | `fk_stock_sede` |
| 409 | Llave primaria duplicada | `pk_stock` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 29 · `PUT /api/stock/{id_producto}/{id_sede}`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Reemplaza los campos no PK de un registro de stock. |
| Tabla(s) | stock |
| Parámetros de ruta / query | Ruta: id_producto (número / INT), id_sede (número / INT) |
| Respuesta exitosa | 200 OK |

**Funcionamiento:** Actualización completa mediante UPDATE ... RETURNING sobre stock, utilizando id_producto, id_sede de la ruta. Reemplaza cantidad y punto de recompra; no cambia producto ni sede. Si no existe la fila, responde 404.

#### Cuerpo de la petición

| **Campo** | **Tipo JSON / SQL** | **Oblig.** | **Regla** |
|---|---|---|---|
| cantidad | número / INT | Sí | NOT NULL; cantidad >= 0 (chk_stock_cantidad_no_negativa) |
| pto_recompra | número / INT | Sí | NOT NULL; pto_recompra >= 0 (chk_stock_pto_recompra_no_negativo) |

#### Ejemplo de petición

```json
{
  "cantidad": 20,
  "pto_recompra": 5
}
```

#### Campos de respuesta

| **Campo** | **Tipo JSON / SQL** | **Nulabilidad** |
|---|---|---|
| id_producto | número / INT | No admite null |
| id_sede | número / INT | No admite null |
| cantidad | número / INT | No admite null |
| pto_recompra | número / INT | No admite null |

#### Ejemplo de respuesta

```json
{
  "id_producto": 101,
  "id_sede": 101,
  "cantidad": 20,
  "pto_recompra": 5
}
```

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 400 | Campo obligatorio nulo/omitido o valor fuera de rango SQL | `null` |
| 400 | Incumple: cantidad >= 0 | `chk_stock_cantidad_no_negativa` |
| 400 | Incumple: pto_recompra >= 0 | `chk_stock_pto_recompra_no_negativo` |
| 404 | Registro no encontrado | `null` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 30 · `DELETE /api/stock/{id_producto}/{id_sede}`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Elimina un registro de stock. |
| Tabla(s) | stock |
| Parámetros de ruta / query | Ruta: id_producto (número / INT), id_sede (número / INT) |
| Respuesta exitosa | 204 No Content |

**Funcionamiento:** Eliminación mediante DELETE sobre stock por id_producto, id_sede. Elimina solo la fila de inventario identificada por la pareja producto–sede. Una eliminación exitosa retorna 204 sin JSON.

#### Cuerpo de la petición

Ninguno.

#### Ejemplo de petición

```http
DELETE /api/stock/101/101
```

#### Campos de respuesta

Ninguno (sin cuerpo).

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 404 | Registro no encontrado | `null` |
| 500 | Error de acceso a la base de datos | `null` |

---

## 3. Ventas

#### Tabla resumen de endpoints

| **N.º** | **Método** | **Ruta** | **Descripción** |
|---|---|---|---|
| 31 | GET | `/api/ventas` | Listar venta |
| 32 | GET | `/api/ventas/{id_venta}/{id_producto}` | Consultar venta |
| 33 | POST | `/api/ventas` | Registrar venta |
| 34 | PUT | `/api/ventas/{id_venta}/{id_producto}` | Actualizar venta |
| 35 | DELETE | `/api/ventas/{id_venta}/{id_producto}` | Eliminar venta |
| 36 | GET | `/api/ventas-por-empleado` | Listar ventas por empleado |
| 37 | GET | `/api/ventas-por-empleado/{id_empleado}` | Consultar ventas por empleado |
| 38 | POST | `/api/ventas-por-empleado` | Registrar ventas por empleado |
| 39 | PUT | `/api/ventas-por-empleado/{id_empleado}` | Actualizar ventas por empleado |
| 40 | DELETE | `/api/ventas-por-empleado/{id_empleado}` | Eliminar ventas por empleado |
| 41 | GET | `/api/comisiones` | Listar comisiones |
| 42 | GET | `/api/comisiones/{id_comision}` | Consultar comisiones |
| 43 | POST | `/api/comisiones` | Registrar comisiones |
| 44 | PUT | `/api/comisiones/{id_comision}` | Actualizar comisiones |
| 45 | DELETE | `/api/comisiones/{id_comision}` | Eliminar comisiones |

Cada ficha a continuación identifica las tablas, parámetros, campos de entrada y salida, ejemplos y restricciones aplicables.

---

### 31 · `GET /api/ventas`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Lista los registros de venta. |
| Tabla(s) | venta |
| Parámetros de ruta / query | Query opcional: id_venta, id_producto, id_empleado, id_cliente, descuento; igualdad. |
| Respuesta exitosa | 200 OK |

**Funcionamiento:** Consulta de colección para líneas de venta por producto. El servicio convierte los filtros y el repositorio ejecuta SELECT sobre venta; combina condiciones con AND, ordena por id_venta, id_producto y devuelve una lista (vacía si no hay coincidencias).

#### Tipos de filtros (todos opcionales)

- `id_venta`: número / INT
- `id_producto`: número / INT
- `id_empleado`: texto / VARCHAR(15)
- `id_cliente`: texto / VARCHAR(15)
- `descuento`: número / NUMERIC(5,2)

#### Cuerpo de la petición

Ninguno.

#### Ejemplo de petición

```http
GET /api/ventas?id_venta=101
```

#### Campos de respuesta

| **Campo** | **Tipo JSON / SQL** | **Nulabilidad** |
|---|---|---|
| id_venta | número / INT | No admite null |
| id_producto | número / INT | No admite null |
| id_empleado | texto / VARCHAR(15) | No admite null |
| id_cliente | texto / VARCHAR(15) | No admite null |
| descuento | número / NUMERIC(5,2) | No admite null |

#### Ejemplo de respuesta

```json
[
  {
    "id_venta": 101,
    "id_producto": 101,
    "id_empleado": "1090909090",
    "id_cliente": "1234567890",
    "descuento": 10
  }
]
```

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 32 · `GET /api/ventas/{id_venta}/{id_producto}`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Consulta un registro de venta. |
| Tabla(s) | venta |
| Parámetros de ruta / query | Ruta: id_venta (número / INT), id_producto (número / INT) |
| Respuesta exitosa | 200 OK |

**Funcionamiento:** Consulta individual de líneas de venta por producto. La ruta identifica la fila por id_venta, id_producto; se ejecuta SELECT con todas las columnas de la clave y se devuelve un objeto o 404.

#### Cuerpo de la petición

Ninguno.

#### Ejemplo de petición

```http
GET /api/ventas/101/101
```

#### Campos de respuesta

| **Campo** | **Tipo JSON / SQL** | **Nulabilidad** |
|---|---|---|
| id_venta | número / INT | No admite null |
| id_producto | número / INT | No admite null |
| id_empleado | texto / VARCHAR(15) | No admite null |
| id_cliente | texto / VARCHAR(15) | No admite null |
| descuento | número / NUMERIC(5,2) | No admite null |

#### Ejemplo de respuesta

```json
{
  "id_venta": 101,
  "id_producto": 101,
  "id_empleado": "1090909090",
  "id_cliente": "1234567890",
  "descuento": 10
}
```

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 404 | Registro no encontrado | `null` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 33 · `POST /api/ventas`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Registra un nuevo registro de venta. |
| Tabla(s) | venta |
| Parámetros de ruta / query | Ninguno |
| Respuesta exitosa | 201 Created |

**Funcionamiento:** Creación mediante INSERT ... RETURNING en venta. Producto y empleado existentes; cédula de cliente válida; descuento omitido toma 0. No descuenta stock. El objeto de respuesta representa la fila persistida, incluidos los defaults.

#### Cuerpo de la petición

| **Campo** | **Tipo JSON / SQL** | **Oblig.** | **Regla** |
|---|---|---|---|
| id_venta | número / INT | Sí | PK: pk_venta; NOT NULL |
| id_producto | número / INT | Sí | PK: pk_venta; NOT NULL; fk_venta_producto → productos(id_producto) |
| id_empleado | texto / VARCHAR(15) | Sí | NOT NULL; fk_venta_empleado → empleados(cedula) |
| id_cliente | texto / VARCHAR(15) | Sí | NOT NULL; id_cliente ~ '^[0-9]{6,15}$' (chk_venta_cliente_num) |
| descuento | número / NUMERIC(5,2) | No | NOT NULL; DEFAULT 0 (POST omitido); descuento BETWEEN 0 AND 99.99 (chk_venta_descuento_rango) |

#### Ejemplo de petición

```json
{
  "id_venta": 101,
  "id_producto": 101,
  "id_empleado": "1090909090",
  "id_cliente": "1234567890",
  "descuento": 10
}
```

#### Campos de respuesta

| **Campo** | **Tipo JSON / SQL** | **Nulabilidad** |
|---|---|---|
| id_venta | número / INT | No admite null |
| id_producto | número / INT | No admite null |
| id_empleado | texto / VARCHAR(15) | No admite null |
| id_cliente | texto / VARCHAR(15) | No admite null |
| descuento | número / NUMERIC(5,2) | No admite null |

#### Ejemplo de respuesta

```json
{
  "id_venta": 101,
  "id_producto": 101,
  "id_empleado": "1090909090",
  "id_cliente": "1234567890",
  "descuento": 10
}
```

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 400 | Campo obligatorio nulo/omitido o valor fuera de rango SQL | `null` |
| 400 | Incumple: id_cliente ~ '^[0-9]{6,15}$' | `chk_venta_cliente_num` |
| 400 | Incumple: descuento BETWEEN 0 AND 99.99 | `chk_venta_descuento_rango` |
| 400 | No existe productos para id_producto | `fk_venta_producto` |
| 400 | No existe empleados para id_empleado | `fk_venta_empleado` |
| 409 | Llave primaria duplicada | `pk_venta` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 34 · `PUT /api/ventas/{id_venta}/{id_producto}`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Reemplaza los campos no PK de un registro de venta. |
| Tabla(s) | venta |
| Parámetros de ruta / query | Ruta: id_venta (número / INT), id_producto (número / INT) |
| Respuesta exitosa | 200 OK |

**Funcionamiento:** Actualización completa mediante UPDATE ... RETURNING sobre venta, utilizando id_venta, id_producto de la ruta. Cambia empleado, cliente y descuento de la línea; no recalcula acumulados ni comisiones. Si no existe la fila, responde 404.

#### Cuerpo de la petición

| **Campo** | **Tipo JSON / SQL** | **Oblig.** | **Regla** |
|---|---|---|---|
| id_empleado | texto / VARCHAR(15) | Sí | NOT NULL; fk_venta_empleado → empleados(cedula) |
| id_cliente | texto / VARCHAR(15) | Sí | NOT NULL; id_cliente ~ '^[0-9]{6,15}$' (chk_venta_cliente_num) |
| descuento | número / NUMERIC(5,2) | Sí | NOT NULL; descuento BETWEEN 0 AND 99.99 (chk_venta_descuento_rango) |

#### Ejemplo de petición

```json
{
  "id_empleado": "1090909090",
  "id_cliente": "1234567890",
  "descuento": 10
}
```

#### Campos de respuesta

| **Campo** | **Tipo JSON / SQL** | **Nulabilidad** |
|---|---|---|
| id_venta | número / INT | No admite null |
| id_producto | número / INT | No admite null |
| id_empleado | texto / VARCHAR(15) | No admite null |
| id_cliente | texto / VARCHAR(15) | No admite null |
| descuento | número / NUMERIC(5,2) | No admite null |

#### Ejemplo de respuesta

```json
{
  "id_venta": 101,
  "id_producto": 101,
  "id_empleado": "1090909090",
  "id_cliente": "1234567890",
  "descuento": 10
}
```

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 400 | Campo obligatorio nulo/omitido o valor fuera de rango SQL | `null` |
| 400 | Incumple: id_cliente ~ '^[0-9]{6,15}$' | `chk_venta_cliente_num` |
| 400 | Incumple: descuento BETWEEN 0 AND 99.99 | `chk_venta_descuento_rango` |
| 400 | No existe empleados para id_empleado | `fk_venta_empleado` |
| 404 | Registro no encontrado | `null` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 35 · `DELETE /api/ventas/{id_venta}/{id_producto}`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Elimina un registro de venta. |
| Tabla(s) | venta |
| Parámetros de ruta / query | Ruta: id_venta (número / INT), id_producto (número / INT) |
| Respuesta exitosa | 204 No Content |

**Funcionamiento:** Eliminación mediante DELETE sobre venta por id_venta, id_producto. RESTRICT cuando una comisión referencia la línea; conservar historial en producción. Una eliminación exitosa retorna 204 sin JSON.

#### Cuerpo de la petición

Ninguno.

#### Ejemplo de petición

```http
DELETE /api/ventas/101/101
```

#### Campos de respuesta

Ninguno (sin cuerpo).

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 404 | Registro no encontrado | `null` |
| 409 | Hay registros relacionados en comisiones | `fk_comisiones_venta` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 36 · `GET /api/ventas-por-empleado`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Lista los registros de ventas_por_empleado. |
| Tabla(s) | ventas_por_empleado |
| Parámetros de ruta / query | Query opcional: id_empleado, id_producto, cantidad, descuento; igualdad. |
| Respuesta exitosa | 200 OK |

**Funcionamiento:** Consulta de colección para acumulado de unidades vendidas por empleado. El servicio convierte los filtros y el repositorio ejecuta SELECT sobre ventas_por_empleado; combina condiciones con AND, ordena por id_empleado y devuelve una lista (vacía si no hay coincidencias).

#### Tipos de filtros (todos opcionales)

- `id_empleado`: texto / VARCHAR(15)
- `id_producto`: número / INT
- `cantidad`: número / INT
- `descuento`: número / NUMERIC(5,2)

#### Cuerpo de la petición

Ninguno.

#### Ejemplo de petición

```http
GET /api/ventas-por-empleado?id_empleado=1090909090
```

#### Campos de respuesta

| **Campo** | **Tipo JSON / SQL** | **Nulabilidad** |
|---|---|---|
| id_empleado | texto / VARCHAR(15) | No admite null |
| id_producto | número / INT | No admite null |
| cantidad | número / INT | No admite null |
| descuento | número / NUMERIC(5,2) | No admite null |

#### Ejemplo de respuesta

```json
[
  {
    "id_empleado": "1090909090",
    "id_producto": 101,
    "cantidad": 1,
    "descuento": 10
  }
]
```

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 37 · `GET /api/ventas-por-empleado/{id_empleado}`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Consulta un registro de ventas_por_empleado. |
| Tabla(s) | ventas_por_empleado |
| Parámetros de ruta / query | Ruta: id_empleado (texto / VARCHAR(15)) |
| Respuesta exitosa | 200 OK |

**Funcionamiento:** Consulta individual de acumulado de unidades vendidas por empleado. La ruta identifica la fila por id_empleado; se ejecuta SELECT con todas las columnas de la clave y se devuelve un objeto o 404.

#### Cuerpo de la petición

Ninguno.

#### Ejemplo de petición

```http
GET /api/ventas-por-empleado/1090909090
```

#### Campos de respuesta

| **Campo** | **Tipo JSON / SQL** | **Nulabilidad** |
|---|---|---|
| id_empleado | texto / VARCHAR(15) | No admite null |
| id_producto | número / INT | No admite null |
| cantidad | número / INT | No admite null |
| descuento | número / NUMERIC(5,2) | No admite null |

#### Ejemplo de respuesta

```json
{
  "id_empleado": "1090909090",
  "id_producto": 101,
  "cantidad": 1,
  "descuento": 10
}
```

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 404 | Registro no encontrado | `null` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 38 · `POST /api/ventas-por-empleado`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Registra un nuevo registro de ventas_por_empleado. |
| Tabla(s) | ventas_por_empleado |
| Parámetros de ruta / query | Ninguno |
| Respuesta exitosa | 201 Created |

**Funcionamiento:** Creación mediante INSERT ... RETURNING en ventas_por_empleado. Empleado y producto existentes, cantidad positiva y descuento por defecto 0. Solo una fila por empleado. El objeto de respuesta representa la fila persistida, incluidos los defaults.

#### Cuerpo de la petición

| **Campo** | **Tipo JSON / SQL** | **Oblig.** | **Regla** |
|---|---|---|---|
| id_empleado | texto / VARCHAR(15) | Sí | PK: pk_vpe; NOT NULL; fk_vpe_empleado → empleados(cedula) |
| id_producto | número / INT | Sí | NOT NULL; fk_vpe_producto → productos(id_producto) |
| cantidad | número / INT | Sí | NOT NULL; cantidad > 0 (chk_vpe_cantidad_positiva) |
| descuento | número / NUMERIC(5,2) | No | NOT NULL; DEFAULT 0 (POST omitido); descuento BETWEEN 0 AND 99.99 (chk_vpe_descuento_rango) |

#### Ejemplo de petición

```json
{
  "id_empleado": "1090909090",
  "id_producto": 101,
  "cantidad": 1,
  "descuento": 10
}
```

#### Campos de respuesta

| **Campo** | **Tipo JSON / SQL** | **Nulabilidad** |
|---|---|---|
| id_empleado | texto / VARCHAR(15) | No admite null |
| id_producto | número / INT | No admite null |
| cantidad | número / INT | No admite null |
| descuento | número / NUMERIC(5,2) | No admite null |

#### Ejemplo de respuesta

```json
{
  "id_empleado": "1090909090",
  "id_producto": 101,
  "cantidad": 1,
  "descuento": 10
}
```

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 400 | Campo obligatorio nulo/omitido o valor fuera de rango SQL | `null` |
| 400 | Incumple: cantidad > 0 | `chk_vpe_cantidad_positiva` |
| 400 | Incumple: descuento BETWEEN 0 AND 99.99 | `chk_vpe_descuento_rango` |
| 400 | No existe empleados para id_empleado | `fk_vpe_empleado` |
| 400 | No existe productos para id_producto | `fk_vpe_producto` |
| 409 | Llave primaria duplicada | `pk_vpe` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 39 · `PUT /api/ventas-por-empleado/{id_empleado}`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Reemplaza los campos no PK de un registro de ventas_por_empleado. |
| Tabla(s) | ventas_por_empleado |
| Parámetros de ruta / query | Ruta: id_empleado (texto / VARCHAR(15)) |
| Respuesta exitosa | 200 OK |

**Funcionamiento:** Actualización completa mediante UPDATE ... RETURNING sobre ventas_por_empleado, utilizando id_empleado de la ruta. Reemplaza producto, cantidad y descuento del acumulado; no suma automáticamente unidades. Si no existe la fila, responde 404.

#### Cuerpo de la petición

| **Campo** | **Tipo JSON / SQL** | **Oblig.** | **Regla** |
|---|---|---|---|
| id_producto | número / INT | Sí | NOT NULL; fk_vpe_producto → productos(id_producto) |
| cantidad | número / INT | Sí | NOT NULL; cantidad > 0 (chk_vpe_cantidad_positiva) |
| descuento | número / NUMERIC(5,2) | Sí | NOT NULL; descuento BETWEEN 0 AND 99.99 (chk_vpe_descuento_rango) |

#### Ejemplo de petición

```json
{
  "id_producto": 101,
  "cantidad": 1,
  "descuento": 10
}
```

#### Campos de respuesta

| **Campo** | **Tipo JSON / SQL** | **Nulabilidad** |
|---|---|---|
| id_empleado | texto / VARCHAR(15) | No admite null |
| id_producto | número / INT | No admite null |
| cantidad | número / INT | No admite null |
| descuento | número / NUMERIC(5,2) | No admite null |

#### Ejemplo de respuesta

```json
{
  "id_empleado": "1090909090",
  "id_producto": 101,
  "cantidad": 1,
  "descuento": 10
}
```

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 400 | Campo obligatorio nulo/omitido o valor fuera de rango SQL | `null` |
| 400 | Incumple: cantidad > 0 | `chk_vpe_cantidad_positiva` |
| 400 | Incumple: descuento BETWEEN 0 AND 99.99 | `chk_vpe_descuento_rango` |
| 400 | No existe productos para id_producto | `fk_vpe_producto` |
| 404 | Registro no encontrado | `null` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 40 · `DELETE /api/ventas-por-empleado/{id_empleado}`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Elimina un registro de ventas_por_empleado. |
| Tabla(s) | ventas_por_empleado |
| Parámetros de ruta / query | Ruta: id_empleado (texto / VARCHAR(15)) |
| Respuesta exitosa | 204 No Content |

**Funcionamiento:** Eliminación mediante DELETE sobre ventas_por_empleado por id_empleado. RESTRICT si una comisión referencia el acumulado. Una eliminación exitosa retorna 204 sin JSON.

#### Cuerpo de la petición

Ninguno.

#### Ejemplo de petición

```http
DELETE /api/ventas-por-empleado/1090909090
```

#### Campos de respuesta

Ninguno (sin cuerpo).

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 404 | Registro no encontrado | `null` |
| 409 | Hay registros relacionados en comisiones | `fk_comisiones_empleado` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 41 · `GET /api/comisiones`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Lista los registros de comisiones. |
| Tabla(s) | comisiones |
| Parámetros de ruta / query | Query opcional: id_comision, id_empleado, id_venta, id_producto; igualdad. |
| Respuesta exitosa | 200 OK |

**Funcionamiento:** Consulta de colección para referencia de comisión al acumulado y línea de venta. El servicio convierte los filtros y el repositorio ejecuta SELECT sobre comisiones; combina condiciones con AND, ordena por id_comision y devuelve una lista (vacía si no hay coincidencias).

#### Tipos de filtros (todos opcionales)

- `id_comision`: número / INT
- `id_empleado`: texto / VARCHAR(15)
- `id_venta`: número / INT
- `id_producto`: número / INT

#### Cuerpo de la petición

Ninguno.

#### Ejemplo de petición

```http
GET /api/comisiones?id_comision=101
```

#### Campos de respuesta

| **Campo** | **Tipo JSON / SQL** | **Nulabilidad** |
|---|---|---|
| id_comision | número / INT | No admite null |
| id_empleado | texto / VARCHAR(15) | No admite null |
| id_venta | número / INT | No admite null |
| id_producto | número / INT | No admite null |

#### Ejemplo de respuesta

```json
[
  {
    "id_comision": 101,
    "id_empleado": "1090909090",
    "id_venta": 101,
    "id_producto": 101
  }
]
```

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 42 · `GET /api/comisiones/{id_comision}`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Consulta un registro de comisiones. |
| Tabla(s) | comisiones |
| Parámetros de ruta / query | Ruta: id_comision (número / INT) |
| Respuesta exitosa | 200 OK |

**Funcionamiento:** Consulta individual de referencia de comisión al acumulado y línea de venta. La ruta identifica la fila por id_comision; se ejecuta SELECT con todas las columnas de la clave y se devuelve un objeto o 404.

#### Cuerpo de la petición

Ninguno.

#### Ejemplo de petición

```http
GET /api/comisiones/101
```

#### Campos de respuesta

| **Campo** | **Tipo JSON / SQL** | **Nulabilidad** |
|---|---|---|
| id_comision | número / INT | No admite null |
| id_empleado | texto / VARCHAR(15) | No admite null |
| id_venta | número / INT | No admite null |
| id_producto | número / INT | No admite null |

#### Ejemplo de respuesta

```json
{
  "id_comision": 101,
  "id_empleado": "1090909090",
  "id_venta": 101,
  "id_producto": 101
}
```

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 404 | Registro no encontrado | `null` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 43 · `POST /api/comisiones`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Registra un nuevo registro de comisiones. |
| Tabla(s) | comisiones |
| Parámetros de ruta / query | Ninguno |
| Respuesta exitosa | 201 Created |

**Funcionamiento:** Creación mediante INSERT ... RETURNING en comisiones. Empleado con acumulado único y pareja venta–producto existente. No calcula el monto. El objeto de respuesta representa la fila persistida, incluidos los defaults.

#### Cuerpo de la petición

| **Campo** | **Tipo JSON / SQL** | **Oblig.** | **Regla** |
|---|---|---|---|
| id_comision | número / INT | Sí | PK: pk_comisiones; NOT NULL |
| id_empleado | texto / VARCHAR(15) | Sí | NOT NULL; uq_comisiones_empleado  (id_empleado); fk_comisiones_empleado → ventas_por_empleado(id_empleado) |
| id_venta | número / INT | Sí | NOT NULL; fk_comisiones_venta → venta(id_venta, id_producto) |
| id_producto | número / INT | Sí | NOT NULL; fk_comisiones_venta → venta(id_venta, id_producto) |

#### Ejemplo de petición

```json
{
  "id_comision": 101,
  "id_empleado": "1090909090",
  "id_venta": 101,
  "id_producto": 101
}
```

#### Campos de respuesta

| **Campo** | **Tipo JSON / SQL** | **Nulabilidad** |
|---|---|---|
| id_comision | número / INT | No admite null |
| id_empleado | texto / VARCHAR(15) | No admite null |
| id_venta | número / INT | No admite null |
| id_producto | número / INT | No admite null |

#### Ejemplo de respuesta

```json
{
  "id_comision": 101,
  "id_empleado": "1090909090",
  "id_venta": 101,
  "id_producto": 101
}
```

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 400 | Campo obligatorio nulo/omitido o valor fuera de rango SQL | `null` |
| 400 | No existe ventas_por_empleado para id_empleado | `fk_comisiones_empleado` |
| 400 | No existe venta para id_venta, id_producto | `fk_comisiones_venta` |
| 409 | Llave primaria duplicada | `pk_comisiones` |
| 409 | Duplicado en UNIQUE (id_empleado) | `uq_comisiones_empleado` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 44 · `PUT /api/comisiones/{id_comision}`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Reemplaza los campos no PK de un registro de comisiones. |
| Tabla(s) | comisiones |
| Parámetros de ruta / query | Ruta: id_comision (número / INT) |
| Respuesta exitosa | 200 OK |

**Funcionamiento:** Actualización completa mediante UPDATE ... RETURNING sobre comisiones, utilizando id_comision de la ruta. Cambia las referencias respetando su integridad; no calcula ni liquida pagos. Si no existe la fila, responde 404.

#### Cuerpo de la petición

| **Campo** | **Tipo JSON / SQL** | **Oblig.** | **Regla** |
|---|---|---|---|
| id_empleado | texto / VARCHAR(15) | Sí | NOT NULL; uq_comisiones_empleado  (id_empleado); fk_comisiones_empleado → ventas_por_empleado(id_empleado) |
| id_venta | número / INT | Sí | NOT NULL; fk_comisiones_venta → venta(id_venta, id_producto) |
| id_producto | número / INT | Sí | NOT NULL; fk_comisiones_venta → venta(id_venta, id_producto) |

#### Ejemplo de petición

```json
{
  "id_empleado": "1090909090",
  "id_venta": 101,
  "id_producto": 101
}
```

#### Campos de respuesta

| **Campo** | **Tipo JSON / SQL** | **Nulabilidad** |
|---|---|---|
| id_comision | número / INT | No admite null |
| id_empleado | texto / VARCHAR(15) | No admite null |
| id_venta | número / INT | No admite null |
| id_producto | número / INT | No admite null |

#### Ejemplo de respuesta

```json
{
  "id_comision": 101,
  "id_empleado": "1090909090",
  "id_venta": 101,
  "id_producto": 101
}
```

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 400 | Campo obligatorio nulo/omitido o valor fuera de rango SQL | `null` |
| 400 | No existe ventas_por_empleado para id_empleado | `fk_comisiones_empleado` |
| 400 | No existe venta para id_venta, id_producto | `fk_comisiones_venta` |
| 409 | Duplicado en UNIQUE (id_empleado) | `uq_comisiones_empleado` |
| 404 | Registro no encontrado | `null` |
| 500 | Error de acceso a la base de datos | `null` |

---

### 45 · `DELETE /api/comisiones/{id_comision}`

| **Elemento** | **Especificación** |
|---|---|
| Descripción | Elimina un registro de comisiones. |
| Tabla(s) | comisiones |
| Parámetros de ruta / query | Ruta: id_comision (número / INT) |
| Respuesta exitosa | 204 No Content |

**Funcionamiento:** Eliminación mediante DELETE sobre comisiones por id_comision. Elimina el registro de comisión, no la venta ni el acumulado. Una eliminación exitosa retorna 204 sin JSON.

#### Cuerpo de la petición

Ninguno.

#### Ejemplo de petición

```http
DELETE /api/comisiones/101
```

#### Campos de respuesta

Ninguno (sin cuerpo).

#### Errores posibles

| **Código** | **Cuándo** | **Constraint** |
|---|---|---|
| 400 | Tipo incorrecto, campo desconocido o petición inválida | `null` |
| 404 | Registro no encontrado | `null` |
| 500 | Error de acceso a la base de datos | `null` |
