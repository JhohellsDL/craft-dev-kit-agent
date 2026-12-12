import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {install,promote,uninstall,rollback,resolveSource,defaultSource} from '../cli/core.mjs';

function fixture(t){
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'craft-v2-'));
  t.after(()=>fs.rmSync(temp,{recursive:true,force:true}));
  const source=path.join(temp,'base'),project=path.join(temp,'app');
  fs.cpSync(defaultSource,source,{recursive:true});
  fs.mkdirSync(project);
  fs.writeFileSync(path.join(project,'package.json'),'{}');
  return {temp,source,project};
}
const read=(r,p)=>fs.readFileSync(path.join(r,p),'utf8');
const put=(r,p,s)=>{fs.mkdirSync(path.dirname(path.join(r,p)),{recursive:true});fs.writeFileSync(path.join(r,p),s);};

test('uninstall preview, preserve custom files/memory and restore with rollback',t=>{
  const f=fixture(t);
  install(f);
  put(f.project,'.agents/skills/other/SKILL.md','user skill');
  put(f.project,'.ai-kit/memory/progress.md','progress');
  const custom='.agents/skills/craft-write-hooks/SKILL.md';
  put(f.project,custom,'custom');
  const before=read(f.project,'.ai-kit/manifest.json');
  const preview=uninstall({...f,dryRun:true});
  assert.ok(preview.preserved.includes(custom));
  assert.equal(read(f.project,'.ai-kit/manifest.json'),before);
  const result=uninstall(f);
  assert.equal(read(f.project,custom),'custom');
  assert.equal(read(f.project,'.agents/skills/other/SKILL.md'),'user skill');
  assert.equal(read(f.project,'.ai-kit/memory/progress.md'),'progress');
  assert.ok(!fs.existsSync(path.join(f.project,'.ai-kit/manifest.json')));
  rollback({...f,id:result.history});
  assert.equal(read(f.project,'.ai-kit/manifest.json'),before);
});

test('preexisting identical content is never claimed or removed',t=>{
  const f=fixture(t);
  const rel='.agents/skills/craft-write-tests/SKILL.md';
  put(f.project,rel,read(f.source,'content/skills/craft-write-tests/SKILL.md'));
  install(f);
  assert.ok(uninstall(f).preserved.includes(rel));
  assert.ok(fs.existsSync(path.join(f.project,rel)));
});

test('v0.1 ownership unknown is preserved after migration',t=>{
  const f=fixture(t);
  install(f);
  const rel='.ai-kit/manifest.json',m=JSON.parse(read(f.project,rel));
  delete m.ownership;
  m.version='0.1.0';
  put(f.project,rel,JSON.stringify(m));
  install({...f,update:true});
  assert.ok(uninstall(f).preserved.length>0);
});

test('rollback restores update and rejects subsequent user edits',t=>{
  const f=fixture(t);
  install(f);
  const rel='.agents/rules/craft-dev-kit.md',before=read(f.project,rel);
  fs.appendFileSync(path.join(f.source,'content/rules/general.md'),'\nNew rule');
  const result=install({...f,update:true});
  const after=read(f.project,rel);
  put(f.project,rel,'custom');
  assert.throws(()=>rollback({...f,id:result.history}),/Conflicto/);
  put(f.project,rel,after);
  rollback({...f,id:result.history});
  assert.equal(read(f.project,rel),before);
});

test('promotion to reference updates both, adds link, supports reviewed replacement and source rollback',t=>{
  const f=fixture(t);
  install(f);
  const file=path.join(f.temp,'p.md');
  fs.writeFileSync(file,'Rule A');
  const args={...f,file,id:'local-components',skill:'craft-build-screens',apply:true};
  const result=promote(args);
  const rel='content/skills/craft-build-screens/references/learned-local-components.md';
  assert.equal(read(f.source,rel),'Rule A\n');
  assert.equal(read(f.project,'.agents/skills/craft-build-screens/references/learned-local-components.md'),'Rule A\n');
  assert.match(read(f.project,'.agents/skills/craft-build-screens/SKILL.md'),/learned-local-components/);
  const digest=createHash('sha256').update('Rule A\n').digest('hex');
  fs.writeFileSync(file,'Rule B');
  assert.throws(()=>promote(args),/otro contenido/);
  promote({...args,expectedHash:digest});
  assert.equal(read(f.source,rel),'Rule B\n');
  assert.throws(()=>rollback({project:f.source,id:result.sourceHistory}),/Conflicto/);
});

test('promotion project conflict restores base and does not touch project',t=>{
  const f=fixture(t);
  install(f);
  put(f.project,'.agents/rules/craft-dev-kit.md','user changes');
  const file=path.join(f.temp,'p.md');
  fs.writeFileSync(file,'New rule');
  assert.throws(()=>promote({...f,id:'test-rule',file,apply:true}),/Conflictos/);
  assert.ok(!fs.existsSync(path.join(f.source,'content/rules/learned/test-rule.md')));
  assert.equal(read(f.project,'.agents/rules/craft-dev-kit.md'),'user changes');
});

test('listing other skills and config fallback via isolated CLI environment',t=>{
  const f=fixture(t);
  put(f.project,'.github/skills/tests/SKILL.md','existing tests');
  const cli=path.join(f.source,'cli/index.mjs');
  const env={...process.env,CRAFT_AGENT_CONFIG_DIR:path.join(f.temp,'config')};
  let p=spawnSync(process.execPath,[cli,'config','--source',f.source],{env,encoding:'utf8'});
  assert.equal(p.status,0,p.stderr);
  p=spawnSync(process.execPath,[cli,'install','--project',f.project,'--dry-run'],{env,encoding:'utf8'});
  assert.equal(p.status,0,p.stderr);
  assert.ok(JSON.parse(p.stdout).existingSkills.includes('.github/skills/tests/SKILL.md'));
  assert.ok(!fs.existsSync(path.join(f.project,'.ai-kit')));
});

test('uninstall and rollback reject malicious symlink destinations',t=>{
  const f=fixture(t);
  install(f);
  fs.renameSync(path.join(f.project,'.agents'),path.join(f.temp,'saved'));
  fs.symlinkSync(path.join(f.temp,'saved'),path.join(f.project,'.agents'));
  assert.throws(()=>uninstall(f),/simbólico/);
  assert.throws(()=>rollback({...f,id:'../escape'}),/respaldo/);
});

test('ciclo install backend -> ediciones locales -> update preserva memoria, local-rules, validate.sh y skills propios',t=>{
  const f=fixture(t);
  install({...f,profile:'backend',adapter:'antigravity'});
  put(f.project,'.ai-kit/memory/progress.md','Avance backend real');
  put(f.project,'.ai-kit/memory/decisions.md','ADR-1: PostgreSQL');
  put(f.project,'.ai-kit/local-rules.md','Regla local backend');
  put(f.project,'scripts/validate.sh','#!/usr/bin/env bash\necho custom-check\n');
  put(f.project,'.agents/skills/my-api-skill/SKILL.md','local project skill');

  fs.appendFileSync(path.join(f.source,'content/profiles/backend/rules.md'),'\n- Nueva regla backend\n');
  const res=install({project:f.project,source:f.source,update:true});

  assert.equal(res.profile,'backend');
  assert.match(read(f.project,'.agents/rules/craft-dev-kit.md'),/Nueva regla backend/);
  assert.equal(read(f.project,'.ai-kit/memory/progress.md'),'Avance backend real');
  assert.equal(read(f.project,'.ai-kit/memory/decisions.md'),'ADR-1: PostgreSQL');
  assert.equal(read(f.project,'.ai-kit/local-rules.md'),'Regla local backend');
  assert.match(read(f.project,'scripts/validate.sh'),/custom-check/);
  assert.equal(read(f.project,'.agents/skills/my-api-skill/SKILL.md'),'local project skill');
  assert.ok(!fs.existsSync(path.join(f.project,'.agents/skills/craft-build-screens')));
});

test('update limpia skills gestionados retirados del perfil sin tocar skills locales ni archivos modificados',t=>{
  const f=fixture(t);
  install({...f,profile:'react-native',adapter:'antigravity'});
  put(f.project,'.agents/skills/my-local-skill/SKILL.md','local skill');
  const modifiedFile='.agents/skills/craft-build-components/SKILL.md';
  put(f.project,modifiedFile,'edición manual del usuario');

  // El perfil react-native deja de incluir craft-build-screens y craft-build-components
  const rnProfilePath=path.join(f.source,'content/profiles/react-native/profile.json');
  const rnProfile=JSON.parse(fs.readFileSync(rnProfilePath,'utf8'));
  rnProfile.skills=['craft-review-ui','craft-write-hooks'];
  fs.writeFileSync(rnProfilePath,JSON.stringify(rnProfile,null,2));

  const res=install({project:f.project,source:f.source,update:true});

  // craft-build-screens estaba intacto y gestionado -> se elimina por completo
  assert.ok(res.removed.some((p)=>p.startsWith('.agents/skills/craft-build-screens/')));
  assert.ok(!fs.existsSync(path.join(f.project,'.agents/skills/craft-build-screens')));

  // craft-build-components/SKILL.md fue modificado por el usuario -> se preserva
  assert.ok(res.preserved.includes(modifiedFile));
  assert.equal(read(f.project,modifiedFile),'edición manual del usuario');

  // Skill local del proyecto nunca se toca
  assert.equal(read(f.project,'.agents/skills/my-local-skill/SKILL.md'),'local skill');

  // Rollback restaura el skill gestionado eliminado
  rollback({project:f.project,id:res.history});
  assert.ok(fs.existsSync(path.join(f.project,'.agents/skills/craft-build-screens/SKILL.md')));
});

test('resolveSource hace fallback a defaultSource si source.local.json apunta a ruta inexistente',t=>{
  const f=fixture(t);
  const prevCfg=process.env.CRAFT_AGENT_CONFIG_DIR;
  process.env.CRAFT_AGENT_CONFIG_DIR=path.join(f.temp,'no-config');
  t.after(()=>{
    if(prevCfg===undefined) delete process.env.CRAFT_AGENT_CONFIG_DIR;
    else process.env.CRAFT_AGENT_CONFIG_DIR=prevCfg;
  });
  put(f.project,'.ai-kit/source.local.json',JSON.stringify({source:path.join(f.temp,'deleted-npx-cache')}));
  const resolved=resolveSource(f.project);
  assert.equal(resolved,defaultSource);
});

test('local-only escribe bloque en .git/info/exclude, lo preserva en update y lo limpia en uninstall',t=>{
  const f=fixture(t);
  put(f.project,'.git/info/exclude','# Regla previa del usuario\n*.local\n');
  const res=install({...f,profile:'backend',adapter:'antigravity',localOnly:true});
  assert.equal(res.localOnly,true);
  const exc=read(f.project,'.git/info/exclude');
  assert.match(exc,/# Regla previa del usuario/);
  assert.match(exc,/\.agents\/skills\//);
  assert.match(exc,/\.agents\/agents\//);
  assert.match(exc,/\.ai-kit\//);
  assert.match(exc,/scripts\/validate\.sh/);

  // Update mantiene localOnly=true sin pasarlo de nuevo
  const upd=install({project:f.project,source:f.source,update:true});
  assert.equal(upd.localOnly,true);

  // Uninstall limpia el bloque y conserva la regla previa
  const un=uninstall({project:f.project});
  assert.equal(un.cleanedExclude,true);
  const afterUn=read(f.project,'.git/info/exclude');
  assert.match(afterUn,/# Regla previa del usuario/);
  assert.doesNotMatch(afterUn,/craft-dev-kit-agent/);

  // Rollback restaura el bloque
  rollback({project:f.project,id:un.history});
  assert.match(read(f.project,'.git/info/exclude'),/craft-dev-kit-agent/);
});

test('update limpia agentes gestionados retirados sin tocar agentes locales ni editados',t=>{
  const f=fixture(t);
  install({...f,profile:'backend',adapter:'both'});
  put(f.project,'.agents/agents/custom-local.md','mi agente local');
  const editedAgent='.agents/agents/planner.md';
  put(f.project,editedAgent,'planner personalizado');

  const coreProfilePath=path.join(f.source,'content/profiles/core/profile.json');
  const coreProfile=JSON.parse(fs.readFileSync(coreProfilePath,'utf8'));
  coreProfile.agents=['builder','reviewer'];
  fs.writeFileSync(coreProfilePath,JSON.stringify(coreProfile,null,2));

  const res=install({project:f.project,source:f.source,update:true});
  // research estaba intacto -> eliminado en ambos adaptadores
  assert.ok(!fs.existsSync(path.join(f.project,'.agents/agents/research.md')));
  assert.ok(!fs.existsSync(path.join(f.project,'.github/agents/research.agent.md')));
  // planner fue editado en Antigravity -> preservado
  assert.ok(res.preserved.includes(editedAgent));
  assert.equal(read(f.project,editedAgent),'planner personalizado');
  // agente local intacto
  assert.equal(read(f.project,'.agents/agents/custom-local.md'),'mi agente local');

  // Rollback restaura research
  rollback({project:f.project,id:res.history});
  assert.ok(fs.existsSync(path.join(f.project,'.agents/agents/research.md')));
});
