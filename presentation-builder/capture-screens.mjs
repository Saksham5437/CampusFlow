import fs from 'node:fs/promises';
import { spawn } from 'node:child_process';

const outDir = 'D:/CampusFlow/presentation-assets';
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const profile = 'D:/CampusFlow/.presentation-chrome-profile';
const port = 9237;
const base = 'http://127.0.0.1:5174';

await fs.mkdir(outDir, { recursive: true });
const login = await fetch('http://127.0.0.1:8001/api/auth/login', {
  method: 'POST', headers: {'content-type':'application/json'},
  body: JSON.stringify({email:'admin@campusflow.local', password:'CampusFlow123!'})
});
const auth = await login.json();

const proc = spawn(chrome, [
  `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, '--headless=new',
  '--disable-gpu', '--hide-scrollbars', '--window-size=1440,900', 'about:blank'
], { detached: true, stdio: 'ignore' });
proc.unref();

async function waitForJson(url, ms=15000) {
  const started = Date.now();
  while (Date.now()-started < ms) {
    try { const r = await fetch(url); if (r.ok) return r.json(); } catch {}
    await new Promise(r=>setTimeout(r,200));
  }
  throw new Error(`Timed out waiting for ${url}`);
}
const targets = await waitForJson(`http://127.0.0.1:${port}/json/list`);
const target = targets.find(t => t.type === 'page');
const ws = new WebSocket(target.webSocketDebuggerUrl);
let seq = 0; const pending = new Map();
ws.onmessage = ev => { const msg=JSON.parse(ev.data); const p=pending.get(msg.id); if(p){pending.delete(msg.id); p(msg);}};
await new Promise((resolve,reject)=>{ws.onopen=resolve; ws.onerror=reject;});
function cdp(method, params={}) { return new Promise((resolve,reject)=>{ const id=++seq; pending.set(id,msg=>msg.error?reject(new Error(msg.error.message)):resolve(msg.result)); ws.send(JSON.stringify({id,method,params})); }); }
async function shot(name, path) {
  await cdp('Page.navigate',{url:`${base}${path}`});
  await new Promise(r=>setTimeout(r,1800));
  const data = await cdp('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});
  await fs.writeFile(`${outDir}/${name}.png`, Buffer.from(data.data,'base64'));
}
await cdp('Page.enable');
await cdp('Page.navigate',{url:base});
await new Promise(r=>setTimeout(r,900));
await cdp('Runtime.evaluate',{expression:`localStorage.setItem('campusflow_token',${JSON.stringify(auth.access_token)});localStorage.setItem('campusflow_role','admin');localStorage.setItem('campusflow_intro_seen','true');location.reload();`,returnByValue:true});
await new Promise(r=>setTimeout(r,1600));
await shot('dashboard-live','/');
await cdp('Runtime.evaluate',{expression:`document.querySelectorAll('button').forEach(b=>{if(b.innerText.trim()==='Project plan')b.click()})`,returnByValue:true});
await new Promise(r=>setTimeout(r,500));
const s2 = await cdp('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});
await fs.writeFile(`${outDir}/project-plan-live.png`,Buffer.from(s2.data,'base64'));
await cdp('Runtime.evaluate',{expression:`document.querySelectorAll('button').forEach(b=>{if(b.innerText.trim()==='Collaboration')b.click()})`,returnByValue:true});
await new Promise(r=>setTimeout(r,500));
const s3 = await cdp('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});
await fs.writeFile(`${outDir}/collaboration-live.png`,Buffer.from(s3.data,'base64'));
await cdp('Runtime.evaluate',{expression:`document.querySelectorAll('button').forEach(b=>{if(b.innerText.trim()==='Security & admin')b.click()})`,returnByValue:true});
await new Promise(r=>setTimeout(r,500));
const s4 = await cdp('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});
await fs.writeFile(`${outDir}/admin-live.png`,Buffer.from(s4.data,'base64'));
await cdp('Browser.close');
console.log((await fs.readdir(outDir)).join('\n'));
