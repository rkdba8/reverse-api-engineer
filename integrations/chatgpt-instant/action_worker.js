const routes={list_promotions:"les-affaires-du-moment",list_new_products:"nouveautes"};
const tools=Object.keys(routes).map(name=>({name,description:"Read public Action Belgium catalog page",inputSchema:{type:"object",properties:{page:{type:"integer",minimum:1,maximum:10}},additionalProperties:false}}));
export default {async fetch(req,env){
if(new URL(req.url).pathname!=="/mcp")return new Response("Not found",{status:404});
if(!env.MCP_TOKEN||req.headers.get("Authorization")!=="Bearer "+env.MCP_TOKEN)return new Response("Unauthorized",{status:401,headers:{"WWW-Authenticate":"Bearer"}});
if(req.method!=="POST")return new Response(null,{status:405});
let q;try{const raw=await req.text();if(raw.length>8192)return new Response(null,{status:413});q=JSON.parse(raw)}catch{return new Response("Bad JSON",{status:400})}
if(!q||q.jsonrpc!=="2.0")return new Response("Bad request",{status:400});
if(!Object.hasOwn(q,"id"))return new Response(null,{status:202});
const reply=result=>Response.json({jsonrpc:"2.0",id:q.id,result});
const err=message=>reply({isError:true,content:[{type:"text",text:message}]});
if(q.method==="initialize")return reply({protocolVersion:"2025-03-26",capabilities:{tools:{}},serverInfo:{name:"action-be",version:"0.1.0"}});
if(q.method==="ping")return reply({});
if(q.method==="tools/list")return reply({tools});
if(q.method!=="tools/call")return Response.json({jsonrpc:"2.0",id:q.id,error:{code:-32601,message:"Method not found"}});
const name=q.params?.name,page=q.params?.arguments?.page??1;
if(!Object.hasOwn(routes,name)||!Number.isInteger(page)||page<1||page>10)return err("Invalid tool or page");
const url="https://www.action.com/fr-be/"+routes[name]+"/?page="+page;
const script=`async ({page})=>{const r=await page.goto(${JSON.stringify(url)},{waitUntil:"domcontentloaded",timeout:12000});if(!r.ok())throw Error("Upstream HTTP "+r.status());return await page.locator('[data-testid=product-card-link]').evaluateAll(as=>as.slice(0,40).map(a=>{const t=k=>a.querySelector('[data-testid="'+k+'"]')?.textContent.trim();const w=t("product-card-price-whole"),f=t("product-card-price-fractional");return {name:t("product-card-title"),description:t("product-card-description"),price_eur:w&&f?Number(w+"."+f):null,url:a.href}}))}`;
let response;try{response=await env.BROWSER.script(script,{library:"playwright",timeout:15000,keepAlive:10000});const data=await response.json();if(!response.ok||!data.success||!Array.isArray(data.result)||!data.result.length)return err("Catalog unavailable");return reply({content:[{type:"text",text:JSON.stringify({source:url,retrieved_at:new Date().toISOString(),products:data.result})}]})}catch{return err("Browser unavailable")}finally{const id=response?.headers.get("cf-browser-session-id");if(id)try{await env.BROWSER.closeSession(id)}catch{}}
}};
