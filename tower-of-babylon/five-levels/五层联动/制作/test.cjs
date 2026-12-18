const {chromium}=require('playwright')
const {pathToFileURL}=require('url')
;(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROME_EXECUTABLE,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try{
 const page=await b.newPage({viewport:{width:960,height:560}})
 page.on('pageerror',e=>console.log('ERROR',e.message.slice(0,400),e.stack?.slice(0,420)))
 page.on('console',m=>{if(m.type()==="error")console.log(m.text().slice(0,230))})
 const wait=ms=>page.waitForTimeout(ms),press=k=>page.keyboard.press(k),click=id=>page.locator('#'+id).click({timeout:5000}),until=fn=>page.waitForFunction(fn,null,{timeout:105000})
 async function shot(name){await wait(480);await page.screenshot({path:'../output/playwright/'+name+'.jpg',quality:85});console.log(name,await page.evaluate(()=>[api?.ui,$('reason').textContent]))}
 const ready=async i=>page.waitForFunction(i=>!loading&&n===i,i,{timeout:32000})
 await page.goto(pathToFileURL(process.cwd()+'/../试玩/开始登塔.html').href)
 await wait(1800)
 if(process.argv[2])await eval('(async()=>{'+require('fs').readFileSync(process.argv[2],'utf8')+'})()')
 else{
 await shot('title');await ready(1);await click('start');await shot('one')
 for(let i=2;i<=5;i++){await page.evaluate(i=>travel(i),i);await ready(i);await shot('floor'+i)}
 }
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
