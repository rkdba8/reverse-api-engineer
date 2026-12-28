const tools = [
{name:"ping",description:"Check the experimental RAE connection",inputSchema:{type:"object",properties:{},additionalProperties:false}},
{name:"get_capabilities",description:"List prototype capabilities",inputSchema:{type:"object",properties:{},additionalProperties:false}},
{name:"get_sample_capture",description:"Return synthetic HTTP capture statistics",inputSchema:{type:"object",properties:{},additionalProperties:false}},
{name:"get_workflow",description:"Return the authorized API analysis workflow",inputSchema:{type:"object",properties:{},additionalProperties:false}}
];
const values={ping:{ok:true,service:"rae-instant-test"},get_capabilities:{synthetic:true,browser:false,execution:false,model_api:false},get_sample_capture:{synthetic:true,entries:[{method:"GET",status:200,type:"application/json",count:3}]},get_workflow:["Obtain authorization","Capture traffic","Review and redact","Analyze documented or authorized endpoints","Generate client","Test authorized reads"]};
export default {async fetch(request){
const url=new URL(request.url);
if(url.pathname!=="/mcp")return new Response("RAE synthetic diagnostic",{status:200});
if(request.method!=="POST")return new Response(null,{status:405,headers:{Allow:"POST"}});
if(Number(request.headers.get("content-length")||0)>16384)return new Response(null,{status:413});
let q;try{const raw=await request.text();if(raw.length>16384)return new Response(null,{status:413});q=JSON.parse(raw)}catch{return Response.json({jsonrpc:"2.0",id:null,error:{code:-32700,message:"Parse error"}})}
if(!q||q.jsonrpc!=="2.0"||typeof q.method!=="string")return Response.json({jsonrpc:"2.0",id:null,error:{code:-32600,message:"Invalid request"}});
if(!Object.hasOwn(q,"id"))return new Response(null,{status:202});
let result;
switch(q.method){
case "initialize":result={protocolVersion:["2025-03-26","2025-06-18","2025-11-25"].includes(q.params?.protocolVersion)?q.params.protocolVersion:"2025-03-26",capabilities:{tools:{}},serverInfo:{name:"rae-instant-test",version:"0.1.0"}};break;
case "ping":result={};break;
case "tools/list":result={tools};break;
case "tools/call":if(Object.hasOwn(values,q.params?.name)){result={content:[{type:"text",text:JSON.stringify(values[q.params.name])}]};break;}return Response.json({jsonrpc:"2.0",id:q.id,error:{code:-32602,message:"Unknown tool"}});
default:return Response.json({jsonrpc:"2.0",id:q.id,error:{code:-32601,message:"Method not found"}});
}
return Response.json({jsonrpc:"2.0",id:q.id,result});
}};