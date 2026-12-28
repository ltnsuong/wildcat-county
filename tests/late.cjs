const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage();
await p.goto('file://' + require('path').resolve(__dirname, '../dist/index.html'));await p.waitForTimeout(400);
await p.evaluate(()=>localStorage.setItem('wildcat-county/save',JSON.stringify({money:777,stars:{pump:2},runs:{},hour:9}))); // arrives late
await require('./ready.cjs')(p);await p.waitForTimeout(1500);console.log('late save:',await p.evaluate(()=>[__game.save.money,JSON.parse(localStorage.getItem('wildcat-county/save')).money].join()));await b.close()})()
