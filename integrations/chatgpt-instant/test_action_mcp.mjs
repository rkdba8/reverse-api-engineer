import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const code=readFileSync(new URL("./action_worker.js",import.meta.url),"utf8");
const {default:worker}=await import("data:text/javascript,"+encodeURIComponent(code));
const invoke=async (method,params={},secret="test-only")=>{const r=await worker.fetch(new Request("https://action.test/mcp",{method:"POST",headers:{"authorization":"Bearer "+secret},body:JSON.stringify({jsonrpc:"2.0",id:12,method,params})}),env);return {status:r.status,data:await r.json()}};
let scripts=[];
const env={MCP_TOKEN:"test-only",BROWSER:{async script(code,options){new Function("return ("+code+")");scripts.push({code,options});return Response.json({success:true,result:{products:[{name:"Test",price_eur:2.99}]}})},async closeSession(){}}};
assert.equal((await worker.fetch(new Request("https://action.test/mcp"),env)).status,401);
const init=await invoke("initialize");assert.equal(init.data.result.serverInfo.name,"action-be");
const list=await invoke("tools/list");assert.deepEqual(list.data.result.tools.map(x=>x.name),["list_promotions","list_new_products","get_product","search_products"]);
for(const name of ["list_promotions","list_new_products"]){const c=await invoke("tools/call",{name,arguments:{page:1}});assert.equal(c.data.result.structuredContent.products[0].price_eur,2.99)}
const invalid=await invoke("tools/call",{name:"get_product",arguments:{url:"https://evil.example/secret"}});assert.equal(invalid.data.result.isError,true);
const valid=await invoke("tools/call",{name:"get_product",arguments:{url:"https://www.action.com/fr-be/p/2532431/collants-thermiques-100-deniers/"}});assert.equal(valid.data.result.isError,undefined);
const search=await invoke("tools/call",{name:"search_products",arguments:{query:"piles",limit:5}});assert.equal(search.data.result.isError,undefined);
assert.equal(scripts.length,4);
console.log("Action BE MCP: 4 tools, auth, invalid URL rejection and browser script syntax passed");