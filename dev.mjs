import {spawn} from 'node:child_process';
import {createServer} from 'vite';
import {roles} from './roles.mjs';

const api=spawn(process.execPath,['--env-file=.env','api/server.mjs'],{stdio:'inherit'});
const servers=[];
try {
  for(const [slug,role] of Object.entries(roles)){
    const server=await createServer({root:'web',define:{__CABINET__:JSON.stringify(slug)},server:{port:role.port,strictPort:true}});
    servers.push(server);
    await server.listen();
    server.printUrls();
  }
} catch(error) {
  api.kill();
  await Promise.all(servers.map(server=>server.close()));
  throw error;
}
api.once('exit',async code=>{
  process.exitCode=code ?? 0;
  await Promise.all(servers.map(server=>server.close()));
});
for(const signal of ['SIGTERM','SIGINT']) process.once(signal,()=>api.kill());
