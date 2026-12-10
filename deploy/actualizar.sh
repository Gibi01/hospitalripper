#!/usr/bin/env bash
set -euo pipefail

base=$(realpath -- "${HOSPITALRIPPER_BASE:-/srv/hospitalripper}")
rama=${HOSPITALRIPPER_RAMA:-main}
servicio=${HOSPITALRIPPER_SERVICIO:-hospitalripper.service}
salud=${HOSPITALRIPPER_SALUD:-http://127.0.0.1:3000/api/health}
repo="$base/repo"
releases="$base/releases"
current="$base/current"

registrar() { printf '[%s] %s\n' "$(date -Is)" "$*"; }
fallar() { registrar "$*" >&2; exit 1; }

exec 9>"$base/.actualizar.lock"
flock -n 9 || { registrar 'Ya hay una actualización en curso.'; exit 0; }

[[ -L "$current" ]] || fallar "Se esperaba un enlace en $current."
anterior=$(realpath -e -- "$current")
[[ "$anterior" == "$releases/"* ]] || fallar "current debe apuntar a un directorio de $releases."
commit_anterior=$(git -C "$anterior" rev-parse --verify HEAD)

GIT_TERMINAL_PROMPT=0 git -C "$repo" fetch origin "refs/heads/$rama"
commit=$(git -C "$repo" rev-parse --verify 'FETCH_HEAD^{commit}')
if [[ "$commit" == "$commit_anterior" ]]; then
  registrar "Sin cambios. Sigue activo $commit."
  exit 0
fi

git -C "$repo" merge-base --is-ancestor "$commit_anterior" "$commit" ||
  fallar 'El commit remoto no continúa el historial de la versión activa. Revisá la rama antes de desplegar.'

if ! git -C "$repo" diff --quiet "$commit_anterior" "$commit" -- backend-dsw/src/migrations backend-dsw/sql; then
  fallar "El commit $commit contiene cambios de migraciones. Usá el procedimiento manual con respaldo. current sigue en $commit_anterior."
fi

version=$(mktemp -d "$releases/$commit.XXXXXX")
temporal=''
conservar_version=false
limpiar() {
  if [[ -n "$temporal" ]]; then
    rm -f -- "$temporal/current"
    rmdir -- "$temporal"
  fi
  if [[ "$conservar_version" == false ]]; then
    git -C "$repo" worktree remove --force -- "$version" 2>/dev/null || rmdir -- "$version" 2>/dev/null || true
  fi
}
trap limpiar EXIT

registrar "Preparando $commit en $version."
git -C "$repo" worktree add --detach "$version" "$commit"

if ! (
  cd "$version/backend-dsw" &&
  pnpm install --frozen-lockfile --prod=false &&
  pnpm run build &&
  test -f dist/app.js
); then
  fallar "Falló la preparación del backend. current sigue en $commit_anterior."
fi

if ! (
  cd "$version/frontend-dsw" &&
  pnpm install --frozen-lockfile --prod=false &&
  VITE_API_URL=/api pnpm run build &&
  test -f dist/index.html
); then
  fallar "Falló la preparación del frontend. current sigue en $commit_anterior."
fi

chmod 755 -- "$version"
[[ -L "$current" && "$(realpath -e -- "$current")" == "$anterior" ]] ||
  fallar 'current cambió durante la compilación. Se conserva el release que está activo.'

temporal=$(mktemp -d "$base/.activar.XXXXXX")
activar() {
  ln -s -- "$1" "$temporal/current" && mv -Tf -- "$temporal/current" "$current"
}

reiniciar_y_verificar() {
  sudo -n /usr/bin/systemctl restart "$servicio" &&
  systemctl is-active --quiet "$servicio" &&
  curl -fsS --retry 8 --retry-connrefused --retry-delay 2 --max-time 5 "$salud" |
    grep -E '"status"[[:space:]]*:[[:space:]]*"ok"' >/dev/null
}

registrar "Compilaron ambos paquetes. Activando $commit."
conservar_version=true
activar "$version" || fallar 'Falló el cambio de current.'

if reiniciar_y_verificar; then
  registrar "Versión activa: $(realpath -e -- "$current")"
  exit 0
fi

registrar "Falló la comprobación de $commit. Restaurando $anterior."
activar "$anterior" || fallar "No se pudo restaurar current. Revisá $current y $servicio."
reiniciar_y_verificar || fallar "current volvió a $anterior, pero la API anterior no respondió correctamente."
conservar_version=false
fallar "Activación revertida. Sigue activo $commit_anterior."
