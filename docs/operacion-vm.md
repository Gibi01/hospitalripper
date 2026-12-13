# HospitalRipper en producción

Guía de operación y actualización desde GitHub. La actualización manual incluye los cambios de base de datos. La automática prepara y activa versiones sin cambios de migraciones.

## Qué corre en cada capa

El equipo físico ejecuta **VirtualBox**, que aloja una máquina virtual con **Ubuntu Server**. Ubuntu ejecuta **Nginx** y el proceso **Node.js** del backend, y guarda los archivos compilados del frontend. Cloudflare está fuera de la VM. La ubicación de MySQL depende del valor de `DB_HOST` en el entorno de producción.

```mermaid
flowchart TB
    Usuario["Navegador del usuario · ejecuta React"] -->|HTTPS| CF["Cloudflare · entrada pública"]
    CF --> Nginx
    subgraph VM["Ubuntu Server · dentro de VirtualBox"]
      Nginx["Nginx · recibe y distribuye solicitudes"]
      Web["Archivos del frontend · frontend-dsw/dist"]
      API["Node.js + Express · backend-dsw/dist/app.js"]
      Nginx -->|Páginas y recursos| Web
      Nginx -->|Solicitudes /api/| API
    end
    API -->|MikroORM| DB[("MySQL · ubicación según DB_HOST")]
```

| Pieza | Ubicación | Función |
|---|---|---|
| **VirtualBox y Ubuntu Server** | PC anfitriona y VM, respectivamente | VirtualBox ejecuta la VM y Ubuntu administra sus archivos, red y procesos. |
| **Cloudflare** | Servicio externo | Recibe las solicitudes al dominio público y las encamina hacia la instalación. |
| **Nginx** | Proceso en Ubuntu | Sirve el sitio y sus recursos. Las rutas de la interfaz, como `/doctores`, se resuelven entregando `index.html`. Las que empiezan con `/api/` se reenvían a Express conservando el prefijo. |
| **Frontend** | Los archivos están en Ubuntu y React se ejecuta en el navegador | Vite compila TypeScript, React y Material UI en `frontend-dsw/dist/`. El navegador descarga esos archivos, dibuja la interfaz y consulta la API. |
| **Backend** | Proceso Node.js en Ubuntu | Express recibe las solicitudes de la API y aplica las reglas del sistema. Better Auth gestiona las sesiones. La entrada del proceso es `backend-dsw/dist/app.js`. |
| **Datos** | MySQL local o remoto | MySQL guarda usuarios, turnos, agendas y especialidades. MikroORM se ejecuta dentro del backend y traduce sus operaciones a consultas de base de datos. También aplica y registra migraciones. |

### Dos solicitudes de ejemplo

1. **Abrir `/doctores`.** La solicitud llega por Cloudflare a Nginx. Nginx entrega `index.html` y los archivos de la interfaz. React empieza a ejecutarse en el navegador. Si necesita el catálogo, hace una segunda solicitud a la API.
2. **Reservar un turno.** React envía `POST /api/turnos`. Nginx lo reenvía a Express. La API comprueba la sesión y valida la reserva. Si corresponde, guarda el turno en MySQL mediante MikroORM y devuelve una respuesta JSON al navegador.

**GitHub participa en el despliegue.** Un `push` deja el código disponible para la VM. En la [actualización manual](#actualización-manual-después-de-un-push), Git obtiene el commit y pnpm instala dependencias y compila. Una vez activa la versión, las solicitudes del sitio siguen el recorrido del diagrama.

## Árbol del repositorio

```text
hospitalripper/
├── docs/                         Guías y documentación del proyecto
├── frontend-dsw/
│   ├── src/
│   │   ├── Paginas/              Pantallas y recorridos de usuario
│   │   ├── Componentes/          Interfaz reutilizable
│   │   └── Servicios/            Clientes de la API
│   ├── public/                   Imágenes, iconos y demás recursos estáticos
│   ├── e2e/                      Pruebas de navegador
│   ├── package.json              Dependencias y comandos del frontend
│   ├── pnpm-lock.yaml            Versiones exactas de las dependencias
│   └── dist/                     Sitio compilado que sirve Nginx
└── backend-dsw/
    ├── src/
    │   ├── app.ts                Entrada de Express y registro de rutas
    │   ├── recursos/             Módulos de negocio, como doctores y turnos
    │   ├── shared/               Configuración, conexión, autenticación y scripts
    │   └── migrations/           Migraciones de MikroORM en TypeScript
    ├── sql/                      Scripts SQL históricos
    ├── package.json              Dependencias y comandos del backend
    ├── pnpm-lock.yaml            Versiones exactas de las dependencias
    └── dist/                     JavaScript compilado, incluidos app.js y migrations/
```

## Árbol de producción de referencia

Las rutas siguientes ilustran un despliegue con versiones separadas. Deben adaptarse a la instalación activa. El nombre de la unidad, el usuario del proceso y la configuración de Nginx se verifican antes de desplegar.

```text
/srv/hospitalripper/
├── repo/                         Checkout de Git para recibir commits de GitHub
├── releases/
│   ├── <commit-anterior>/        Código, dependencias y compilados anteriores
│   └── <commit-nuevo>/           Código, dependencias y compilados nuevos
├── current -> releases/<commit>  Enlace a la versión activa
└── shared/
    ├── backend.env               Variables y secretos de producción, fuera de Git
    └── backups/                  Copias de respaldo, si se guardan en esta VM
```

En este esquema, Nginx sirve `current/frontend-dsw/dist` y el proceso de Node arranca desde `current/backend-dsw`. Preparar una versión en otro directorio permite compilarla mientras la versión anterior sigue atendiendo tráfico.

## Actualización manual después de un push

```mermaid
flowchart LR
    Push["Push a GitHub"] --> Commit["Identificar commit"]
    Commit --> Build["Compilar API y frontend"]
    Build --> DB{"¿Cambia el esquema?"}
    DB -->|Sí| Migrar["Respaldar y migrar"]
    DB -->|No| Activar["Activar versión y reiniciar API"]
    Migrar --> Activar
    Activar --> Pruebas["Comprobar API y sitio"]
    Pruebas -->|Falla| Volver["Reactivar versión anterior"]
```

### 1. Identificar la instalación activa

Desde una sesión SSH en la VM, consultar el proceso de la API y la configuración de Nginx. Los comandos de esta sección son de lectura.

```bash
hostname
systemctl list-units --type=service --all | grep -Ei 'hospital|ripper|node|pm2'
ps -eo pid,ppid,user,comm | awk '$4 ~ /^(node|npm|pm2|PM2)$/'
sudo nginx -T 2>&1 | grep -E 'server_name|root |try_files|location /api|proxy_pass'
```

| Si la instalación usa | Comprobación |
|---|---|
| systemd | `systemctl show NOMBRE_REAL.service -p WorkingDirectory -p User -p EnvironmentFiles -p MainPID` muestra el directorio, el usuario y la ubicación de los archivos de entorno. |
| PM2 | `pm2 list` y `pm2 describe NOMBRE_REAL`, desde la cuenta que administra el proceso, muestran la ruta y el estado. |
| Un enlace `current` | `readlink -f /ruta/real/current` identifica la versión activa. |
| Un checkout único de Git | `git rev-parse --show-toplevel` identifica la raíz y `git log -1 --oneline` muestra su commit. El commit del checkout puede diferir del proceso en ejecución si hubo una actualización parcial. |

Registrar la versión activa, el dominio, el puerto de Express y el mecanismo de reinicio. Confirmar el acceso al remoto mediante `git remote -v` y las versiones instaladas mediante `node --version` y `pnpm --version`. Ambos paquetes declaran pnpm 10.18.0.

### 2. Obtener el commit y preparar la versión

El ejemplo usa una rama `main` y el esquema de versiones separadas. Sustituir `base`, `rama` y `servicio` por los valores de la instalación. `git fetch` actualiza las referencias de GitHub. El SHA mostrado debe coincidir con el commit previsto para producción.

```bash
base=/srv/hospitalripper
rama=main
servicio=hospitalripper.service

git -C "$base/repo" fetch origin "$rama" &&
commit=$(git -C "$base/repo" rev-parse FETCH_HEAD) &&
printf 'Commit recibido: %s\n' "$commit"
```

Una vez verificado el SHA, crear un checkout nuevo en `releases/`. La cuenta de despliegue necesita permisos para escribir en ese directorio. Si la versión ya existe, comprobar su commit y su estado antes de reutilizarla.

```bash
version="$base/releases/$commit"
mkdir -p "$base/releases" &&
git -C "$base/repo" worktree add --detach "$version" "$commit"
```

**Instalación con un único checkout.** Usar la raíz real del checkout en lugar de `"$base/repo"` para obtener el commit. Registrar el commit anterior y conservar una copia de los compilados para poder volver a servirlos. Programar la ventana de actualización, ya que compilar dentro del checkout activo puede reemplazar archivos que Nginx está sirviendo. Una vez verificado el SHA, definir `version` con la ruta del checkout y ejecutar:

```bash
test -z "$(git -C "$version" status --porcelain)" &&
test "$(git -C "$version" branch --show-current)" = "$rama" &&
git -C "$version" merge-base --is-ancestor HEAD "$commit" &&
git -C "$version" merge --ff-only "$commit" &&
test "$(git -C "$version" rev-parse HEAD)" = "$commit"
```

Continuar con la compilación en ese directorio. En la sección 5, pasar directamente al reinicio del proceso.

### 3. Instalar dependencias y compilar

Ejecutar los comandos de compilación con las dependencias de desarrollo disponibles. TypeScript y Vite se necesitan en esta etapa. Para un sitio y una API publicados en el mismo dominio, `VITE_API_URL=/api` se fija en la compilación del frontend.

```bash
(
  cd "$version/backend-dsw" &&
  pnpm install --frozen-lockfile &&
  pnpm run build &&
  test -f dist/app.js
) &&
(
  cd "$version/frontend-dsw" &&
  pnpm install --frozen-lockfile &&
  VITE_API_URL=/api pnpm run build &&
  test -f dist/index.html
)
```

El lockfile evita que una misma versión del código instale dependencias distintas en cada despliegue. Continuar cuando ambas compilaciones terminen correctamente.

### 4. Aplicar migraciones cuando corresponda

Verificar que el backend use `NODE_ENV=production`, el `APP_ORIGIN` público con HTTPS, los valores `DB_*` y `BETTER_AUTH_SECRET`. Si MySQL requiere TLS, comprobar también el certificado y su ruta. La sesión SSH puede tener un entorno distinto al proceso de la API.

Antes de aplicar cambios de esquema, confirmar que la base es la de producción y que existe un respaldo recuperable. Una vez cargado el entorno mediante el mecanismo de la instalación, ejecutar desde el backend de la versión nueva:

```bash
(
  cd "$version/backend-dsw" &&
  NODE_ENV=production pnpm run migration:up
)
```

El script ejecuta las migraciones pendientes desde `dist/migrations/` y registra las aplicadas en `mikro_orm_migrations`. Express omite la sincronización automática de esquema en producción. La migración va antes de activar el código que depende de ella. Ejecutar una sola instancia del migrador. Si falla, detener el despliegue y revisar el esquema y el historial antes de reintentar. La configuración del proyecto usa `transactional: false`.

`db:init-production` se reserva para una base vacía. `db:prepare` sincroniza el esquema y `db:reset` puede borrar datos. La actualización de una base existente usa la migración de la versión.

### 5. Activar la versión y comprobar el servicio

En el esquema con `current`, anotar el destino anterior. El cambio de enlace del ejemplo supone que Nginx y el proceso de backend ya están configurados para leer desde `current`.

```bash
anterior=$(readlink -f "$base/current") &&
test -d "$anterior/backend-dsw" &&
test -f "$version/backend-dsw/dist/app.js" &&
test -f "$version/frontend-dsw/dist/index.html" &&
printf 'Versión anterior: %s\n' "$anterior" &&
temporal=$(mktemp -d "$base/.activar.XXXXXX") &&
ln -s "$version" "$temporal/current" &&
mv -Tf "$temporal/current" "$base/current" &&
rmdir "$temporal"
```

Reiniciar el backend mediante el gestor identificado. Ejemplo con systemd:

```bash
sudo systemctl restart "$servicio" &&
sudo systemctl is-active "$servicio"
```

Si el proceso está administrado por PM2, utilizar `pm2 restart NOMBRE_REAL` desde su cuenta administradora y comprobar la ruta que muestra `pm2 describe NOMBRE_REAL`. Nginx solo requiere validación y recarga si se cambió su configuración. En ese caso, utilizar `sudo nginx -t && sudo systemctl reload nginx`.

Verificar las capas en orden. Sustituir el puerto y dominio de ejemplo por los valores reales:

```bash
curl -fsS http://127.0.0.1:3000/api/health
curl -fsS https://hospitalripper.com/api/health
curl -fsS -o /dev/null https://hospitalripper.com/doctores
```

- **API local.** `/api/health` debe devolver `{"status":"ok"}`. El endpoint ejecuta `SELECT 1` para verificar la conexión con MySQL.
- **API pública.** La misma respuesta desde el dominio comprueba el paso por Cloudflare y Nginx.
- **Frontend.** Abrir el sitio, recargar una ruta interna y probar una función afectada por la versión. Una respuesta HTTP correcta por sí sola no comprueba que la aplicación funcione.
- **Registro.** Guardar el SHA anterior y el nuevo, la fecha y hora, el resultado de las migraciones y las comprobaciones realizadas.

### 6. Volver a la versión anterior si falla la activación

Consultar los registros de la API y de Nginx. Con systemd, los registros recientes se pueden leer mediante `sudo journalctl -u "$servicio" -n 80 --no-pager`. En un despliegue con versiones separadas, repetir el cambio de enlace de la sección 5 usando como `version` la ruta anterior registrada. Reiniciar el backend y repetir las comprobaciones públicas. En un checkout único, recuperar el código y los compilados correspondientes al commit anterior antes de reiniciar.

Volver al código anterior solo es viable si el esquema sigue siendo compatible con él. Si la migración fue aditiva, puede conservarse la columna y evitar pérdida de datos. Si cambió o eliminó datos, la recuperación requiere el procedimiento específico de esa migración y el respaldo acordado.

## Ejemplo de migración · Descripción del médico

[`Migration20261208000000`](../backend-dsw/src/migrations/Migration20261208000000.ts) agrega `doctor.descripcion VARCHAR(500) NULL` si la columna falta. Si ya existía por el SQL de la versión 1.0.1, la migración conserva las descripciones guardadas. Comprobar el tipo y la nulabilidad en ambos casos.

En el cliente de MySQL conectado a la base objetivo:

```sql
SELECT DATABASE();
SHOW COLUMNS FROM doctor LIKE 'descripcion';
SELECT name, executed_at
FROM mikro_orm_migrations
WHERE name = 'Migration20261208000000';
```

Se espera `varchar(500)`, `Null = YES` y una fila en el historial. Para probar la migración en una base de ensayo con el esquema anterior, ejecutarla dos veces. La primera aplica el cambio y la segunda debe dejarla sin trabajo pendiente. La reversión de código conserva la columna. Eliminarla descartaría las descripciones almacenadas.

La configuración y el ejecutor viven en [`orm.ts`](../backend-dsw/src/shared/db/orm.ts) y [`aplicar-migraciones.ts`](../backend-dsw/src/shared/scripts/aplicar-migraciones.ts).

La migración [`Migration20261209000000`](../backend-dsw/src/migrations/Migration20261209000000.ts) agrega el campo `doctor.tratamiento` para las opciones `Dr` y `Dra`. El campo admite `NULL` para conservar los registros anteriores. Se aplica con el mismo comando `migration:up` antes de activar la versión que lo usa.

La migración [`Migration20261211000000`](../backend-dsw/src/migrations/Migration20261211000000.ts) agrega la fecha de cada bloque de agenda y la respuesta sobre primera consulta, y amplía los tipos de notificaciones de turnos sin quitar los anteriores. Los bloques semanales anteriores quedan disponibles para recuperar duraciones históricas. Para abrir nuevas reservas después de activar esta versión, cargá las fechas de atención de cada profesional. Las reservas existentes se conservan.


## Correo del formulario de contacto

El envío de correo está pausado. El formulario de contacto informa que el servicio no está disponible y las notificaciones de turnos quedan pendientes en la base. La recuperación de contraseña se habilitará cuando se conecte el nuevo proveedor.

## Actualización automática cada hora

El [script de actualización](../deploy/actualizar.sh) consulta `origin/main` y lo compara con el commit activo. Cuando hay un commit nuevo, instala y compila los dos paquetes en `releases/<SHA>.<sufijo>`. Si falla un paso, descarta esa preparación y mantiene `current`. Con ambos compilados listos, cambia el enlace, reinicia el backend y verifica `/api/health`. Si falla esa comprobación, restaura el enlace anterior y vuelve a iniciar ese backend.

### Instalar en la VM

1. Comprobar que Nginx y el backend usen `current` y que la ruta activa sea un checkout dentro de `releases/`. Configurar una cuenta de despliegue con permiso de escritura sobre `repo/`, `releases/` y el directorio que contiene `current`. Esa cuenta necesita acceso a GitHub sin una terminal interactiva y acceso a `node` y `pnpm` en su `PATH`. La cuenta que ejecuta el proceso web puede ser distinta.
2. Desde el checkout que contiene estos archivos, instalar el script y las unidades. Si la cuenta de despliegue no se llama `hospitalripper`, ajustar `User=` en la unidad instalada antes de arrancarla.

   ```bash
   sudo install -D -m 0755 deploy/actualizar.sh /usr/local/libexec/hospitalripper/actualizar.sh
   sudo install -m 0644 deploy/systemd/hospitalripper-actualizar.{service,timer} /etc/systemd/system/
   ```

3. Si los valores reales difieren de los del ejemplo, crear `/etc/hospitalripper/deploy.env` con los que correspondan. Este archivo configura el despliegue. Las credenciales de la aplicación siguen en el archivo de entorno del backend.

   ```dotenv
   HOSPITALRIPPER_BASE=/srv/hospitalripper
   HOSPITALRIPPER_RAMA=main
   HOSPITALRIPPER_SERVICIO=hospitalripper.service
   HOSPITALRIPPER_SALUD=http://127.0.0.1:3000/api/health
   ```

   Autorizar exclusivamente el reinicio de la unidad del backend con `sudo visudo -f /etc/sudoers.d/hospitalripper-deploy`. Sustituir la cuenta y la unidad por las reales.

   ```sudoers
   hospitalripper ALL=(root) NOPASSWD: /usr/bin/systemctl restart hospitalripper.service
   ```

4. Ejecutar una actualización supervisada. Activar el temporizador después de revisar el resultado y el destino de `current`.

   ```bash
   sudo systemctl daemon-reload
   sudo systemctl start hospitalripper-actualizar.service
   sudo journalctl -u hospitalripper-actualizar.service -n 60 --no-pager
   readlink -f /srv/hospitalripper/current
   git -C /srv/hospitalripper/current log -1 --oneline
   sudo systemctl enable --now hospitalripper-actualizar.timer
   systemctl list-timers hospitalripper-actualizar.timer
   ```

El temporizador revisa a cada hora en punto. Si la VM estaba apagada cuando tocaba una revisión, `Persistent=true` permite recuperarla al volver a encenderla. Los resultados quedan en `journalctl -u hospitalripper-actualizar.service`.

### Versiones con migraciones y mantenimiento

Si el commit cambia archivos en `backend-dsw/src/migrations/` o `backend-dsw/sql/`, el script conserva la versión activa y lo registra. Publicar ese commit con el [procedimiento manual](#actualización-manual-después-de-un-push), que incluye el respaldo y la migración antes de la activación. Luego el temporizador vuelve a comparar desde ese commit. Para intervenir en los releases manualmente, detener el temporizador y comprobar que su servicio haya terminado antes de intervenir. Los releases anteriores se conservan para volver atrás. Si se necesita liberar espacio, retirar solo los worktrees antiguos que no estén activos ni se quieran conservar para recuperación.
