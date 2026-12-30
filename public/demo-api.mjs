// Public local catalog simulation. No network, accounts, credentials or persistent customer records.
import {groups as initialGroups,products as initialProducts} from './catalog.mjs';
import {themeIds,heroSlides,bannerDraftPayload} from './ui-core.mjs';
const clone=x=>structuredClone(x),fail=(status=400)=>{throw Object.assign(new Error('local demo validation'),{status})};
let products=clone(initialProducts),groups=clone(initialGroups),role=null,seq=0,orders=[],reviews=[],wishlist=new Set(),cart=new Map(),orderKeys=new Set();
const themes=Object.fromEntries(themeIds.map(t=>[t,heroSlides(products,undefined,t).map(({product,image,...x})=>x)]));
const nextId=prefix=>prefix+'-demo-'+(++seq);
const publicProduct=p=>{const r=reviews.filter(x=>x.productId===p.id&&!x.hidden);return {...clone(p),rating:r.length?Math.round(r.reduce((a,x)=>a+x.rating,0)*10/r.length)/10:null,count:r.length,reviews:r.map(x=>({id:x.id,rating:x.rating,comment:x.comment}))}};
const groupRecords=()=>groups.map(g=>{const ps=products.filter(p=>p.category===g.id);return {...clone(g),totalCount:ps.length,activeCount:ps.filter(p=>!p.archived).length,archivedCount:ps.filter(p=>p.archived).length}});
const pById=id=>products.find(p=>p.id===id);
const auth=(r=null)=>{if(!role||r&&role!==r)fail(403)};
const me=()=>({wishlist:role==='customer'?[...wishlist]:[],cart:role==='customer'?[...cart.values()].map(l=>({...l,product:publicProduct(pById(l.productId))})):[],orders:role==='customer'?clone(orders):[]});
const session=()=>({mode:'demo',user:role?{id:'local-demo-role',role,name:role==='admin'?'Local Demo Admin':'Local Demo Customer'}:null,features:{engagement:false},share:{configured:false},contacts:null});
const productView=()=>products.filter(p=>!p.archived).map(publicProduct);
const admin=()=>({products:products.map(publicProduct),groups:groupRecords(),categories:groups.map(g=>g.id),orders:clone(orders),reviews:clone(reviews),outbox:[],metrics:{products:products.filter(p=>!p.archived).length,orders:orders.length,pending:orders.filter(o=>o.status==='pending').length,delivered:orders.filter(o=>o.status==='delivered').length,revenue:orders.filter(o=>o.status==='delivered').reduce((x,o)=>x+o.total,0)}});
const transitions={pending:['confirmed','cancelled'],confirmed:['shipped','delivered','cancelled'],shipped:['delivered','returned'],delivered:['returned'],cancelled:[],returned:[]};
const validName=x=>x&&['uz','ru'].every(k=>typeof x[k]==='string'&&x[k].trim()&&x[k].length<=100);
export async function demoApi(path,body){
 const route=String(path).split('?')[0],x=body??{},parts=route.split('/').map(decodeURIComponent);
 if(route==='session'&&body===undefined)return session();
 if(route==='session/demo'){if(!['customer','admin'].includes(x.role))fail();role=x.role;return session()}
 if(route==='session/logout'){role=null;return session()}
 if(route==='catalog')return {products:productView(),groups:groupRecords(),categories:groups.map(g=>g.id)};
 if(route==='banners')return {themes:clone(themes)};
 if(parts[0]==='products'&&parts.length===2){const p=pById(parts[1]);if(!p||p.archived)fail(404);return publicProduct(p)}
 if(route==='me'){auth();return me()}
 if(route==='wishlist'){auth('customer');if(!pById(x.productId))fail(404);x.enabled?wishlist.add(x.productId):wishlist.delete(x.productId);return me()}
 if(route==='cart'){auth('customer');const p=pById(x.productId),v=p?.variants.find(y=>y.color===x.color&&y.size===Number(x.size));if(!p||p.archived||!v||!Number.isSafeInteger(x.qty)||x.qty<0||x.qty>v.stock)fail(409);const k=JSON.stringify([x.productId,x.color,Number(x.size)]);if(x.qty)cart.set(k,{productId:p.id,color:x.color,size:Number(x.size),qty:x.qty});else cart.delete(k);return me()}
 if(route==='orders'){auth('customer');if(orderKeys.has(x.idempotencyKey))return clone(orders.at(-1));if(!cart.size)fail(409);const lines=[...cart.values()].map(l=>{const p=pById(l.productId),v=p?.variants.find(y=>y.color===l.color&&y.size===l.size);if(!p||p.archived||!v||v.stock<l.qty)fail(409);return {...l,id:nextId('line'),name:clone(p.name),sku:p.sku,price:p.price,reviewed:false}});
 for(const l of lines)pById(l.productId).variants.find(v=>v.color===l.color&&v.size===l.size).stock-=l.qty;
 const o={id:nextId('order'),createdAt:Date.now(),status:'pending',delivery:x.delivery==='courier'?'courier':'pickup',lines,total:lines.reduce((n,l)=>n+l.price*l.qty,0)};orders.push(o);cart.clear();orderKeys.add(x.idempotencyKey);return clone(o)}
 if(route==='reviews'){auth('customer');const o=orders.find(o=>o.id===x.orderId),l=o?.lines.find(l=>l.id===x.lineId);if(o?.status!=='delivered'||!l||l.reviewed||!Number.isInteger(x.rating)||x.rating<1||x.rating>5)fail();l.reviewed=true;reviews.push({id:nextId('review'),productId:l.productId,rating:x.rating,comment:'Local sample review',hidden:false});return {}}
 if(parts[0]==='admin'){
  auth('admin');
  if(route==='admin')return admin();
  if(route==='admin/banners'&&body===undefined)return {themes:clone(themes)};
  if(route==='admin/banners'){const t=x.theme??x.themeId,items=bannerDraftPayload(x.items??x.banners??x.slides);if(!themeIds.includes(t)||!items)fail();themes[t]=items;return {themes:clone(themes)}}
  if(route==='admin/products'){
   if(!validName(x.name)||!groups.some(g=>g.id===x.category)||!Number.isSafeInteger(x.price)||x.price<0||!Array.isArray(x.variants)||!x.variants.length||x.variants.some(v=>typeof v.color!=='string'||!Number.isInteger(v.size)||!Number.isInteger(v.stock)||v.stock<0))fail();
   let p=x.id?pById(x.id):null;if(x.id&&!p)fail(404);if(!p){p={...clone(initialProducts.find(z=>z.category===x.category)??initialProducts[0]),id:nextId('product'),rating:null,count:0,archived:false};products.push(p)}
   Object.assign(p,{slug:String(x.slug).slice(0,80),sku:String(x.sku).slice(0,80),category:x.category,name:clone(x.name),description:clone(x.description??{}),price:x.price,variants:clone(x.variants)});return publicProduct(p)}
  if(parts[1]==='products'&&parts.length===4){const p=pById(parts[2]);if(!p)fail(404);if(parts[3]==='archive'){p.archived=true;return {}}if(parts[3]==='group'){if(!groups.some(g=>g.id===x.category)||x.expectedGroup!==p.category)fail(409);p.category=x.category;return {}}}
  if(route==='admin/groups'){if(!validName(x.name))fail();groups.push({id:nextId('group'),name:clone(x.name)});return {groups:groupRecords()}}
  if(parts[1]==='groups'&&parts.length===4){const g=groups.find(z=>z.id===parts[2]);if(!g)fail(404);if(parts[3]==='rename'){if(!validName(x.name))fail();g.name=clone(x.name);return {groups:groupRecords()}}if(parts[3]==='delete'){const members=products.filter(p=>p.category===g.id);if(!x.confirm||members.length!==x.expectedCount||groups.length<=1||members.length&&(!groups.some(z=>z.id===x.moveTo)||x.moveTo===g.id))fail(409);for(const p of members)p.category=x.moveTo;groups=groups.filter(z=>z.id!==g.id);return {groups:groupRecords()}}}
  if(parts[1]==='orders'&&parts[3]==='status'){const o=orders.find(o=>o.id===parts[2]);if(!o||!transitions[o.status].includes(x.status))fail(409);if(['cancelled','returned'].includes(x.status)){for(const l of o.lines){const v=pById(l.productId)?.variants.find(v=>v.color===l.color&&v.size===l.size);if(v)v.stock+=l.qty}}o.status=x.status;return clone(o)}
  if(parts[1]==='reviews'&&parts[3]==='moderate'){const r=reviews.find(r=>r.id===parts[2]);if(!r)fail(404);r.hidden=x.hidden===true;return {}}
 }
 fail(404)
}

