import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
import {install,promote,defaultSource} from '../cli/core.mjs';

function fixture(t){
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'craft-test-'));
  t.after(()=>fs.rmSync(temp,{recursive:true,force:true}));
  const source=path.join(temp,'kit'),project=path.join(temp,'app');
  fs.cpSync(defaultSource,source,{recursive:true});
  fs.mkdirSync(project);
  fs.writeFileSync(path.join(project,'package.json'),'{}');
  return {temp,source,project};
}
const read=(root,p)=>fs.readFileSync(path.join(root,p),'utf8');
const write=(root,p,v)=>fs.writeFileSync(path.join(root,p),v);

const CORE_SKILLS=[
  'craft-architecture',
  'craft-build-data',
  'craft-implement-feature',
  'craft-review-code',
  'craft-save-learning',
  'craft-write-tests',
];
const UI_SKILLS=[
  'craft-build-components',
  'craft-build-screens',
  'craft-review-ui',
  'craft-write-hooks',
];

test('install ambos adaptadores y diez skills compartidos, reinstalación idempotente',t=>{
  const f=fixture(t);
  install(f);
  assert.match(read(f.project,'.github/instructions/craft-dev-kit.instructions.md'),/applyTo/);
  assert.match(read(f.project,'.agents/rules/craft-dev-kit.md'),/always_on/);
  assert.equal(fs.readdirSync(path.join(f.project,'.agents/skills')).length,10);
  assert.ok(fs.existsSync(path.join(f.project,'scripts/validate.sh')));
  assert.deepEqual(install(f).changed,[]);
});

test('install perfil backend copia solo core y NO copia skills de UI',t=>{
  const f=fixture(t);
  const res=install({...f,profile:'backend',adapter:'antigravity'});
  const installedSkills=fs.readdirSync(path.join(f.project,'.agents/skills')).sort();
  assert.deepEqual(installedSkills,[...CORE_SKILLS].sort());
  for(const uiSkill of UI_SKILLS){
    assert.ok(!installedSkills.includes(uiSkill),`No debería instalar ${uiSkill}`);
  }
  assert.match(read(f.project,'.agents/rules/craft-dev-kit.md'),/# Perfil Backend/);
  assert.ok(!fs.existsSync(path.join(f.project,'.github/instructions')));
  assert.ok(fs.existsSync(path.join(f.project,'scripts/validate.sh')));
  const mode=fs.statSync(path.join(f.project,'scripts/validate.sh')).mode;
  assert.ok((mode & 0o111)!==0,'validate.sh debe ser ejecutable');
  const manifest=JSON.parse(read(f.project,'.ai-kit/manifest.json'));
  assert.equal(manifest.profile,'backend');
  assert.deepEqual(manifest.targets,['antigravity']);
  assert.deepEqual(manifest.skills,CORE_SKILLS);
  assert.equal(res.profile,'backend');
});

test('install perfil react-native copia core + skills de UI',t=>{
  const f=fixture(t);
  install({...f,profile:'react-native',adapter:'copilot'});
  const installedSkills=fs.readdirSync(path.join(f.project,'.agents/skills')).sort();
  assert.deepEqual(installedSkills,[...CORE_SKILLS,...UI_SKILLS].sort());
  assert.match(read(f.project,'.github/instructions/craft-dev-kit.instructions.md'),/# Perfil React Native/);
  assert.ok(!fs.existsSync(path.join(f.project,'.agents/rules')));
});

test('install perfil frontend copia core + skills de UI y reglas web',t=>{
  const f=fixture(t);
  install({...f,profile:'frontend',adapter:'antigravity'});
  const installedSkills=fs.readdirSync(path.join(f.project,'.agents/skills')).sort();
  assert.deepEqual(installedSkills,[...CORE_SKILLS,...UI_SKILLS].sort());
  assert.match(read(f.project,'.agents/rules/craft-dev-kit.md'),/# Perfil Frontend Web/);
});

test('install perfil core copia solo skills agnósticos y validate.sh base',t=>{
  const f=fixture(t);
  install({...f,profile:'core',adapter:'antigravity'});
  const installedSkills=fs.readdirSync(path.join(f.project,'.agents/skills')).sort();
  assert.deepEqual(installedSkills,[...CORE_SKILLS].sort());
  assert.doesNotMatch(read(f.project,'.agents/rules/craft-dev-kit.md'),/# Perfil /);
  assert.ok(fs.existsSync(path.join(f.project,'scripts/validate.sh')));
});

test('override de template validate.sh por perfil reemplaza el template base de core',t=>{
  const f=fixture(t);
  fs.mkdirSync(path.join(f.source,'content/profiles/backend/templates'),{recursive:true});
  write(f.source,'content/profiles/backend/templates/validate.sh','#!/usr/bin/env bash\necho backend-custom\n');
  const profPath=path.join(f.source,'content/profiles/backend/profile.json');
  const prof=JSON.parse(fs.readFileSync(profPath,'utf8'));
  prof.templates={'scripts/validate.sh':'templates/validate.sh'};
  fs.writeFileSync(profPath,JSON.stringify(prof,null,2));
  install({...f,profile:'backend'});
  assert.match(read(f.project,'scripts/validate.sh'),/backend-custom/);
});

test('dry-run no crea memoria ni instrucciones y reporta initial, agents y localOnly',t=>{
  const f=fixture(t);
  const res=install({...f,profile:'backend',adapter:'antigravity',dryRun:true});
  assert.ok(res.changed.length);
  assert.deepEqual(res.agents,['planner','research','builder','reviewer']);
  assert.equal(res.localOnly,false);
  assert.ok(res.initial.includes('scripts/validate.sh'));
  assert.ok(res.initial.includes('.ai-kit/local-rules.md'));
  assert.ok(res.initial.includes('.ai-kit/memory/progress.md'));
  assert.deepEqual(fs.readdirSync(f.project),['package.json']);
});

test('install copia los 4 agentes en el formato de cada adaptador',t=>{
  const f=fixture(t);
  install({...f,profile:'backend',adapter:'both'});
  for(const role of ['planner','research','builder','reviewer']){
    assert.ok(fs.existsSync(path.join(f.project,`.agents/agents/${role}.md`)),`Falta agente Antigravity ${role}`);
    assert.ok(fs.existsSync(path.join(f.project,`.github/agents/${role}.agent.md`)),`Falta agente Copilot ${role}`);
  }
  const manifest=JSON.parse(read(f.project,'.ai-kit/manifest.json'));
  assert.deepEqual(manifest.agents,['planner','research','builder','reviewer']);
});

test('local-only rechaza proyectos sin repositorio Git (.git)',t=>{
  const f=fixture(t);
  assert.throws(()=>install({...f,profile:'backend',localOnly:true}),/repositorio Git/);
});

test('agentes tienen frontmatter válido con name, description y tools',()=>{
  for(const file of fs.readdirSync(path.join(defaultSource,'content/agents')).filter((f)=>f.endsWith('.md'))){
    const name=file.replace(/\.md$/,'');
    const s=read(defaultSource,`content/agents/${file}`);
    assert.ok(s.startsWith(`---\nname: ${name}\ndescription: "`));
    assert.match(s,/tools:\s*\[/);
  }
});

test('update preserva memoria y reglas locales al cambiar fuente',t=>{
  const f=fixture(t);
  install(f);
  write(f.project,'.ai-kit/memory/progress.md','Pendiente real');
  write(f.project,'.ai-kit/local-rules.md','Regla local');
  fs.appendFileSync(path.join(f.source,'content/rules/general.md'),'\nNueva regla\n');
  install({...f,update:true});
  assert.equal(read(f.project,'.ai-kit/memory/progress.md'),'Pendiente real');
  assert.equal(read(f.project,'.ai-kit/local-rules.md'),'Regla local');
  assert.match(read(f.project,'.agents/rules/craft-dev-kit.md'),/Nueva regla/);
});

test('conflicto aborta antes de modificar otros archivos',t=>{
  const f=fixture(t);
  install(f);
  const before=read(f.project,'.agents/rules/craft-dev-kit.md');
  write(f.project,'.github/instructions/craft-dev-kit.instructions.md','Edición personal');
  fs.appendFileSync(path.join(f.source,'content/rules/general.md'),'\nCambio\n');
  assert.throws(()=>install({...f,update:true}),/Conflictos/);
  assert.equal(read(f.project,'.agents/rules/craft-dev-kit.md'),before);
});

test('promote preview, apply, duplicado, conflicto y update explícito',t=>{
  const f=fixture(t);
  install(f);
  const file=path.join(f.temp,'rule.md');
  fs.writeFileSync(file,'# Preferencia\nUsar nombres claros.');
  const args={...f,id:'nombres-claros',file};
  assert.equal(promote(args).applied,false);
  assert.ok(!fs.existsSync(path.join(f.source,'content/rules/learned')));
  promote({...args,apply:true});
  assert.equal(promote({...args,apply:true}).unchanged,true);
  assert.match(read(f.project,'.agents/rules/craft-dev-kit.md'),/Usar nombres claros/);
  install({...f,update:true});
  assert.match(read(f.project,'.agents/rules/craft-dev-kit.md'),/Usar nombres claros/);
  fs.writeFileSync(file,'Otra regla');
  assert.throws(()=>promote({...args,apply:true}),/otro contenido/);
  assert.throws(()=>promote({...args,id:'../escape',apply:true}),/ID inválido/);
});

test('rechaza enlaces simbólicos en destinos',t=>{
  const f=fixture(t);
  fs.symlinkSync(f.source,path.join(f.project,'.agents'),'dir');
  assert.throws(()=>install(f),/simbólico/);
});

test('preserva instrucciones ajenas y no crea adaptador no seleccionado',t=>{
  const f=fixture(t);
  fs.mkdirSync(path.join(f.project,'.github'));
  write(f.project,'.github/copilot-instructions.md','Reglas propias');
  install({...f,target:'copilot'});
  assert.equal(read(f.project,'.github/copilot-instructions.md'),'Reglas propias');
  assert.ok(!fs.existsSync(path.join(f.project,'.agents/rules')));
});

test('CLI install y update con --profile y --adapter desde ruta fuente con espacios',t=>{
  const f=fixture(t);
  const source=path.join(f.temp,'base con espacios');
  fs.renameSync(f.source,source);
  const cli=path.join(source,'cli/index.mjs');
  const env={...process.env,CRAFT_AGENT_CONFIG_DIR:path.join(f.temp,'no-config')};
  let p=spawnSync(process.execPath,[cli,'install','--project',f.project,'--profile','backend','--adapter','antigravity'],{env,encoding:'utf8'});
  assert.equal(p.status,0,p.stderr);
  assert.equal(JSON.parse(p.stdout).profile,'backend');
  p=spawnSync(process.execPath,[cli,'update','--project',f.project],{env,encoding:'utf8'});
  assert.equal(p.status,0,p.stderr);
  assert.equal(JSON.parse(p.stdout).profile,'backend');
});

test('skills tienen nombre único y descripción',()=>{
  for(const name of fs.readdirSync(path.join(defaultSource,'content/skills'))){
    const s=read(defaultSource,`content/skills/${name}/SKILL.md`);
    assert.ok(s.startsWith(`---\nname: ${name}\ndescription: "`));
    assert.ok(s.includes('\n---\n'));
  }
});
