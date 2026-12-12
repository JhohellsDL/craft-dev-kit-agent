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

const help = `Craft Dev Kit Agent 0.3.0 (Node >=22)
Uso directo con npx:
  npx github:jhohellsdl/craft-dev-kit-agent install --profile <core|react-native|backend|frontend> --adapter <antigravity|copilot|both>
  npx github:jhohellsdl/craft-dev-kit-agent update

Comandos locales:
  craft-agent config --source /ruta/base
  craft-agent install --project . [--profile core|react-native|backend|frontend] [--adapter antigravity|copilot|both] [--source /ruta/base] [--dry-run]
  craft-agent update --project . [--source /ruta/base] [--dry-run]
  craft-agent promote --project . --id regla --file propuesta.md [--skill craft-build-screens] [--expected-hash SHA256] [--source /ruta/base] [--apply]
  craft-agent uninstall --project . [--dry-run]
  craft-agent rollback --project . --id ID_RESPALDO [--dry-run]

Notas:
- --target es alias retrocompatible de --adapter.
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

try {
  const args = process.argv.slice(2);
  const command = args[0];

  if (!command || command === 'help' || command === '--help' || command === '-h') {
    console.log(help);
    process.exit(0);
  }

  const allowed = {
    config: ['source'],
    install: ['project', 'target', 'adapter', 'source', 'profile', 'dry-run'],
    update: ['project', 'source', 'profile', 'dry-run'],
    promote: ['project', 'source', 'id', 'file', 'skill', 'expected-hash', 'apply'],
    uninstall: ['project', 'dry-run'],
    rollback: ['project', 'id', 'dry-run'],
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
      'dry-run': { type: 'boolean' },
      apply: { type: 'boolean' },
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
      dryRun: values['dry-run'],
      update: command === 'update',
    });
  }

  console.log(JSON.stringify(result, null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
