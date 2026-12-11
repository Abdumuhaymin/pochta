import {build} from 'vite';
import {roles} from './roles.mjs';
for(const slug of Object.keys(roles)) await build({
  root:'web',define:{__CABINET__:JSON.stringify(slug)},
  build:{outDir:'../dist/'+slug,emptyOutDir:true}
});
