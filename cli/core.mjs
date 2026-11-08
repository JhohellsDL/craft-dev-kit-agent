import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const defaultSource = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const hash = (data) => createHash('sha256').update(data).digest('hex');
const read = (p) => fs.readFileSync(p, 'utf8');
const json = (p) => JSON.parse(read(p));

function safe(root, relative) {
  if (path.isAbsolute(relative) || relative.split(/[\\/]/).includes('..')) {
    throw Error('Ruta no permitida: ' + relative);
  }
  const dest = path.resolve(root, relative);
  let current = root;
  for (const part of path.relative(root, dest).split(path.sep).filter(Boolean)) {
    current = path.join(current, part);
    const exists = fs.existsSync(current) || (() => {
      try {
        fs.lstatSync(current);
        return true;
      } catch {
        return false;
      }
    })();
    if (exists && fs.lstatSync(current).isSymbolicLink()) {
      throw Error('Enlace simbólico no permitido: ' + relative);
    }
  }
  return dest;
}

function write(root, rel, data) {
  const p = safe(root, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, data);
}

function files(root, dir) {
  const result = [];
  const entries = fs.readdirSync(safe(root, dir), { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name));

  for (const entry of entries) {
    const rel = dir + '/' + entry.name;
    if (entry.isSymbolicLink()) {
      throw Error('Enlace en fuente: ' + rel);
    }
    if (entry.isDirectory()) {
      result.push(...files(root, rel));
    } else if (entry.isFile()) {
      result.push(rel);
    }
  }
  return result;
}

function kitRoot(p) {
  const root = fs.realpathSync(p);
  if (json(safe(root, 'package.json')).name !== 'craft-dev-kit-agent') {
    throw Error('La fuente no es Craft Dev Kit Agent');
  }
  return root;
}

function build(source, targets, profile = 'react-native') {
  const out = {};
  let body = '# Craft Dev Kit Agent\n\n';

  // Reglas generales
  for (const rel of files(source, 'content/rules').filter((p) => p.endsWith('.md'))) {
    body += read(safe(source, rel)) + '\n\n';
  }

  // Reglas del perfil técnico
  const profileRules = safe(source, `content/profiles/${profile}/rules.md`);
  if (!fs.existsSync(profileRules)) {
    throw Error(`Perfil desconocido o sin reglas: ${profile}`);
  }
  body += read(profileRules) + '\n';

  // Ensamblar para cada adaptador de asistente
  for (const target of targets) {
    const cfg = json(safe(source, `adapters/${target}/config.json`));
    out[cfg.instructions] = read(safe(source, `adapters/${target}/header.md`)) + '\n' + body;
    for (const rel of files(source, 'content/skills')) {
      out[cfg.skills + '/' + rel.slice('content/skills/'.length)] = read(safe(source, rel));
    }
  }
  return out;
}

function existingSkills(root, desired = {}) {
  const found = [];
  for (const dir of ['.agents/skills', '.github/skills', '.claude/skills']) {
    if (!fs.existsSync(safe(root, dir))) continue;
    for (const rel of files(root, dir)) {
      if (rel.endsWith('/SKILL.md') && !(rel in desired)) {
        found.push(rel);
      }
    }
  }
  return found;
}

function transaction(root, changes, kind) {
  const entries = Object.entries(changes)
    .map(([rel, after]) => {
      const p = safe(root, rel);
      return {
        rel,
        before: fs.existsSync(p) ? read(p) : null,
        after,
      };
    })
    .filter((e) => e.before !== e.after);

  if (!entries.length) return null;

  const id = Date.now() + '-' + Math.random().toString(16).slice(2);
  const journal = '.ai-kit/history/' + id + '.json';
  write(root, journal, JSON.stringify({ kind, entries }, null, 2) + '\n');

  const done = [];
  try {
    for (const e of entries) {
      done.push(e);
      if (e.after === null) {
        fs.rmSync(safe(root, e.rel), { force: true });
      } else {
        write(root, e.rel, e.after);
      }
    }
  } catch (error) {
    // Rollback automático en caso de fallo durante la escritura
    for (const e of done.reverse()) {
      if (e.before === null) {
        fs.rmSync(safe(root, e.rel), { force: true });
      } else {
        write(root, e.rel, e.before);
      }
    }
    fs.rmSync(safe(root, journal), { force: true });
    throw error;
  }
  return id;
}

export function install({
  project,
  source = defaultSource,
  target = 'both',
  profile,
  dryRun = false,
  update = false,
}) {
  const root = fs.realpathSync(project);
  const base = kitRoot(source);

  if (root === base) {
    throw Error('Instala en una aplicación separada, no en el repositorio base.');
  }
  if (!fs.existsSync(safe(root, 'package.json'))) {
    throw Error('Ejecuta en la raíz del proyecto (package.json).');
  }

  const manifestPath = safe(root, '.ai-kit/manifest.json');
  const previous = fs.existsSync(manifestPath) ? json(manifestPath) : null;

  if (previous && previous.kit !== 'craft-dev-kit-agent') {
    throw Error('Manifest ajeno al kit.');
  }
  if (update && !previous) {
    throw Error('Instala el kit antes de actualizar.');
  }

  const availableAdapters = (() => {
    try {
      return fs.readdirSync(safe(base, 'adapters'), { withFileTypes: true })
        .filter((d) => d.isDirectory() && fs.existsSync(safe(base, `adapters/${d.name}/config.json`)))
        .map((d) => d.name);
    } catch {
      return ['copilot', 'antigravity'];
    }
  })();
  const defaultBoth = availableAdapters.includes('copilot') && availableAdapters.includes('antigravity')
    ? ['copilot', 'antigravity', ...availableAdapters.filter((a) => a !== 'copilot' && a !== 'antigravity')]
    : availableAdapters;

  const targets = previous?.targets ?? (target === 'both' ? defaultBoth : [target]);
  if (!Array.isArray(targets) || !targets.length || targets.some((t) => !availableAdapters.includes(t))) {
    throw Error('Target inválido.');
  }
  if (previous && !update && target !== 'both' && !targets.includes(target)) {
    throw Error('No se cambia target en una instalación existente.');
  }

  const activeProfile = previous?.profile ?? (profile || 'react-native');
  const desired = build(base, targets, activeProfile);
  const conflicts = [];

  if (previous && Object.keys(previous.files ?? {}).some((p) => !(p in desired))) {
    throw Error('Esta versión no migra eliminaciones ni cambios de rutas. Revisar manualmente.');
  }

  for (const [rel, data] of Object.entries(desired)) {
    const p = safe(root, rel);
    if (fs.existsSync(p)) {
      const current = read(p);
      if (
        current !== data &&
        (!previous?.files?.[rel] || previous?.ownership?.[rel] === false || hash(current) !== previous.files[rel])
      ) {
        conflicts.push(rel);
      }
    }
  }

  const initial = {
    '.ai-kit/local-rules.md': '# Reglas locales\n\nSin reglas adicionales.\n',
    '.ai-kit/.gitignore': 'source.local.json\n',
  };

  for (const rel of files(base, 'templates/project-memory')) {
    initial['.ai-kit/memory/' + path.basename(rel)] = read(safe(base, rel));
  }

  for (const rel of [...Object.keys(initial), '.ai-kit/source.local.json']) {
    safe(root, rel);
  }

  if (conflicts.length) {
    throw Error(
      'Conflictos: no se escribió ningún archivo. Mueve tus ajustes a .ai-kit/local-rules.md y restaura la copia gestionada anterior antes de reintentar:\n' +
        conflicts.join('\n')
    );
  }

  const changed = Object.entries(desired)
    .filter(([rel, data]) => !fs.existsSync(safe(root, rel)) || read(safe(root, rel)) !== data)
    .map(([rel]) => rel);

  if (dryRun) {
    return {
      dryRun: true,
      changed,
      targets,
      source: base,
      existingSkills: existingSkills(root, desired),
    };
  }

  const changes = { ...desired };
  for (const [rel, data] of Object.entries(initial)) {
    if (!fs.existsSync(safe(root, rel))) changes[rel] = data;
  }

  const ignore = safe(root, '.ai-kit/.gitignore');
  const ignored = fs.existsSync(ignore) ? read(ignore) : initial['.ai-kit/.gitignore'];
  changes['.ai-kit/.gitignore'] =
    ignored +
    ['source.local.json', 'history/', 'proposals/']
      .filter((x) => !ignored.split('\n').includes(x))
      .map((x) => '\n' + x + '\n')
      .join('');

  changes['.ai-kit/source.local.json'] = JSON.stringify({ source: base }, null, 2) + '\n';

  const ownership = Object.fromEntries(
    Object.keys(desired).map((rel) => [
      rel,
      previous ? (previous.ownership?.[rel] ?? false) : !fs.existsSync(safe(root, rel)),
    ])
  );

  for (const rel of Object.keys(desired)) {
    if (previous && !(rel in previous.files)) {
      ownership[rel] = !fs.existsSync(safe(root, rel));
    }
  }

  changes['.ai-kit/manifest.json'] =
    JSON.stringify(
      {
        kit: 'craft-dev-kit-agent',
        version: json(safe(base, 'package.json')).version,
        profile: activeProfile,
        targets,
        files: Object.fromEntries(Object.entries(desired).map(([p, d]) => [p, hash(d)])),
        ownership,
      },
      null,
      2
    ) + '\n';

  const history = transaction(root, changes, update ? 'update' : 'install');
  return {
    changed,
    targets,
    version: json(safe(base, 'package.json')).version,
    history,
    existingSkills: existingSkills(root, desired),
  };
}

export function uninstall({ project, dryRun = false }) {
  const root = fs.realpathSync(project);
  const m = json(safe(root, '.ai-kit/manifest.json'));

  if (m.kit !== 'craft-dev-kit-agent') {
    throw Error('Manifest ajeno al kit.');
  }

  const changes = {};
  const preserved = [];

  for (const [rel, digest] of Object.entries(m.files)) {
    const p = safe(root, rel);
    if (!fs.existsSync(p)) continue;
    if (m.ownership?.[rel] === true && hash(read(p)) === digest) {
      changes[rel] = null;
    } else {
      preserved.push(rel);
    }
  }

  changes['.ai-kit/manifest.json'] = null;

  if (dryRun) {
    return { dryRun, removed: Object.keys(changes), preserved };
  }

  return {
    removed: Object.keys(changes),
    preserved,
    history: transaction(root, changes, 'uninstall'),
    note: 'Memoria, reglas locales y respaldos conservados. Archivos retenidos pueden seguir activos en el IDE; revisar antes de retirarlos manualmente.',
  };
}

export function rollback({ project, id, dryRun = false }) {
  if (!/^[0-9]+-[a-f0-9]+$/.test(id ?? '')) {
    throw Error('Indica --id del respaldo.');
  }

  const root = fs.realpathSync(project);
  const j = json(safe(root, '.ai-kit/history/' + id + '.json'));
  const changes = {};

  for (const e of j.entries) {
    const p = safe(root, e.rel);
    const now = fs.existsSync(p) ? read(p) : null;
    if (now !== e.after) {
      throw Error('Conflicto de rollback: ' + e.rel);
    }
    changes[e.rel] = e.before;
  }

  if (dryRun) {
    return { dryRun, changed: Object.keys(changes) };
  }

  return {
    changed: Object.keys(changes),
    history: transaction(root, changes, 'rollback'),
    note: 'Solo revierte este proyecto, no la base central.',
  };
}

const configPath = () =>
  path.join(
    process.env.CRAFT_AGENT_CONFIG_DIR ?? path.join(os.homedir(), '.config', 'craft-dev-kit-agent'),
    'config.json'
  );

export function configure({ source }) {
  const base = kitRoot(source);
  const p = configPath();
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify({ source: base }, null, 2) + '\n');
  return { source: base, config: p };
}

export function resolveSource(project, explicit) {
  if (explicit) return explicit;
  const p = safe(fs.realpathSync(project), '.ai-kit/source.local.json');
  if (fs.existsSync(p)) return json(p).source;
  if (fs.existsSync(configPath())) return json(configPath()).source;
  return defaultSource;
}

export function promote({ project, source, id, file, apply = false, skill, expectedHash }) {
  const root = fs.realpathSync(project);
  const manifest = json(safe(root, '.ai-kit/manifest.json'));

  if (manifest.kit !== 'craft-dev-kit-agent') {
    throw Error('Proyecto sin kit válido.');
  }

  const base = kitRoot(resolveSource(project, source));
  if (root === base) {
    throw Error('Base y proyecto deben ser distintos.');
  }

  const valid = (x) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(x ?? '') && x.length <= 64;
  if (!valid(id)) {
    throw Error('ID inválido');
  }

  if (skill && (!valid(skill) || !fs.existsSync(safe(base, `content/skills/${skill}/SKILL.md`)))) {
    throw Error('Skill inexistente; proponer uno nuevo requiere revisión separada.');
  }

  const raw = read(path.resolve(file));
  if (!raw.trim() || Buffer.byteLength(raw) > 32768) {
    throw Error('La propuesta debe contener entre 1 y 32768 bytes.');
  }

  const content = raw.trim() + '\n';
  const rel = skill ? `content/skills/${skill}/references/learned-${id}.md` : `content/rules/learned/${id}.md`;
  const dest = safe(base, rel);
  const before = fs.existsSync(dest) ? read(dest) : null;

  if (before !== null && before !== content && (!expectedHash || expectedHash !== hash(before))) {
    throw Error('Ya existe una regla con otro contenido. Revisar y proporcionar --expected-hash del contenido actual.');
  }

  const changes = { [rel]: content };
  if (skill) {
    const index = `content/skills/${skill}/SKILL.md`;
    const old = read(safe(base, index));
    const link = `[${id}](references/learned-${id}.md)`;
    if (!old.includes(link)) {
      changes[index] = old + `\n- Consultar ${link} cuando la tarea afecte este criterio.\n`;
    }
  }

  if (!apply) {
    return {
      applied: false,
      destination: dest,
      currentHash: before === null ? null : hash(before),
      proposal: content,
      project: root,
    };
  }

  const original = Object.fromEntries(
    Object.keys(changes).map((p) => [p, fs.existsSync(safe(base, p)) ? read(safe(base, p)) : null])
  );

  let result;
  let sourceHistory;
  try {
    sourceHistory = transaction(base, changes, 'promote');
    install({ project: root, source: base, update: true, dryRun: true });
    result = install({ project: root, source: base, update: true });
  } catch (error) {
    for (const [p, data] of Object.entries(original)) {
      if (data === null) {
        fs.rmSync(safe(base, p), { force: true });
      } else {
        write(base, p, data);
      }
    }
    if (sourceHistory) {
      fs.rmSync(safe(base, '.ai-kit/history/' + sourceHistory + '.json'), { force: true });
    }
    throw error;
  }

  return {
    applied: true,
    unchanged: before === content && result.changed.length === 0,
    destination: dest,
    project: root,
    projectHistory: result.history,
    sourceHistory,
    note: 'Guardado en base local y proyecto actual. Sin commit ni push. Otros proyectos no cambian.',
  };
}
