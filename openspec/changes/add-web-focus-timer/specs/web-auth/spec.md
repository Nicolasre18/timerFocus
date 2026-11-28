# Spec Delta

## Purpose

Protege el acceso a la aplicación y a los datos de cada persona mediante cuentas de Supabase Auth, con registro abierto, sesión web persistente, rutas protegidas y aislamiento por usuario.

## ADDED Requirements

### Requirement: Registro con email y contraseña
El sistema SHALL permitir el registro abierto con correo electrónico y contraseña y SHALL exigir la confirmación del correo antes de considerar la cuenta verificada.

#### Scenario: Registro correcto
- **WHEN** la persona introduce un correo nuevo y una contraseña válida
- **THEN** se crea la cuenta y se envía un correo de confirmación

#### Scenario: Correo ya registrado
- **WHEN** la persona intenta registrarse con un correo existente
- **THEN** el sistema rechaza el registro e indica el motivo

### Requirement: Inicio y cierre de sesión
El sistema SHALL permitir iniciar sesión con correo y contraseña y SHALL cerrar la sesión eliminando la cookie de autenticación.

#### Scenario: Iniciar sesión
- **WHEN** la persona introduce credenciales correctas
- **THEN** se crea una sesión y se abre el temporizador con sus datos

#### Scenario: Cerrar sesión
- **WHEN** la persona pulsa "Cerrar sesión"
- **THEN** la cookie se elimina y las páginas privadas dejan de ser accesibles

### Requirement: Recuperación de contraseña
El sistema SHALL permitir solicitar un correo de restablecimiento y SHALL permitir guardar una contraseña nueva mediante el enlace recibido.

#### Scenario: Solicitar restablecimiento
- **WHEN** la persona introduce su correo en "Olvidé mi contraseña"
- **THEN** el sistema envía un enlace de restablecimiento sin revelar si la cuenta existe

#### Scenario: Guardar contraseña nueva
- **WHEN** la persona abre el enlace y guarda una contraseña válida
- **THEN** puede iniciar sesión con la nueva contraseña

### Requirement: Protección de rutas
El sistema SHALL impedir el acceso a las páginas del temporizador, el panel y los ajustes a quien no tenga una sesión válida verificada en servidor, y SHALL redirigirlo al inicio de sesión.

#### Scenario: Acceso sin sesión
- **WHEN** una persona sin sesión abre directamente la URL del panel
- **THEN** el sistema la redirige a la página de inicio de sesión

#### Scenario: Sesión caducada
- **WHEN** la sesión ha caducado y la persona navega a una página privada
- **THEN** la sesión se refresca si es posible o se redirige al inicio de sesión

### Requirement: Aislamiento de datos por usuario
El sistema SHALL garantizar en la base de datos que cada persona solo pueda leer y modificar sus propias sesiones, distracciones y ajustes, incluso si conoce el identificador de otro registro.

#### Scenario: Leer datos ajenos
- **WHEN** una persona intenta consultar la sesión de otro usuario
- **THEN** la base de datos devuelve ninguna fila

#### Scenario: Escribir datos ajenos
- **WHEN** una persona intenta crear una sesión con el identificador de otro usuario
- **THEN** la base de datos rechaza la operación

### Requirement: Preparación para SSO
El sistema SHALL permitir configurar el dominio de la cookie de sesión mediante una variable de entorno, sin cambiar el código, para compartir la sesión con otra aplicación bajo el mismo dominio padre.

#### Scenario: Dominio configurado
- **WHEN** se define un dominio padre común en el entorno de despliegue
- **THEN** la cookie de sesión se emite para ese dominio y la otra aplicación puede leerla

#### Scenario: Sin dominio configurado
- **WHEN** la variable de dominio está vacía en un despliegue en vercel.app
- **THEN** la cookie queda limitada al host de la aplicación y el funcionamiento es normal
