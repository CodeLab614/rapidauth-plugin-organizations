# Validación de Organizaciones 0.1.0

[English](../en/validation-v0.1.0.md) · [Guía de Organizaciones](guia-de-organizaciones.md)

Usa un clon descartable de RapidAuth y una base PostgreSQL de pruebas. La
publicación del plugin tiene la etiqueta Git `0.1.0` y el título `v0.1.0`.
La instalación pública se comprobó con RapidAuth `2.12.0-rc.2`, commit
`c1391880`, y el commit `3ebbc53` del plugin.
[Candidato de RapidAuth](https://github.com/CodeLab614/rapidauth/releases/tag/2.12.0-rc.2) ·
[Publicación de Organizaciones](https://github.com/CodeLab614/rapidauth-plugin-organizations/releases/tag/0.1.0)

## Comprueba la instalación oficial

1. [Prepara RapidAuth en local](guia-de-organizaciones.md#prepara-rapidauth-en-local)
   y sigue [Instala desde el catálogo oficial](guia-de-organizaciones.md#instala-desde-el-catálogo-oficial).
   Usa el catálogo original de ese clon. Comprueba que la vista previa
   conserve los archivos del proyecto.
2. Tras instalar, verifica que la entrada `organizations` en
   `.setup/plugins.lock.json` registre el origen público, la versión
   `0.1.0` y el commit completo que empieza por `3ebbc53`. Repite la
   instalación y comprueba que la CLI indique que la versión ya está
   instalada. Confirma que el commit y el lockfile se conserven y que quede
   un solo conjunto de rutas, registros y migraciones.
3. Ejecuta las comprobaciones desde la raíz de RapidAuth contra la base de
   pruebas. Prisma debe informar que no hay diferencias de esquema. Repite
   `db:deploy` para comprobar que no haya migraciones pendientes.

```bash
bunx --no-install prisma migrate diff --from-config-datasource --to-schema prisma --exit-code
bun run test plugins/organizations
bun run typecheck
bun run lint
```

4. Inicia RapidAuth y entra con una cuenta activa y correo verificado.
   Comprueba que el selector esté debajo del logo del panel. Crea una
   organización, selecciónala y envía una invitación a un correo de prueba.
   Comprueba su entrega en Mailpit y acepta con la cuenta activa y
   verificada de la persona invitada. En su espacio, comprueba que el
   rol de miembro vea **Inicio** y **Ajustes**.
   [Crea y cambia de espacio](guia-de-organizaciones.md#crea-y-cambia-de-espacio) ·
   [Envía y acepta invitaciones](guia-de-organizaciones.md#envía-y-acepta-invitaciones)

## Probar una revisión local

1. Usa un clon nuevo de RapidAuth, una base de pruebas y un clon local de
   Organizaciones. En el clon del plugin, cambia al commit que quieras
   instalar. Comprueba que su `plugin.json` declare la versión solicitada.
2. Crea una etiqueta local con esa versión sin prefijo. En un clon creado
   con `--no-tags` y un commit cuyo manifiesto declara `0.1.0`, ejecuta:

   ```bash
   git tag 0.1.0
   git show refs/tags/0.1.0:plugin.json
   ```

3. En el clon descartable de RapidAuth, ajusta solo la entrada
   `organizations` de `scripts/plugins/official-sources.json` para que
   apunte al clon del plugin mediante una URL absoluta `file://`. Por
   ejemplo, `file:///tmp/organizations-development`.
4. Sigue el procedimiento de instalación desde la raíz de RapidAuth y
   aplica las migraciones. El lockfile debe registrar el origen local y el
   commit de la etiqueta local. Ejecuta las comprobaciones anteriores.
   [Desarrollo de plugins en RapidAuth](https://github.com/CodeLab614/rapidauth/blob/c1391880/docs/es/21-desarrollo-de-plugins.md)

## Comprueba una actualización entre revisiones

Usa otro clon descartable de RapidAuth, otro origen del plugin y una base
PostgreSQL de pruebas aparte. Para probar la actualización a la primera
publicación, crea una revisión sintética `0.0.9` a partir del commit
`6ecac3c` del plugin. En el origen descartable, fija la versión del
manifiesto en `0.0.9` y el límite de compatibilidad excluido en `3.0.0`
para que RapidAuth acepte la prueba. Guarda esos cambios en un commit y
etiquétalo como `0.0.9`. En el mismo origen de pruebas, deja disponible
el commit de destino como `0.1.0`. Instala `organizations@0.0.9` desde
ese origen local y aplica sus migraciones. Agrega una organización,
una membresía y una invitación pendiente. Personaliza un archivo de código
instalado con un cambio independiente de los cambios del candidato.

Desde la raíz del clon descartable de RapidAuth, previsualiza y aplica
la actualización.

```bash
bun run plugin:update organizations@0.1.0 --dry-run
bun run plugin:update organizations@0.1.0
bun install
bun run db:deploy
bunx --no-install prisma migrate diff --from-config-datasource --to-schema prisma --exit-code
```

Comprueba que el lockfile avance al commit de destino y conserve el origen.
Verifica que la organización, la membresía, la invitación pendiente y la
personalización sigan presentes. Repite la actualización y comprueba que
reconozca la versión instalada. Vuelve a ejecutar la migración para verificar
que no haya pasos pendientes.

## Comprobaciones adicionales

| Flujo | Resultado esperado |
| --- | --- |
| Crear o renombrar | Una cuenta elegible queda como propietaria de la nueva organización. Solo un propietario o administrador puede renombrarla. Un identificador inválido o duplicado deja la base sin esa alta. |
| Cambiar de espacio | El selector refleja las membresías vigentes. Revocar el acceso a la organización activa devuelve el panel al espacio personal y conserva el acceso a otras organizaciones. |
| Invitar y aceptar | El correo llega al buzón local. Solo se acepta desde una cuenta activa y verificada con el correo invitado. Una cuenta nueva vuelve al enlace original tras verificar su correo. Reenviar o cancelar invalida el enlace anterior. |
| Gestionar miembros | Suspender y restaurar cambia el acceso y conserva la membresía y el rol. Revocar elimina la membresía. Un administrador global de RapidAuth sin membresía carece de acceso al directorio. |
| Transferir propiedad | La cuenta receptora queda como propietaria, la anterior pasa a administradora y el historial registra los dos cambios. El último propietario activo tiene bloqueadas la salida y la eliminación de su cuenta de RapidAuth. |
| Recursos y cursores | Las notas y escrituras se acotan a la organización solicitada. Una misma cuenta puede editar en una y leer en otra. Se rechazan cursores de otra organización o cuenta. |

[Guía de recursos por organización](recursos-por-organizacion.md)

## Limpia el entorno de pruebas

Detén RapidAuth y los servicios que iniciaste. Si usaste el proyecto
de Compose dedicado de la guía, ejecuta este comando desde la raíz del
clon descartable para eliminar sus contenedores y volumen de la base.

```bash
docker compose -p rapidauth-organizations-check -f docker/compose.yaml down --volumes
```

Elimina los clones descartables de RapidAuth y del plugin y las otras bases o
buzones que hayas iniciado para esta prueba. Registra en el PR las revisiones
exactas del host y del plugin, los comandos, sus resultados y los casos que
quedaron por comprobar.
