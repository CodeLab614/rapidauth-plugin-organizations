# Validación de Organizaciones 0.1.0

[English](../en/validation-v0.1.0.md)

El manifiesto admite RapidAuth desde `2.12.0` hasta el final de la serie `2.x`.
Para repetir la validación, usa RapidAuth `2.12.0`, Better Auth `1.7.15` y
una base PostgreSQL de prueba. En un proyecto inicializado con `project:init`, el
instalador lee `template.version` de `.setup/project.json`. Usa una revisión
compatible de la plantilla para esa copia.

## Instalación limpia

Usa una copia del host y una base de pruebas vacías. Apunta el
catálogo de la copia al clon de prueba con la etiqueta local
`v0.1.0`, como explica el README. Previsualiza la instalación, aplícala y
comprueba el ID, el origen y el commit de `.setup/plugins.lock.json`.

```bash
bun install
bun run plugin:install organizations@0.1.0 --dry-run
bun run plugin:install organizations@0.1.0
bun install
bun run db:deploy
bunx --no-install prisma migrate diff --from-config-datasource --to-schema prisma --exit-code
bun run test plugins/organizations
bun run typecheck
```

Repite la instalación para comprobar que no se duplican rutas,
registros ni migraciones. Con los servicios de prueba en ejecución,
inicia sesión y busca el selector debajo del logo del panel. Comprueba que
abra el modal de creación y que el inicio muestre un esqueleto mientras carga.

## Actualización en un origen local

Prepara otro host sin plugins instalados y otra base de datos vacía.
Para probar el primer lanzamiento, usa una base sintética `v0.0.9`
construida desde la revisión del bloque C, `6ecac3c`. Ajusta la versión
solo en un clon de pruebas. Etiqueta el candidato `v0.1.0` en el mismo
origen de prueba. Instala la base, aplica sus migraciones y agrega una
organización, membresías e invitaciones de prueba. Guarda como evidencia
una personalización local de un archivo fuente independiente del cambio
del candidato.

```bash
bun run plugin:update organizations@0.1.0 --dry-run
bun run plugin:update organizations@0.1.0
bun install
bun run db:deploy
bunx --no-install prisma migrate diff --from-config-datasource --to-schema prisma --exit-code
```

Comprueba el avance del registro y la conservación de filas y
personalizaciones. Verifica que la migración nueva quede aplicada una
sola vez. Repite la actualización con la misma versión para comprobar
que el instalador ya la considera instalada. El proceso de actualización
lee el origen y el commit anteriores del registro.

## Flujos que se revisan

| Flujo                | Resultado esperado                                                                                                                                                |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Crear o renombrar    | Una cuenta elegible puede crear y queda como propietaria. El renombre requiere rol de gestión en ese espacio.                                                     |
| Cambiar de espacio   | El selector refleja las membresías vigentes. Si se revoca el espacio activo, el panel vuelve al espacio personal.                                                 |
| Invitar y aceptar    | El correo llega al buzón local. Solo la cuenta activa y verificada con el correo invitado puede aceptar.                                                          |
| Gestionar miembros   | Los roles se aplican por organización. Suspensión, restauración y revocación cambian el acceso.                                                                   |
| Transferir propiedad | Ambos cambios de rol y sus entradas de auditoría se guardan juntos. El último propietario queda protegido.                                                        |
| Recursos y cursores  | Las notas y mutaciones se acotan a la organización. Una cuenta puede tener acceso de edición en un espacio y de lectura en otro. Los cursores ajenos se rechazan. |

## Comprobar el origen oficial

Después de publicar `v0.1.0`, repite la instalación limpia con el
catálogo oficial de RapidAuth. Comprueba que el origen de
`.setup/plugins.lock.json` apunte al repo público y que el commit coincida
con la etiqueta publicada. Aplica las migraciones y abre el selector debajo
del logo del panel de esa copia.

[Guía de recursos](recursos-por-organizacion.md)
