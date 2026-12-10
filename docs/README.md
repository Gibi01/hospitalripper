# Documentación

## Propuesta y alcance

- [Propuesta del TP](proposal.md): integrante, tema, modelo y alcance equivalente a dos integrantes.
- [Matriz de cumplimiento](matriz-cumplimiento.md): relación entre requisitos, pantallas, API, evidencia y pendientes.

## Entrega pendiente de completar

- Instalación y ejecución desde cero, incluida la preparación de la base de datos.
- Referencia de API con autenticación, solicitudes, respuestas y errores.
- Resultados reproducibles de pruebas automatizadas.
- Registro de avances y enlaces al seguimiento de tareas.
- Video de demostración, PR/MR de entrega, despliegue y acceso para evaluación.

No se han incorporado enlaces ni resultados que no estén verificados.

## Operación en producción

- [Despliegue manual en la VM](operacion-vm.md). Arquitectura, directorios, actualización desde GitHub, migraciones y recuperación.

## Actualización de una base existente

Antes de publicar la versión que guarda la especialidad del turno, aplicá [turno-especialidad.sql](../backend-dsw/sql/turno-especialidad.sql) una sola vez en la base existente, si aún no tiene esas columnas. Las instalaciones nuevas crean las columnas al preparar el esquema. Los turnos anteriores conservan la especialidad sin registro.

## Referencias de la cátedra

- [Enunciado](https://github.com/utnfrrodsw/tp).
- [Formato de documentación](https://github.com/utnfrrodsw/tp/blob/main/docs.md).
- [Plantilla de propuesta](https://github.com/utnfrrodsw/tp/blob/main/proposal.md).
- [Aclaraciones](https://github.com/utnfrrodsw/tp/blob/main/FAQ.md).
