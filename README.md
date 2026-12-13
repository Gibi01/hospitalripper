# Hospital Ripper — TP Desarrollo de Software

Aplicación web para buscar profesionales por especialidad, reservar turnos médicos y gestionar agendas y asistencia.

**Autor:** Gobbo Facundo — legajo 52288. Trabajo individual autorizado por el docente. La propuesta adopta un alcance equivalente a dos integrantes.

## Proyecto

- [Frontend](frontend-dsw/): React, TypeScript, Vite y Material UI.
- [Backend](backend-dsw/): Express, TypeScript, MikroORM y MySQL; autenticación mediante Better Auth.
- [Documentación](docs/README.md).

## Agenda por fecha

En **Mi agenda**, seleccioná una fecha concreta del calendario para cargar uno o más bloques de atención. Los bloques solo habilitan las fechas ingresadas. Los turnos confirmados conservan su horario aunque cambie la disponibilidad. Para cancelar un turno, abrilo desde **Mis turnos → Turnos con pacientes** e indicá el motivo. El sistema encola un correo para el paciente.

## Correo en desarrollo

1. Verificá un dominio o subdominio en Resend con los registros DNS que te indique. Para los enlaces de recuperación, dejá desactivado el seguimiento de clics en el dominio de envío.
2. En `backend-dsw/.env`, configurá `RESEND_API_KEY` con una clave de solo envío y `RESEND_FROM` con un remitente de ese dominio. Usá `APP_ORIGIN=http://localhost:5173` para que los enlaces de recuperación abran la aplicación local.
3. Reiniciá el backend local. El arranque de desarrollo actualiza el esquema. Para probar la entrega, registrá una cuenta con un buzón de pruebas y pedí un enlace desde **¿Olvidaste tu contraseña?**.

El backend revisa los turnos pendientes cada minuto. Si la reserva se hizo cuando ya había pasado la hora de uno de los avisos, se envía solo el aviso que todavía corresponda. Los correos de turnos se guardan en una cola y se reintentan ante errores. El aviso de alta y el enlace de recuperación se envían al momento de la solicitud.

Para probar **Contacto**, agregá `CONTACTO_EMAIL` en `backend-dsw/.env` con la dirección de un buzón que reciba correo y reiniciá el backend. En `/contacto`, completá el formulario con datos ficticios y usá un correo al que tengas acceso. Buscá **Nuevo mensaje desde Hospital Ripper** en el buzón definido en `CONTACTO_EMAIL`. Al responder, el destinatario debe ser el correo ingresado en el formulario.

## Estado de la documentación

Se incluyen la propuesta funcional y su matriz de cumplimiento. Las instrucciones completas de instalación desde cero, la documentación de API, la evidencia de ejecución de pruebas y los enlaces de entrega están pendientes. Este índice no certifica que la aplicación esté lista para aprobación.
