# 0001 — Aislamiento y permisos por organización

**Fecha:** 2026-11-28
**Estado:** propuesta
**Issue:** #116
**Reemplaza a:** —
**Reemplazada en:** —

## Contexto

Una cuenta de RapidAuth puede pertenecer a varias organizaciones. Cada organización necesita sus propios roles y su creación debe dejarla con un propietario incluso si falla una escritura en la base de datos.

## Decisión

Better Auth guarda los roles de organización en las membresías. Cada membresía vincula una organización con una cuenta. Los roles globales de RapidAuth siguen rigiendo los permisos de la aplicación. Las operaciones de una organización deben comprobar en el servidor la membresía y el rol para el `organizationId` solicitado.

La acción de creación exige una sesión y comprueba en la transacción que la cuenta esté activa y tenga el correo verificado. Better Auth asigna `owner` a la cuenta creadora. La acción ejecuta ambas escrituras en una transacción de Prisma y conserva la organización activa de la sesión.

La membresía suspendida conserva su rol. El selector, las lecturas y cambios
del espacio y la gestión de invitaciones requieren una membresía sin
suspender. Los permisos de un propietario o administrador dependen de su rol
en la organización solicitada.

Un propietario puede transferir la propiedad a una cuenta activa y verificada
con una membresía sin suspender. La acción promueve a la persona receptora,
asigna el rol de administrador a la anterior y registra ambos cambios en una
sola transacción. PostgreSQL serializa las bajas de propietarios y rechaza la
de la última membresía propietaria, incluso por eliminación de cuenta. El
plugin agrupa las eliminaciones de sesiones, credenciales y cuenta de Better
Auth en una transacción para revertirlas juntas cuando se rechaza la operación.

## Alternativas descartadas

Un rol global de organización concedería permisos en todas las organizaciones. Un sistema de roles propio duplicaría las comprobaciones de membresía y permisos de Better Auth. Usar transacciones separadas podría dejar a la organización sin propietario si falla la membresía.

## Consecuencias

El plugin añade tablas para las organizaciones, membresías e invitaciones y un campo opcional para la organización activa en la sesión. Los identificadores son únicos y cada cuenta tiene como máximo una membresía por organización. Aplica la migración antes de aceptar solicitudes de creación.

PostgreSQL guarda el historial de membresías en la misma transacción que cada
cambio. El historial conserva los identificadores incluso si se elimina la
cuenta o membresía, y comienza a partir de la migración.

## Revisar si

Revisar cuando una actualización de Better Auth cambie los permisos de organización o cuando su API pública haga la creación atómica por defecto.

## Mejoras futuras

Comprobar la cuenta y su membresía activa en la organización solicitada en cada operación nueva.

## Referencias

- [Plan de Organizaciones, RapidAuth #116](https://github.com/CodeLab614/rapidauth/issues/116)
- [Plugin de organizaciones de Better Auth](https://better-auth.com/docs/plugins/organization)
