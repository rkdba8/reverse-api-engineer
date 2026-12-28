// Read-only Action Belgique MCP. No dynamic target origins or arbitrary browser code.
const ROOT="https://www.action.com";
const paths={list_promotions:"/fr-be/les-affaires-du-moment/",list_new_products:"/fr-be/nouveautes/"};
const argSchema=(properties,required=[])=>({type:"object",properties,required,additionalProperties:false});
const page={type:"integer",minimum:1,maximum:3,description:"Page number (1-3)"};
const tools=[
{name:"list_promotions",description:"List public Action Belgium weekly deals and prices.",inputSchema:argSchema({page})},
{name:"list_new_products",description:"List public Action Belgium new arrivals and prices.",inputSchema:argSchema({page})},
{name:"get_product",description:"Read a public Action Belgium product page by official URL. Prices are returned only if found.",inputSchema:argSchema({url:{type:"string",description:"https://www.action.com/fr-be/p/<id>/<slug>/"}},["url"])},
{name:"search_products",description:"Search titles and descriptions among only the current promotions and new arrivals, NOT the entire Action catalogue.",inputSchema:argSchema({query:{type:"string",minLength:2,maxLength:60},limit:{type:"integer",minimum:1,maximum:20}},["query"])}
];
const err=s=>({isError:true,content:[{type:"text",text:s}]});
const ok=x=>({content:[{type:"text",text:JSON.stringify(x)}],structuredContent:x});
const rpc=(id,result)=>Response.json({jsonrpc:"2.0",id,result},{headers:{"cache-control":"no-store"}});
const extraction=String.raw`const rows=await page.locator('[data-testid="product-card-link"]').evaluateAll(as=>as.slice(0,40).map(a=>{const t=k=>a.querySelector('[data-testid="'+k+'"]')?.textContent.trim()||null;const w=t('product-card-price-whole'),f=t('product-card-price-fractional'),href=a.getAttribute('href')||'';return {name:t('product-card-title'),description:t('product-card-description'),price_eur:w&&f&&/^\d+$/.test(w)&&/^\d{2}$/.test(f)?Number(w+'.'+f):null,url:new URL(href,'https://www.action.com').href,unit_price:t('product-card-price-description')}})).then(x=>x.filter(p=>p.name&&p.url.startsWith('https://www.action.com/fr-be/p/')));`;
function makeScript(name,a){
if(Object.prototype.hasOwnProperty.call(paths,name)){
const n=a.page??1;if(!Number.isInteger(n)||n<1||n>3)throw Error("Page must be 1-3");
const url=ROOT+paths[name]+"?page="+n;
return 'async ({page,browser})=>{try{const r=await page.goto('+JSON.stringify(url)+',{waitUntil:"domcontentloaded",timeout:12000});if(!r?.ok())return {upstream_status:r?.status()??null};'+extraction+'return {source:'+JSON.stringify(url)+',products:rows}}finally{await browser.close()}}';
}
if(name==="get_product"){
const u=a.url;if(typeof u!=="string"||!/^https:\/\/www\.action\.com\/fr-be\/p\/\d{6,9}\/[a-z0-9-]+\/$/.test(u))throw Error("Only official Action Belgium product URLs allowed");
return 'async ({page,browser})=>{try{const r=await page.goto('+JSON.stringify(u)+',{waitUntil:"domcontentloaded",timeout:12000});if(!r?.ok())return {upstream_status:r?.status()??null};return await page.evaluate(()=>{const t=s=>document.querySelector(s)?.textContent?.trim()||null;return {url:location.href,name:t("h1"),description:document.querySelector("meta[name=description]")?.content||null,image:document.querySelector("meta[property=\\"og:image\\"]")?.content||null,price_elements:[...document.querySelectorAll("[data-testid*=price]")].slice(0,16).map(x=>({testid:x.getAttribute("data-testid"),text:x.textContent.trim().slice(0,120)}))}})}finally{await browser.close()}}';
}
if(name==="search_products"){
const q=a.query,limit=a.limit??15;if(typeof q!=="string"||q.trim().length<2||q.length>60||!Number.isInteger(limit)||limit<1||limit>20)throw Error("Invalid search query/limit");
const urls=Object.values(paths).map(p=>ROOT+p);
return 'async ({page,browser})=>{try{const products=[];for(const url of '+JSON.stringify(urls)+'){const r=await page.goto(url,{waitUntil:"domcontentloaded",timeout:12000});if(!r?.ok())continue;'+extraction+'products.push(...rows)}const norm=s=>(s||"").normalize("NFD").toLowerCase();const words=norm('+JSON.stringify(q.trim())+').split(/\\s+/);const found=products.filter(p=>words.every(w=>norm(p.name+" "+(p.description||"")).includes(w)));const unique=[...new Map(found.map(p=>[p.url,p])).values()];return {scope:"promotions_and_new_arrivals_page_1_only",total_matches:unique.length,products:unique.slice(0,'+limit+')}}finally{await browser.close()}}';
}
throw Error("Unknown tool");
}
export default {async fetch(request,env){
if(new URL(request.url).pathname!=="/mcp")return new Response("Not found",{status:404});
if(!env.MCP_TOKEN||request.headers.get("authorization")!=="Bearer "+env.MCP_TOKEN)return new Response("Unauthorized",{status:401,headers:{"www-authenticate":"Bearer","cache-control":"no-store"}});
if(request.method!=="POST")return new Response(null,{status:405,headers:{Allow:"POST"}});
let q;try{const raw=await request.text();if(raw.length>16000)return new Response("Too large",{status:413});q=JSON.parse(raw)}catch{return Response.json({jsonrpc:"2.0",id:null,error:{code:-32700,message:"Parse error"}})}
if(!q||q.jsonrpc!=="2.0"||typeof q.method!=="string")return Response.json({jsonrpc:"2.0",id:q?.id??null,error:{code:-32600,message:"Invalid request"}});
if(!Object.hasOwn(q,"id"))return new Response(null,{status:202});
if(q.method==="initialize")return rpc(q.id,{protocolVersion:"2025-03-26",capabilities:{tools:{}},serverInfo:{name:"action-be",version:"0.2.0"}});
if(q.method==="ping")return rpc(q.id,{});
if(q.method==="tools/list")return rpc(q.id,{tools});
if(q.method!=="tools/call")return Response.json({jsonrpc:"2.0",id:q.id,error:{code:-32601,message:"Method not found"}});
const name=q.params?.name,args=q.params?.arguments??{};
if(!tools.some(x=>x.name===name)||!args||typeof args!=="object"||Array.isArray(args))return rpc(q.id,err("Invalid tool or arguments"));
let code;try{code=makeScript(name,args)}catch(e){return rpc(q.id,err(e.message))}
let browserResponse;try{
browserResponse=await env.BROWSER.script(code,{library:"playwright",timeout:name==="search_products"?27000:15000,keepAlive:10000});
const result=await browserResponse.json();
if(!browserResponse.ok||!result?.success||!result?.result)return rpc(q.id,err("Browser Run unavailable"));
const data=result.result;if(data.upstream_status&&data.upstream_status!==200)return rpc(q.id,err("Action HTTP "+data.upstream_status));
return rpc(q.id,ok({retrieved_at:new Date().toISOString(),...data}));
}catch{return rpc(q.id,err("Browser Run request failed"))}
finally{const session=browserResponse?.headers.get("cf-browser-session-id");if(session)try{await env.BROWSER.closeSession(session)}catch{}}
}};
