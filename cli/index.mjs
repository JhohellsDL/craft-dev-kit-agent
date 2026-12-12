#!/usr/bin/env node
import fs from 'node:fs';
import { parseArgs } from 'node:util';
import { createInterface } from 'node:readline/promises';
import path from 'node:path';
import {
  install,
  promote,
  uninstall,
  rollback,
  configure,
  resolveSource,
  listProfiles,
} from './core.mjs';

const help = `Craft Dev Kit Agent 0.4.0 (Node >=22)
Uso directo con npx:
  npx github:jhohellsdl/craft-dev-kit-agent install --profile <core|react-native|backend|frontend> --adapter <antigravity|copilot|both> [--local-only] [--dry-run]
  npx github:jhohellsdl/craft-dev-kit-agent update [--dry-run]

Comandos locales:
  craft-agent config --source /ruta/base
  craft-agent install --project . [--profile core|react-native|backend|frontend] [--adapter antigravity|copilot|both] [--local-only] [--source /ruta/base] [--dry-run] [--json]
  craft-agent update --project . [--source /ruta/base] [--dry-run] [--json]
  craft-agent promote --project . --id regla --file propuesta.md [--skill craft-build-screens] [--expected-hash SHA256] [--source /ruta/base] [--apply] [--json]
  craft-agent uninstall --project . [--dry-run] [--json]
  craft-agent rollback --project . --id ID_RESPALDO [--dry-run] [--json]

Notas:
- --target es alias retrocompatible de --adapter.
- --local-only excluye los archivos del kit en .git/info/exclude sin tocar .gitignore.
- --json fuerza salida JSON; en terminal interactiva muestra resumen legible.
- En terminal interactiva, install sin --profile muestra selector de perfil.
- Promote previsualiza por defecto; --apply guarda en base y proyecto actual.
- No ejecuta Git ni llamadas de red.`;

async function promptProfile(source) {
  const profiles = listProfiles(source);
  console.error('Selecciona un perfil para este proyecto:');
  profiles.forEach((p, idx) => {
    console.error(`  ${idx + 1}. ${p.name} - ${p.description}`);
  });
  const rl = createInterface({ input: process.stdin, output: process.stderr });
  try {
    const answer = (await rl.question('Perfil (nombre o número, Enter para react-native): ')).trim();
    if (!answer) return 'react-native';
    const num = Number(answer);
    if (Number.isInteger(num) && num >= 1 && num <= profiles.length) {
      return profiles[num - 1].name;
    }
    return answer;
  } finally {
    rl.close();
  }
}

function formatSummary(command, r) {
  if (command === 'install' || command === 'update') {
    const mode = r.dryRun ? '[DRY-RUN] ' : '';
    const lines = [
      `${mode}Craft Dev Kit Agent — ${command} (${r.profile})`,
      `  Adaptadores : ${r.targets.join(', ')}`,
      `  Skills (${r.skills.length})  : ${r.skills.join(', ')}`,
      `  Agentes (${r.agents.length}) : ${r.agents.join(', ') || '(ninguno)'}`,
      `  Modo local  : ${r.localOnly ? 'sí (.git/info/exclude)' : 'no'}`,
      `  Gestionados : ${r.changed.length} archivo(s) ${r.dryRun ? 'por crear/actualizar' : 'actualizado(s)'}`,
    ];
    if (r.initial?.length) {
      lines.push(`  Plantillas  : ${r.initial.join(', ')}`);
    }
    if (r.removed?.length) {
      lines.push(`  Limpiados   : ${r.removed.length} archivo(s) retirados del perfil`);
    }
    if (r.preserved?.length) {
      lines.push(`  Preservados : ${r.preserved.join(', ')}`);
    }
    if (r.existingSkills?.length) {
      lines.push(`  Skills ajenos detectados: ${r.existingSkills.join(', ')}`);
    }
    if (r.dryRun) {
      lines.push('  (Sin cambios escritos. Ejecuta sin --dry-run para aplicar.)');
    } else if (r.history) {
      lines.push(`  Respaldo ID : ${r.history}`);
    }
    return lines.join('\n');
  }

  if (command === 'uninstall') {
    const mode = r.dryRun ? '[DRY-RUN] ' : '';
    const lines = [
      `${mode}Craft Dev Kit Agent — uninstall`,
      `  Eliminados  : ${r.removed.length} archivo(s)`,
      `  Preservados : ${r.preserved.length} archivo(s)`,
    ];
    if (r.cleanedExclude) {
      lines.push('  Exclude Git : bloque local-only retirado de .git/info/exclude');
    }
    if (r.history) lines.push(`  Respaldo ID : ${r.history}`);
    return lines.join('\n');
  }

  return JSON.stringify(r, null, 2);
}

try {
  const args = process.argv.slice(2);
  const command = args[0];

  if (!command || command === 'help' || command === '--help' || command === '-h') {
    console.log(help);
    process.exit(0);
  }

  const allowed = {
    config: ['source', 'json'],
    install: ['project', 'target', 'adapter', 'source', 'profile', 'local-only', 'dry-run', 'json'],
    update: ['project', 'source', 'profile', 'dry-run', 'json'],
    promote: ['project', 'source', 'id', 'file', 'skill', 'expected-hash', 'apply', 'json'],
    uninstall: ['project', 'dry-run', 'json'],
    rollback: ['project', 'id', 'dry-run', 'json'],
  }[command];

  if (!allowed) {
    throw Error('Comando desconocido.\n' + help);
  }

  const { values } = parseArgs({
    args: args.slice(1),
    options: {
      project: { type: 'string', short: 'p' },
      target: { type: 'string', short: 't' },
      adapter: { type: 'string', short: 'a' },
      source: { type: 'string', short: 's' },
      profile: { type: 'string' },
      id: { type: 'string' },
      file: { type: 'string', short: 'f' },
      skill: { type: 'string' },
      'expected-hash': { type: 'string' },
      'local-only': { type: 'boolean' },
      'dry-run': { type: 'boolean' },
      apply: { type: 'boolean' },
      json: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
    allowPositionals: false,
    strict: true,
  });

  if (values.help) {
    console.log(help);
    process.exit(0);
  }

  for (const key of Object.keys(values)) {
    if (!allowed.includes(key)) {
      throw Error(`Opción inválida o duplicada: --${key}`);
    }
  }

  const project = path.resolve(values.project ?? '.');
  let result;

  if (command === 'config') {
    if (!values.source) throw Error('config requiere --source');
    result = configure(values);
  } else if (command === 'uninstall') {
    result = uninstall({ project, dryRun: values['dry-run'] });
  } else if (command === 'rollback') {
    result = rollback({ project, id: values.id, dryRun: values['dry-run'] });
  } else if (command === 'promote') {
    if (!values.id || !values.file) throw Error('promote requiere --id y --file');
    result = promote({
      project,
      source: values.source,
      id: values.id,
      file: values.file,
      skill: values.skill,
      expectedHash: values['expected-hash'],
      apply: values.apply,
    });
  } else {
    const resolvedSource = resolveSource(project, values.source);
    let selectedProfile = values.profile;
    const hasManifest = fs.existsSync(path.join(project, '.ai-kit/manifest.json'));

    if (
      command === 'install' &&
      !selectedProfile &&
      !hasManifest &&
      process.stdin.isTTY &&
      process.stdout.isTTY
    ) {
      selectedProfile = await promptProfile(resolvedSource);
    }

    result = install({
      project,
      source: resolvedSource,
      target: values.target,
      adapter: values.adapter,
      profile: selectedProfile,
      localOnly: values['local-only'],
      dryRun: values['dry-run'],
      update: command === 'update',
    });
  }

  if (process.stdout.isTTY && !values.json) {
    console.log(formatSummary(command, result));
  } else {
    console.log(JSON.stringify(result, null, 2));
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
