# Vincular recursos a una organización

[English](../en/organization-resources.md) · [Guía de Organizaciones](guia-de-organizaciones.md)

Este ejemplo guarda notas compartidas. Una cuenta puede editar las notas
de una organización donde es propietaria o administradora y leer las de
otra donde es miembro. Cada petición comprueba la membresía vigente en la
organización indicada.

## Guardar el alcance del recurso

Añade `organizationId` obligatorio al modelo que posee el recurso e
inclúyelo en el índice de su lista. El ejemplo usa una cadena y valida la
organización en el servidor. La aplicación controla la integridad de esa
referencia y la retención de las notas. Guarda el modelo en el esquema
Prisma de tu proyecto y aplica su migración con el proceso de desarrollo
de RapidAuth. Deja el fragmento de Organizaciones bajo el control del
instalador para que pueda actualizar el plugin.
[Migraciones de RapidAuth](https://github.com/CodeLab614/rapidauth/blob/c1391880/docs/es/00-manual-setup.md#migraciones-de-la-base-de-datos)

Al crear un recurso, valida la sesión, bloquea la organización y comprueba
la membresía y el rol en la misma transacción que el alta. Guarda ese ID en
la fila. Define la retención del recurso en el proyecto si algún día
habilitas la eliminación de organizaciones.

## Aplicar el alcance en el servidor

| Membresía vigente en la organización solicitada | Leer | Renombrar |
| ----------------------------------------------- | ---- | --------- |
| Propietario o administrador                     | Sí   | Sí        |
| Miembro                                         | Sí   | —         |
| Suspendida, revocada o ausente                  | —    | —         |

- **Lecturas.** Usa el ID solicitado y el de la cuenta autenticada. La
  consulta comprueba que la sesión y la membresía sigan vigentes. Si la
  lectura es de un solo recurso, añade el ID de esa fila al mismo filtro.
- **Listas.** El cursor pertenece a una cuenta, organización, orden y
  consulta. Usa los helpers de RapidAuth para validar su forma y pedir
  `limit + 1` filas. Incluye el ID de la cuenta y de la organización en
  la clave de caché. Si añades filtros, inclúyelos en la huella y la clave.
  Devuelve las páginas con `Cache-Control: private, no-store`.
- **Mutaciones.** Valida la entrada y vuelve a comprobar los permisos en
  una acción de servidor. Bloquea la sesión y la cuenta, luego la
  organización y finalmente la membresía en la misma transacción. Filtra
  la escritura por ID de recurso y de organización. Una escritura que
  afecta cero filas devuelve el mismo resultado que un rechazo de permiso.
- **Panel.** La selección de espacio ayuda a navegar. Cada lectura y
  acción deriva la autorización de la membresía vigente aunque el ID
  provenga de la selección. Hidrata la primera página con la consulta
  compartida, usa `useCursorQuery` para continuar e invalida la clave de
  esa organización después de una mutación. Limpia la lista visible ante
  un rechazo de acceso.

La [receta copiable](../examples/organization-notes.md) contiene el
modelo, la lectura, la ruta GET y la acción que renombra. Usa los helpers
del plugin **0.1.0** instalado por nombre de archivo y comprueba esos
imports al actualizar el plugin. Aplica el patrón en tu proyecto o en
un plugin que requiera Organizaciones ya instalado.

## Verificar el comportamiento

1. Usa una cuenta propietaria en Estudio Norte y miembro en Colectivo
   Central. Crea al menos dos notas en cada espacio. Cambia el espacio
   activo y comprueba la lectura y la edición según el rol.
2. Pide una página con `limit=1` y sigue su cursor. Comprueba que el mismo
   cursor se rechace con `400` al usarlo en otra organización o con
   otra cuenta que tenga acceso a la lista solicitada.
3. Intenta renombrar una nota de Colectivo Central indicando Estudio
   Norte. La acción rechaza el cambio y la nota conserva su título.
4. Suspende la membresía en uno de los espacios, comprueba el rechazo de
   la siguiente lectura y restáurala. Revócala y vuelve a comprobar el
   acceso. La cuenta conserva sus permisos en el otro espacio.

[Decisión sobre aislamiento y permisos](../adr/es/0001-aislamiento-y-permisos-por-organizacion.md)
