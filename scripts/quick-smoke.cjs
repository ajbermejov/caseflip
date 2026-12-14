// Local browser QA only. The site itself has no Playwright dependency.
const {chromium}=require('playwright');
const {join,resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {mkdirSync,writeFileSync}=require('node:fs');
const assert=require('node:assert/strict');

(async()=>{
  const [site,artifacts]=process.argv.slice(2);
  if(artifacts) mkdirSync(artifacts,{recursive:true});
  const browser=await chromium.launch({
    executablePath:process.env.CHROME_BIN,headless:true,chromiumSandbox:true,
    args:['--disable-background-networking','--disable-sync','--no-default-browser-check','--no-first-run']
  });
  const errors=[],timings=[];
  try {
    const p=await browser.newPage({offline:true});
    p.setDefaultTimeout(4000);
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
    const base=pathToFileURL(resolve(site,'index.html')).href;
    const screen=(width,height=950)=>p.setViewportSize({width,height});
    const shot=async(name,fullPage=true)=>{
      if(!artifacts)return;
      await p.mouse.move(0,0);
      await p.evaluate(async()=>{document.activeElement?.blur();window.scrollTo(0,0);await document.fonts.ready});
      await p.screenshot({path:join(artifacts,name+'.png'),fullPage});
    };
    const download=async(selector,name)=>{
      const [file]=await Promise.all([p.waitForEvent('download'),p.click(selector)]);
      if(artifacts) await file.saveAs(join(artifacts,name+'.zip'));
      assert.equal(await file.failure(),null);
    };
    const text=sel=>p.locator(sel).innerText();
    const click=sel=>p.click(sel);
    const visit=async(lang,suffix='')=>{
      await p.goto(base+'?lang='+lang+suffix);
      await p.evaluate(()=>document.fonts.ready);
      assert.equal(await p.getAttribute('html','lang'),lang);
    };
    for(const lang of ['es','en']){
      const es=lang==='es';
      await screen(1440);
      await visit(lang);
      assert.deepEqual(errors,[]);
      assert.match(await text('#finding'),es?/Dato correcto/:/Right value/);
      assert.equal(await p.getAttribute('#sb','class'),'failed');
      await shot('home-'+lang);
      await screen(1440,740);await shot('first-'+lang,false);
      await screen(390,844);await shot('mobile-'+lang);await shot('mobile-first-'+lang,false);
      await screen(1440);
      await download('#saveExample','code-'+lang);
      await click('#fix');
      assert.equal(await p.getAttribute('#sb','class'),'verified');
      await download('#saveExample','pass-'+lang);
      await p.fill('#vb','local');assert.equal(await p.getAttribute('#sb','class'),'failed');
      await p.fill('#vb','');assert(await p.isDisabled('#saveExample'));
      await click('#restart');
      for(const kind of ['rag','agent']){
        await click('[data-kind="'+kind+'"]');
        assert.equal(await p.getAttribute('#sb','class'),'failed');
        await download('#saveExample',kind+'-'+lang);
        await click('#fix');
        assert.equal(await p.getAttribute('#sb','class'),kind==='agent'?'unverifiable':'verified');
      }
      await download('#saveExample','unknown-'+lang);
      await visit(lang);
      const values=es?{task:'¿Cuántos días se guardan las copias?',expected:'14',source:'Los respaldos se conservan 14 días.',actual:'14'}:
        {task:'How many days do we keep backups?',expected:'14',source:'We retain backups for 14 days.',actual:'14'};
      const start=performance.now();
      await click('.intro .primary');
      await p.waitForSelector('#task:visible');
      for(const [id,value] of Object.entries(values)) await p.locator('#'+id).pressSequentially(value,{delay:90});
      await p.selectOption('#cite','source');
      await click('#custom button[type=submit]');
      await p.waitForSelector('#diagnosis h2.verified');
      const elapsedMs=Math.round(performance.now()-start);
      timings.push({lang,chars:Object.values(values).join('').length,delayMs:90,elapsedMs});
      assert.ok(elapsedMs<120000);
      await shot('case-'+lang);
      await download('#save','own-'+lang);
      await click('#include');
      assert(await p.isHidden('#deliver'));
      await p.fill('#old','7');await p.selectOption('#oldcite','missing');
      await click('#custom button[type=submit]');
      assert.match(await text('#diagnosis'),/→/);
      await shot('compare-'+lang);
      await download('#save','compare-'+lang);
      await click(es?'#en':'#es');
      assert.equal(await p.inputValue('#task'),values.task);
      assert.equal(await p.locator('#diagnosis .diff').count(),3);
      await click(es?'#es':'#en');
      await click('#deliver a');
      await p.waitForSelector('#project:visible');
      assert.equal(await p.inputValue('#choice'),'custom');
      await shot('project-'+lang);
      await download('#getKit','kit-'+lang);
      await click('nav a[href="#case"]');
      await p.selectOption('#cite','other');await p.fill('#other','Unreviewed source');
      await click('#custom button[type=submit]');await p.waitForSelector('#diagnosis h2.unverifiable');
      await download('#save','review-'+lang);
      await p.selectOption('#cite','missing');
      await click('#custom button[type=submit]');await p.waitForSelector('#diagnosis h2.failed');
      await click('#clear');
      await click('#custom button[type=submit]');assert(await text('#warning'));
      await click('#fill');await click('#custom button[type=submit]');await p.waitForSelector('#diagnosis h2.verified');
      await p.fill('#actual','<strong>raw value</strong>');
      await click('#custom button[type=submit]');assert.equal(await p.locator('#diagnosis strong').count(),0);
      for(const page of ['home','case','project']){
        await click('nav a[href="#'+page+'"]');
        await p.waitForSelector('#'+page+':visible');
        for(const w of [1440,1280,1160,1024,981,960,801,780,560,430,390,360,320]){
          await screen(w);
          const width=await p.evaluate(()=>document.documentElement.scrollWidth);
          assert(width<=w,[lang,page,w,width].join('/'));
          if (page==='home') assert(await p.locator('.intro h1').evaluate(h=>h.scrollWidth<=h.clientWidth+2),'headline '+lang+' '+w);
        }
      }
      await screen(1440);await visit(lang,'#case');
      assert(await p.isVisible('#case'));
      await click('.brand');await click('.experiment .jump');
      await p.waitForSelector('#record .a summary');
      assert.match(await text('#place'),/36/);
      for(const i of [1,2]){
        const names=await p.locator('#record summary').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('aria-label')));
        assert(names.every(Boolean));assert.notEqual(names[0],names[1]);
        await click('#lang');
      }
    }
    assert.deepEqual(errors,[]);
    const stats={timings,local:true,networkRequests:0,errors,viewports:13,languages:2};
    if(artifacts)writeFileSync(join(artifacts,'measure.json'),JSON.stringify(stats,null,2));
    console.log(JSON.stringify(stats));
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
