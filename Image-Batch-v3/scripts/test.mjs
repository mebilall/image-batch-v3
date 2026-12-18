import './assemble.mjs'
import assert from 'node:assert/strict'
import { Script, runInNewContext } from 'node:vm'
import {readFileSync} from 'node:fs'
const {default:app}=await import('../worker/index.js')
const call=(path,data,headers={})=>app.fetch(new Request('https://test.local'+path,data?{method:'POST',body:data,headers}:{}))
new Script(await (await call('/app.js')).text())
const shared=runInNewContext(readFileSync('src/shared.js','utf8')+';({parseList,options,defaults,matches})',{URL})
const list=shared.parseList('["mountain",{"query":"sky","filters":{"types":"photos","ai":"exclude"}}]')
assert.equal(list.terms[1].filters.types[0],'photo')
assert.throws(()=>shared.parseList('[oops'))
assert.throws(()=>shared.parseList('[]'))
assert.equal((await call('/api/search','{}',{Origin:'https://other.org'})).status,403)
assert.equal((await call('/api/search','{')).status,400)
assert.equal((await call('/api/image?src=https://test.org/123_F_123_1.jpg')).status,400)
assert.equal((await call('/api/restore?w=1&h=5',new Uint8Array(6))).status,400)
const w=1000,h=563,n=w*h*4,buf=new Uint8Array(n*2).fill(110)
buf[(123*w+110)*4]=180
const res=await call('/api/restore?w='+w+'&h='+h,buf)
assert.equal(res.status,200)
const restored=new Uint8Array(await res.arrayBuffer())
assert.equal(restored.length,n)
assert.equal(restored[(123*w+110)*4],110)
assert.equal(restored[100*4],110)
const item={content_id:883723,thumbnail_url:'https://t3.ftcdn.net/jpg/360_F_883723_ab.jpg',content_original_width:4000,content_original_height:3000}
globalThis.fetch=async url=>{
 const u=new URL(url)
 assert.equal(u.hostname,'stock.adobe.com')
 assert.equal(u.searchParams.get('filters[gentech]'),'exclude')
 return new Response('<script id="image-detail-json">'+JSON.stringify([item])+'</script>')
}
const data=await (await call('/api/search',JSON.stringify(list.terms[1]))).json()
assert.equal(data.items[0].id,'883723')
assert(shared.matches(data.items[0],{...shared.defaults,...list.terms[1].filters}))
assert(!shared.matches(data.items[0],{...shared.defaults,orientation:['vertical']}))
assert(!shared.matches(data.items[0],{...shared.defaults,rights:'editorial'}))
console.log('Client syntax, filters, catalog parsing, route guards and pixel tests passed.')
const saved=await (await call('/saved.json')).json()
assert(saved.length>0&&saved.every(g=>g.items.length&&g.items.every(i=>i.small&&i.id)))
globalThis.fetch=async()=>new Response('Unavailable',{status:403})
const blocked=await call('/api/search',JSON.stringify({term:'new search'}))
assert.equal(blocked.status,502)
assert((await blocked.json()).blocked)
globalThis.fetch=async(url,opts)=>{
 const u=new URL(url)
 assert.equal(u.hostname,'stock.adobe.io')
 assert.equal(u.searchParams.get('search_parameters[words]'),'custom query')
 assert.equal(u.searchParams.get('search_parameters[filters][gentech]'),'false')
 assert.equal(u.searchParams.get('search_parameters[filters][content_type:vector]'),'1')
 assert.equal(opts.headers['x-api-key'],'samplekey')
 assert(!url.includes('samplekey'))
 return Response.json({files:[{id:12345678,media_type_id:3,premium_level_id:2,thumbnail_240_url:'https://as1.ftcdn.net/jpg/240_F_12345678_abc.jpg',thumbnail_1000_url:'https://as1.ftcdn.net/jpg/1000_F_12345678_abc.jpg'}]})
}
const apiResult=await (await call('/api/search',JSON.stringify({term:'custom query',filters:{types:['vector'],ai:'exclude'}}),{'X-Stock-Client':'samplekey'})).json()
assert.equal(apiResult.items[0].type,'vector')
assert(apiResult.items[0].premium)
console.log('Saved searches, explicit denial and simulated REST integration passed.')
const visits=[]
globalThis.fetch=async url=>{
 const u=new URL(url)
 visits.push(u.hostname)
 if(u.hostname==='stock.adobe.com')return new Response('Denied',{status:403})
 assert.equal(u.hostname,'api.openverse.org')
 return Response.json({results:[{id:'becf5bc1-c35f-432a-81d8-63cf5093d356',title:u.searchParams.get('q'),thumbnail:'https://api.openverse.org/v1/images/becf5bc1-c35f-432a-81d8-63cf5093d356/thumb/',url:'https://live.staticflickr.com/111/222_abc.jpg',foreign_landing_url:'https://www.flickr.com/photos/example/',height:960,width:1440,license:'by'}]})
}
for(const term of ['yellow cars','violet tulips','red bicycle']){
 const result=await (await call('/api/search',JSON.stringify({term,backup:true}))).json()
 assert.equal(result.items[0].title,term)
 assert.equal(result.items[0].provider,'Openverse')
 assert.equal(result.alternative,true)
}
assert.equal(visits.filter(h=>h==='stock.adobe.com').length,3)
assert.equal((await call('/api/search',JSON.stringify({term:'strict',backup:false}))).status,502)
assert.equal((await call('/api/search',JSON.stringify({term:'strict',filters:{price:'premium'},backup:true}))).status,502)
assert.equal(visits.filter(h=>h==='api.openverse.org').length,3)
console.log('Independent terms, source labels, Adobe-only mode and filter isolation passed.')
// Extended tests for JSON parsing, filter URLs, ranking order, and fallback filtering.
const sharedExt=runInNewContext(readFileSync('src/shared.js','utf8')+';({parseList,options,defaults,matches,stockURL,parsePage})',{URL,URLSearchParams})
const fenced=sharedExt.parseList('```json\n{"filters":{"orientation":"landscape","sort":"popular","mp":12,"excludeAI":true,"transparent":true,},"items":[{"keyword":"Alpine Peaks","type":"vectors","limit":8,},{"title":"City Skyline","orientation":["portrait"]}],}\n```')
assert.equal(fenced.filters.orientation[0],'horizontal')
assert.equal(fenced.filters.sort,'nb_downloads')
assert.equal(fenced.filters.unit,'mp')
assert.equal(fenced.filters.mp,12)
assert.equal(fenced.filters.ai,'exclude')
assert.deepEqual([...fenced.filters.background],['transparent'])
assert.equal(fenced.terms[0].term,'Alpine Peaks')
assert.deepEqual([...fenced.terms[0].filters.types],['vector'])
assert.equal(fenced.terms[1].term,'City Skyline')
assert.deepEqual([...fenced.terms[1].filters.orientation],['vertical'])
const vecUrl=new URL(sharedExt.stockURL('cat',{...sharedExt.defaults,types:['vector'],rights:'editorial'}))
assert.equal(vecUrl.searchParams.get('filters[content_type:zip_vector]'),'1')
assert.equal(vecUrl.searchParams.get('filters[content_type:photo]'),'0')
assert.equal(vecUrl.searchParams.get('filters[content_type:illustration]'),'0')
assert.equal(vecUrl.searchParams.get('filters[illustrative]'),'only')
// DOM order ranking fallback when order_key is absent
const htmlOrdered='<div data-content-id="900001"></div><div data-content-id="100002"></div><script id="image-detail-json">'+JSON.stringify({
 '100002':{content_id:100002,title:'Older second',thumbnail_url:'https://t3.ftcdn.net/jpg/360_F_100002_a.jpg',content_original_width:2000,content_original_height:1000},
 '900001':{content_id:900001,title:'Top first',thumbnail_url:'https://t3.ftcdn.net/jpg/360_F_900001_b.jpg',content_original_width:2000,content_original_height:1000}
})+'</script>'
const ranked=sharedExt.parsePage(htmlOrdered)
assert.equal(ranked[0].id,'900001')
assert.equal(ranked[1].id,'100002')
assert(ranked[0].big.includes('1000_F_900001_b.jpg'))
// Zero-dimension vector still passes orientation filter without NaN rejection
assert(sharedExt.matches({id:'1',type:'vector',w:0,h:0,ai:false,premium:false,transparent:true,editorial:false},{...sharedExt.defaults,types:['vector'],orientation:['horizontal'],background:['transparent']}))
// Openverse vector + orientation + transparent + commercial + ai exclude fallback
globalThis.fetch=async url=>{
 const u=new URL(url)
 if(u.hostname==='stock.adobe.com')return new Response('Denied',{status:403})
 assert.equal(u.hostname,'api.openverse.org')
 assert.equal(u.searchParams.get('extension'),'svg')
 assert.equal(u.searchParams.get('aspect_ratio'),'wide')
 assert.equal(u.searchParams.get('license_type'),'commercial')
 return Response.json({page_count:1,results:[
  {id:'11111111-1111-1111-1111-111111111111',title:'Unrelated scan page 1',filetype:'svg',thumbnail:'https://api.openverse.org/v1/images/11111111-1111-1111-1111-111111111111/thumb/',url:'https://upload.wikimedia.org/wikipedia/commons/a/a1/test.png',foreign_landing_url:'https://commons.wikimedia.org/wiki/File:Test',width:1600,height:900,license:'cc0'},
  {id:'22222222-2222-2222-2222-222222222222',title:'Green supercar vector icon',filetype:'svg',thumbnail:'https://api.openverse.org/v1/images/22222222-2222-2222-2222-222222222222/thumb/',url:'https://upload.wikimedia.org/wikipedia/commons/a/a2/car.png',foreign_landing_url:'https://commons.wikimedia.org/wiki/File:Car',width:1600,height:900,license:'cc0'}
 ]})
}
const vecOpen=await (await call('/api/search',JSON.stringify({term:'green supercar',filters:{types:['vector'],orientation:['horizontal'],background:['transparent'],rights:'commercial',ai:'exclude'},backup:true}))).json()
assert.equal(vecOpen.items.length,2)
assert.equal(vecOpen.items[0].id,'ov-22222222-2222-2222-2222-222222222222')
assert.equal((await call('/api/status')).status,200)
console.log('Extended JSON, Adobe URL/ranking, vector/filter and status tests passed.')
