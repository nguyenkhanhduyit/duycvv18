import { copyFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { resolveRedirectTarget } from './lib/redirectMatch.js';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

function localCmsRedirects(){return {name:'local-cms-redirects',apply:'serve',configureServer(server){server.middlewares.use(async(req,res,next)=>{const path=req.url||'/';if(!['GET','HEAD'].includes(req.method)||!String(req.headers.accept||'').includes('text/html')||/^\/(?:api|admin|assets|img|@vite|src|node_modules)(?:[/?]|$)/i.test(path))return next();try{const response=await fetch('http://127.0.0.1:3000/api/data',{signal:AbortSignal.timeout(1200)});if(response.ok){const json=await response.json();const base='http://'+(req.headers.host||'127.0.0.1:5173');const target=resolveRedirectTarget(new URL(path,base).href,json.data?.redirects);if(target){res.writeHead(301,{Location:target,'Cache-Control':'no-store'});res.end();return;}}}catch{/* Frontend-only development remains possible. */}next();});}};}
function seoShell() {
  let outDir;
  return { name:'seo-shell', apply:'build', configResolved(config){outDir=resolve(config.root,config.build.outDir);}, closeBundle(){const assets=resolve(outDir,'assets');mkdirSync(assets,{recursive:true});copyFileSync(resolve(outDir,'index.html'),resolve(assets,'seo-shell.html'));} };
}
export default defineConfig({
  plugins: [react(),localCmsRedirects(),seoShell()],
  publicDir: 'public',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('react-router')) return 'router';
          if (id.includes('react-dom')) return 'react-dom';
          if (id.includes('/react/')) return 'react';
          return undefined;
        },
      },
    },
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3000',
        changeOrigin: true,
      },
    },
  },
});

