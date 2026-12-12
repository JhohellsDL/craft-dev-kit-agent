#!/usr/bin/env bash
set -euo pipefail

# Script determinista de validación local generado por craft-dev-kit-agent.
# Puedes personalizarlo libremente según los scripts reales de tu proyecto;
# craft-agent update nunca sobrescribirá este archivo.

if [ ! -f "package.json" ]; then
  echo "[validate] No se encontró package.json en la raíz del proyecto." >&2
  exit 1
fi

if [ -f "pnpm-lock.yaml" ]; then
  PM="pnpm"
elif [ -f "yarn.lock" ]; then
  PM="yarn"
elif [ -f "bun.lockb" ] || [ -f "bun.lock" ]; then
  PM="bun"
else
  PM="npm"
fi

has_script() {
  node -e "const p=require('./package.json'); process.exit(p.scripts && p.scripts[process.argv[1]] ? 0 : 1)" "$1"
}

run_script() {
  local name="$1"
  echo "[validate] Ejecutando ${PM} run ${name}..."
  if [ "$PM" = "yarn" ]; then
    yarn "$name"
  else
    "$PM" run "$name"
  fi
}

RAN=0

if has_script "lint"; then
  run_script "lint"
  RAN=1
fi

if has_script "typecheck"; then
  run_script "typecheck"
  RAN=1
elif [ -f "tsconfig.json" ]; then
  echo "[validate] Ejecutando npx tsc --noEmit..."
  npx tsc --noEmit
  RAN=1
fi

if has_script "test"; then
  run_script "test"
  RAN=1
fi

if [ "$RAN" -eq 0 ]; then
  echo "[validate] No se detectaron scripts (lint, typecheck, test) ni tsconfig.json. Personaliza scripts/validate.sh."
else
  echo "[validate] Todas las comprobaciones finalizaron correctamente."
fi
