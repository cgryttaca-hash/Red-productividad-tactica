const {spawnSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');fs.mkdirSync(path.join(root,'tests/artifacts'),{recursive:true});
const result=spawnSync(process.execPath,['--test','--test-reporter=tap','tests/server.test.cjs'],{cwd:root,encoding:'utf8'});
fs.writeFileSync(path.join(root,'tests/artifacts/server-results.tap'),result.stdout+'\n'+result.stderr);
console.log((result.stdout.match(/^# (?:tests|pass|fail|skipped|duration_ms).*$/gm)||[]).join('\n'));
if(result.status!==0)console.log(result.stdout.slice(-6500),result.stderr);process.exitCode=result.status||0;
