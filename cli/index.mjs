#!/usr/bin/env node
import { parseArgs } from 'node:util';
import path from 'node:path';
import {
  install,
  promote,
  uninstall,
  rollback,
  configure,
  resolveSource,
} from './core.mjs';

const help = `Craft Dev Kit Agent 0.2.0 (Node >=22)
craft-agent config --source /ruta/base
craft-agent install --project . --target both [--source /ruta/base] [--profile react-native] [--dry-run]
craft-agent update --project . [--source /ruta/base] [--profile react-native] [--dry-run]
craft-agent promote --project . --id regla --file propuesta.md [--skill craft-build-screens] [--expected-hash SHA256] [--source /ruta/base] [--apply]
craft-agent uninstall --project . [--dry-run]
craft-agent rollback --project . --id ID_RESPALDO [--dry-run]
Promote previsualiza por defecto; --apply guarda en base y proyecto actual.
No ejecuta Git ni llamadas de red. Perfil: react-native. Targets: copilot | antigravity | both.`;

try {
  const args = process.argv.slice(2);
  const command = args[0];

  if (!command || command === 'help' || command === '--help' || command === '-h') {
    console.log(help);
    process.exit(0);
  }

  const allowed = {
    config: ['source'],
    install: ['project', 'target', 'source', 'profile', 'dry-run'],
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
    result = install({
      project,
      source: resolveSource(project, values.source),
      target: values.target ?? 'both',
      profile: values.profile,
      dryRun: values['dry-run'],
      update: command === 'update',
    });
  }

  console.log(JSON.stringify(result, null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
