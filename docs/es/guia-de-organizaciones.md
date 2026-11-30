# Guía de Organizaciones

[English](../en/organizations-guide.md) · [Validación de la versión](validacion-v0.1.0.md)

Organizaciones ofrece a cada cuenta de RapidAuth un espacio personal y acceso
a las organizaciones a las que pertenece. Cada organización tiene sus propios
roles, membresías e invitaciones. Esta guía cubre la versión publicada `0.1.0`.

## Elige una copia compatible de RapidAuth

- El [manifiesto](../../plugin.json) declara RapidAuth `>=2.12.0 <3.0.0`
  y fija Better Auth y su paquete core en `1.7.15`. Usa la versión de Bun
  indicada en `packageManager` del `package.json` de RapidAuth.
- En un clon de la plantilla, el instalador lee la versión de RapidAuth en
  `package.json`. La etiqueta publicada `2.12.0-rc.2` declara `2.12.0`
  en ese archivo y se verificó con el catálogo oficial. Para repetir la
  prueba, mantén ese clon en modo plantilla y usa una base PostgreSQL
  descartable.
- En un proyecto creado con `project:init`, el instalador lee
  `template.version` en `.setup/project.json`. Comprueba que esa versión
  incluya el soporte de espacios de trabajo y la resolución de etiquetas
  sin prefijo. Si falta o es anterior, sigue el procedimiento de
  actualización de la plantilla. [Actualizar la plantilla](https://github.com/CodeLab614/rapidauth/blob/c1391880/docs/es/10-template-updates.md)
- Organizaciones usa PostgreSQL y Prisma, las sesiones de Better Auth y el
  correo de RapidAuth. Usa la base y la autenticación configuradas en RapidAuth.
  Configura también su correo para enviar las invitaciones.
  [Configuración de RapidAuth](https://github.com/CodeLab614/rapidauth/blob/c1391880/docs/es/00-manual-setup.md)

Para repetir la prueba con el candidato verificado, ejecuta esto desde
una carpeta donde puedas crear un clon temporal. Para clonar RapidAuth
necesitas acceso a su repositorio. [Candidato de RapidAuth](https://github.com/CodeLab614/rapidauth/releases/tag/2.12.0-rc.2)

```bash
git clone --branch 2.12.0-rc.2 --depth 1 https://github.com/CodeLab614/rapidauth.git rapidauth-organizations-check
cd rapidauth-organizations-check
```

## Prepara RapidAuth en local

Si RapidAuth ya tiene una configuración de desarrollo que funciona, usa su
base, autenticación y correo. Para un clon descartable con Docker Compose,
inicia PostgreSQL y Mailpit desde la raíz de RapidAuth. El ejemplo usa los
puertos locales predeterminados y un nombre propio para el proyecto de Compose.
[Configuración con Docker](https://github.com/CodeLab614/rapidauth/blob/c1391880/docs/es/03-docker.md)

```bash
docker compose -p rapidauth-organizations-check -f docker/compose.yaml up -d --wait db mailpit
cp .env.example .env
openssl rand -hex 32
```

El comando de copia es para un clon limpio sin `.env`. Coloca el secreto
generado y los siguientes valores en el `.env` de la raíz.

| Ajuste | Valor para este ejemplo local |
| --- | --- |
| `DATABASE_URL` | `postgresql://rapidauth:rapidauth@localhost:5432/rapidauth?sslmode=disable` |
| `BETTER_AUTH_URL` | `http://localhost:3000` |
| `BETTER_AUTH_SECRET` | El valor hexadecimal de 64 caracteres que generaste |
| `SUPPORT_EMAIL` | `support@example.invalid` |
| `RESEND_API_KEY` | Vacía para el correo local con Mailpit |
| `MAILPIT_SMTP_ADDRESS` | `localhost:1025` si usas los puertos predeterminados de Compose |

Si ya configuraste RapidAuth, conserva su `FROM_EMAIL`. En producción,
configura el `BETTER_AUTH_URL` público, un remitente verificado y la clave
de Resend de RapidAuth para entregar las invitaciones. El correo usa la URL
pública de la app como origen del enlace.
[Referencia de variables de entorno](https://github.com/CodeLab614/rapidauth/blob/c1391880/docs/es/01-environment-variables.md)

## Instala desde el catálogo oficial

Ejecuta estos comandos en orden desde la raíz de RapidAuth.

```bash
bun install
bun run plugin:install organizations@0.1.0 --dry-run
bun run plugin:install organizations@0.1.0
bun install
bun run db:deploy
```

1. El primer `bun install` instala las dependencias de RapidAuth y genera
   Prisma Client mediante su script postinstall.
2. La vista previa muestra la revisión resuelta y los cambios propuestos,
   incluidos el paquete, las rutas y el esquema de Prisma. Conserva los
   archivos del proyecto tal como estaban.
3. Ejecuta la instalación en una terminal interactiva. Revisa la vista
   previa, elige **Yes** en **Apply this plugin preview?** y pulsa Enter.
   La opción predeterminada es **No**. La instalación muestra la versión y
   el commit que resolvió.
4. El segundo `bun install` instala las dependencias declaradas por el
   plugin y genera Prisma Client a partir del esquema actualizado.
5. `bun run db:deploy` aplica las migraciones pendientes a la base
   PostgreSQL configurada en `DATABASE_URL`.

El instalador usa el [repositorio público del plugin](https://github.com/CodeLab614/rapidauth-plugin-organizations)
registrado en el catálogo de RapidAuth. Resuelve la etiqueta Git `0.1.0`,
cuya [publicación en GitHub](https://github.com/CodeLab614/rapidauth-plugin-organizations/releases/tag/0.1.0)
lleva por título `v0.1.0`. Usa la entrada original del catálogo para una
instalación pública.

La instalación copia el código en `plugins/organizations/` y genera las
rutas del panel, la página de invitación y la API en RapidAuth. Registra el
selector de espacios, Better Auth y las traducciones, añade los modelos y
migraciones de Prisma y registra la instalación en `.setup/plugins.lock.json`.
[Manifiesto](../../plugin.json)

### Comprueba la instalación

- Revisa la entrada `organizations` en `.setup/plugins.lock.json`.
  Debe registrar la versión `0.1.0`, el origen
  `https://github.com/CodeLab614/rapidauth-plugin-organizations.git` y el
  commit `3ebbc53c2b1cc1cc65933db37f64012c70217948`, que corresponde a la
  etiqueta publicada.
- Repite `bun run plugin:install organizations@0.1.0`. El instalador indica
  que la versión ya está instalada y conserva el commit registrado.
- Inicia `bun dev` desde esa misma raíz. Abre
  [http://localhost:3000](http://localhost:3000) con la configuración local
  anterior. Con una base vacía, RapidAuth muestra la pantalla para crear
  al primer administrador. Entra con una cuenta activa y correo verificado
  y encuentra el selector de espacios debajo del logo del panel.
  [Primer inicio de RapidAuth](https://github.com/CodeLab614/rapidauth/blob/c1391880/docs/es/00-manual-setup.md#9-inicia-la-app-y-crea-el-admin)
- Crea una organización y envía una invitación de prueba. El buzón local
  predeterminado de Mailpit está en [http://localhost:8025](http://localhost:8025).
  [Lista de comprobaciones](validacion-v0.1.0.md)

Para un despliegue, compila la aplicación con los archivos instalados del
plugin y sigue el procedimiento de RapidAuth para la base y la app. Una
imagen ya compilada de RapidAuth contiene los archivos que estaban presentes
en el momento de construirla.
[Desplegar RapidAuth](https://github.com/CodeLab614/rapidauth/blob/c1391880/docs/es/08-deploy-to-a-vps.md)

## Crea y cambia de espacio

1. Abre el selector debajo del logo y elige **Crear organización**.
2. Ingresa un nombre de 1 a 80 caracteres. Revisa el identificador sugerido.
   Admite de 2 a 64 caracteres con letras minúsculas, dígitos y guiones
   simples entre grupos, por ejemplo `estudio-norte`.
3. Selecciona **Crear organización**. Tu cuenta queda como primera
   propietaria. Elige la organización en el selector para abrirla.
4. Elige **Espacio personal** para volver a tu panel personal. El espacio
   seleccionado se conserva en la sesión actual. Si pierdes acceso a la
   organización elegida, el panel vuelve a tu espacio personal.

[Validación de creación](../../src/organization-schema.ts) ·
[Acciones de espacio](../../src/actions/workspace.ts)

### Panel y permisos

- **Inicio** muestra la organización y la membresía. Propietarios y
  administradores pueden ver miembros activos, invitaciones pendientes,
  membresías suspendidas, totales por rol y hasta cuatro incorporaciones
  recientes.
- **Miembros** abre el directorio para propietarios y administradores.
  Busca por nombre o correo, filtra por rol o estado, u ordena con la
  columna **Se incorporó**.
- **Invitaciones** permite a propietarios y administradores enviar y
  gestionar invitaciones.
- **Ajustes** muestra el identificador y tu membresía. Propietarios y
  administradores pueden renombrar la organización con **Guardar cambios**.
  El identificador se conserva. Una cuenta con rol de miembro ve **Inicio**
  y **Ajustes**.

Los permisos de esta tabla se aplican a la organización seleccionada. El rol
global de RapidAuth es independiente de la membresía.

| Acción | Propietario | Administrador | Miembro |
| --- | --- | --- | --- |
| Ver Inicio y Ajustes | Sí | Sí | Sí |
| Renombrar la organización | Sí | Sí | — |
| Ver el directorio y gestionar invitaciones | Sí | Sí | — |
| Asignar el rol de administrador o miembro a otra membresía activa de administrador o miembro | Sí | — | — |
| Suspender, restaurar o revocar otra membresía | Administradores y miembros | Miembros | — |
| Transferir propiedad a una membresía elegible | Sí | — | — |
| Salir de la organización | Si queda otro propietario activo | Sí | Sí |

[Política de membresías](../../src/members/policy.ts) ·
[Navegación del panel](../../src/dashboard-workspace.tsx)

### Gestiona membresías y propiedad

Selecciona una fila en **Miembros** para ver sus acciones. Para operar en
lote, selecciona de 2 a 25 filas y abre **Acciones**. Puedes asignar roles,
suspender, restaurar o revocar la selección si tienes permiso sobre todas
las membresías seleccionadas. Cada lote se aplica en una transacción.
**Transferir propiedad** se aplica a una sola membresía.

- **Suspender acceso** bloquea el acceso a esta organización y conserva la
  membresía y el rol. **Restaurar acceso** permite volver a seleccionarla.
- **Revocar membresía** elimina el acceso concedido por esa membresía.
  El acceso a otras organizaciones depende de la membresía en cada una.
- **Transferir propiedad** requiere una membresía activa y una cuenta
  activa y verificada. La cuenta receptora queda como propietaria y la
  anterior pasa a administradora en la misma transacción.
- En **Ajustes**, elige **Salir de la organización** y confirma.
  El último propietario activo debe transferir la propiedad antes de
  salir o eliminar su cuenta de RapidAuth.

La base registra incorporaciones, salidas, revocaciones, suspensiones,
restauraciones, cambios de rol y ambos cambios de una transferencia en
`organization_membership_event`. El historial guarda la organización, la
membresía, la cuenta afectada, los estados anterior y nuevo cuando
corresponde y quién actuó cuando está disponible. Se puede consultar tras
eliminar una membresía o cuenta.
[Acciones de membresía](../../src/actions/manage-member.ts) ·
[Migración del historial](../../prisma/migrations/20261129040000_organizations_member_management/migration.sql)

## Envía y acepta invitaciones

1. Selecciona la organización como propietario o administrador. Abre
   **Invitaciones** y elige **Invitar a alguien**.
2. Ingresa el correo. Usa **Idioma del correo para cuentas nuevas** si la
   persona todavía carece de cuenta. Las cuentas existentes reciben el
   mensaje en su idioma guardado. Pulsa **Enviar invitación**.
3. La persona inicia sesión con el correo que recibió el enlace. Si ya
   tiene cuenta, debe estar activa y tener ese correo verificado. Si
   necesita una cuenta, se registra en RapidAuth, verifica el correo y
   vuelve al enlace original.
4. En la página del enlace, selecciona **Aceptar invitación** y luego
   **Abrir Organizaciones**. La aceptación consume la invitación y agrega
   el rol de miembro. La organización aparece en el selector.

Las invitaciones vencen a los siete días. **Invitaciones** lista las
invitaciones pendientes, incluidas las vencidas que puedes reenviar. Busca
por correo, filtra por **Estado**, ordena con **Enviada** y abre una fila para
ver **Detalle de invitación**. **Reenviar invitación** reemplaza el enlace
anterior e inicia otro plazo de siete días. **Cancelar invitación**
invalida el enlace. Si falla la entrega, la invitación queda en la lista
y puedes reenviarla. Las invitaciones de organización conceden membresía.
RapidAuth administra sus propias invitaciones de alta de cuenta.
[Gestión de invitaciones](../../src/actions/manage-invitation.ts) · [Aceptación](../../src/actions/accept-invitation.ts)

## Actualiza una instalación existente

Desde la raíz de RapidAuth, sustituye la versión del ejemplo por la etiqueta
exacta de la publicación que quieras instalar. La versión publicada que
cubre esta guía es `0.1.0`. Usarla en una instalación con esa misma versión
permite comprobar que el comando conserva el estado.

```bash
target_version=0.1.0
bun run plugin:update "organizations@$target_version" --dry-run
bun run plugin:update "organizations@$target_version"
bun install
bun run db:deploy
```

Revisa la vista previa antes de aplicar. El actualizador comprueba el origen
registrado y compara el commit instalado, los archivos locales y la revisión
de destino. Las ediciones independientes se conservan. Si cambiaron las
mismas líneas en el proyecto y en la publicación, revisa el conflicto y
elige **Keep local file**, **Take published file** o **Cancel update**. Para
conflictos en rutas generadas o Prisma, sigue las rutas que indica la CLI y
las instrucciones de conciliación manual de RapidAuth. Cancelar la vista
previa o la actualización conserva la versión instalada.

Tras confirmar, verifica la versión y el commit nuevos en el lockfile y
comprueba que sigan presentes las organizaciones, membresías y
personalizaciones que querías conservar. Aplica las migraciones y vuelve a
compilar la app antes de usar el despliegue actualizado.
[Actualización y conflictos en RapidAuth](https://github.com/CodeLab614/rapidauth/blob/c1391880/docs/es/20-plugins.md#instalar-o-actualizar-un-plugin-oficial)

## Solución de problemas

| Síntoma | Qué revisar |
| --- | --- |
| Versión incompatible de RapidAuth o versión ausente | Revisa el campo de versión que corresponda en [Elige una copia compatible de RapidAuth](#elige-una-copia-compatible-de-rapidauth) y confirma que incluya soporte de espacios. |
| Git no encuentra la publicación | Comprueba origen oficial, etiqueta exacta y versión del manifiesto. Esta publicación usa `0.1.0`. Si el error busca `refs/tags/v0.1.0`, usa una revisión de RapidAuth que resuelva etiquetas sin prefijo. [Corrección del instalador](https://github.com/CodeLab614/rapidauth/pull/130) |
| Error de base o tablas ausentes | Confirma que la app y el comando de migración apunten a la misma base PostgreSQL. Ejecuta `bun install` para regenerar Prisma Client y `bun run db:deploy` para aplicar migraciones pendientes. |
| Falta el selector de espacios | Revisa el lockfile y el archivo generado `lib/plugins/installed-workspaces.ts`. Reinicia el servidor de desarrollo o recompila el despliegue con los archivos instalados. Luego inicia sesión en el panel. |
| La invitación no llega o apunta a otro sitio | Comprueba Mailpit o Resend según tu configuración, el remitente y el `BETTER_AUTH_URL` público. Corrige el envío y reenvía la invitación. |
| La invitación ya no se puede aceptar | Usa la cuenta activa y verificada del correo invitado y el enlace más reciente. Revisa si venció, fue cancelada o ya se aceptó. |
| Una pantalla o acción no está disponible | Revisa el espacio activo, tu rol de membresía vigente y el estado del destinatario. En un lote, todas las filas seleccionadas deben permitir la misma operación. |

## Desarrolla con datos por organización

Usa el espacio activo para navegar. Autoriza cada petición en el servidor
a partir de la cuenta autenticada y su membresía activa en la organización
solicitada. Incluye `organizationId` en el modelo del recurso, las consultas
y las claves de caché. Valida los cursores según el alcance y comprueba el
comportamiento con dos organizaciones y distintos roles de membresía.
[Guía de recursos y ejemplo de notas](recursos-por-organizacion.md)

Para probar una revisión en desarrollo, usa un clon descartable del plugin,
una etiqueta Git local sin prefijo que coincida con `plugin.json` y una copia
de RapidAuth con base de pruebas. La guía de validación muestra cómo cambiar
el catálogo local y probar una actualización desde una versión de prueba.
[Probar una revisión local](validacion-v0.1.0.md#probar-una-revisión-local)
