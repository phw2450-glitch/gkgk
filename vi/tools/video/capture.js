const { chromium } = require('playwright');
(async () => {
  const [, , total, fps, only] = process.argv;
  const b = await chromium.launch({ executablePath: '/opt/google/chrome/chrome' });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto('http://127.0.0.1:8765/short3.html', { waitUntil: 'networkidle' });
  await p.evaluate(() => window.ready);
  const fs=require('fs'); const objn=fs.existsSync('objv')?fs.readdirSync('objv').length:0; const swn=fs.existsSync('swv')?fs.readdirSync('swv').length:0; await p.evaluate(([a,b])=>{window.OBJN=a;window.SWN=b}, [objn,swn]);
  const n = Math.ceil(+total * +fps);
  const list = only ? only.split(',').map(Number) : [...Array(n).keys()];
  for (const i of list) {
    await p.evaluate(async t => { setT(t); for (const id of ['o3','o6']) { const o=document.getElementById(id); if(o && o.offsetParent!==null && !o.complete) await new Promise(r=>{o.onload=r;o.onerror=r}); } }, i / +fps);
    await p.screenshot({ path: `frames/f${String(i).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 93 });
  }
  await b.close();
})();
