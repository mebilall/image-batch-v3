const defaults={types:[],price:'all',ai:'all',orientation:[],people:'all',background:[],ethnicity:[],rights:'all',icons:[],local:false,undiscovered:false,copy:false,blur:0,vivid:0,color:'',unit:'pixels',width:0,height:0,mp:0,limit:6,sort:'relevance'};
const enums={types:['photo','illustration','vector'],price:['all','standard','premium'],ai:['all','only','exclude'],orientation:['horizontal','vertical','square','panoramic'],people:['all','include','exclude'],background:['transparent','isolated'],ethnicity:['black','east_asian','hispanic','indigenous','middle_eastern','multiracial','pacific_islander','south_asian','southeast_asian','white'],rights:['all','commercial','editorial'],icons:['sheet','single'],unit:['pixels','mp'],sort:['relevance','creation','nb_downloads']};
const keyMap={subcategory:'types',type:'types',content_type:'types',contentType:'types',category:'types',categories:'types',assetType:'types',asset_type:'types',generativeAI:'ai',generative_ai:'ai',aiGenerated:'ai',ai_generated:'ai',gentech:'ai',minWidth:'width',min_width:'width',widthMin:'width',pixels_width_min:'width',minHeight:'height',min_height:'height',heightMin:'height',pixels_height_min:'height',megapixels:'mp',minMegapixels:'mp',min_mp:'mp',mega_pixels:'mp',copySpace:'copy',copy_space:'copy',results:'limit',count:'limit',perPage:'limit',per_page:'limit',maxResults:'limit',max_results:'limit',num:'limit',order:'sort',sortBy:'sort',sort_by:'sort',usageRights:'rights',usage_rights:'rights',license:'rights',aspect:'orientation',aspectRatio:'orientation',aspect_ratio:'orientation',orientations:'orientation',backgrounds:'background',bg:'background',colour:'color',hex:'color',hexColor:'color',depthOfField:'blur',depth_of_field:'blur',dof:'blur',vividColor:'vivid',vivid_color:'vivid',vibrance:'vivid',localArtists:'local',local_artists:'local'};
const valMap={
 types:{photograph:'photo',photographs:'photo',pic:'photo',picture:'photo',pictures:'photo',graphic:'illustration',graphics:'illustration',drawing:'illustration',drawings:'illustration',artwork:'illustration',svg:'vector',eps:'vector',zip_vector:'vector',icon:'vector',icons:'vector'},
 orientation:{landscape:'horizontal',wide:'horizontal',portrait:'vertical',tall:'vertical',panorama:'panoramic',ultrawide:'panoramic'},
 sort:{popular:'nb_downloads',most_popular:'nb_downloads',downloads:'nb_downloads',top:'nb_downloads',best:'nb_downloads',newest:'creation',recent:'creation',latest:'creation',date:'creation',relevant:'relevance',default:'relevance'},
 ai:{'false':'exclude',no:'exclude',none:'exclude',no_ai:'exclude',without:'exclude',exclude_ai:'exclude',non_ai:'exclude','true':'only',yes:'only',ai_only:'only',generative:'only'},
 people:{'false':'exclude',no:'exclude',none:'exclude',without:'exclude','true':'include',yes:'include',with:'include'},
 price:{free:'standard',regular:'standard'}
};
function options(input={}){
 if(!input||typeof input!=='object'||Array.isArray(input))return {};
 const out={};
 let explicitUnit=false;
 const addBg=name=>{out.background=[...new Set([...(out.background||[]),name])]};
 for(let [k,v] of Object.entries(input)){
 if(v===undefined||v===null||v==='')continue;
 if(k==='transparent'){if([true,1,'1','true','only','yes'].includes(v))addBg('transparent');continue}
 if(k==='isolated'){if([true,1,'1','true','only','yes'].includes(v))addBg('isolated');continue}
 if(k==='excludeAI'||k==='exclude_ai'){if([true,1,'1','true'].includes(v))out.ai='exclude';continue}
 if(k==='onlyAI'||k==='ai_only'){if([true,1,'1','true'].includes(v))out.ai='only';continue}
 k=keyMap[k]||k;
  if(!Object.hasOwn(defaults,k))continue;
 if(k==='unit')explicitUnit=true;
  if(Array.isArray(defaults[k])){
  const arr=(Array.isArray(v)?v:String(v).split(',')).map(x=>{
   const s=String(x).trim().toLowerCase().replaceAll('-','_').replaceAll(' ','_').replace(/^(photo|illustration|vector)s$/,'$1');
   return valMap[k]?.[s]||s
  }).filter(x=>x&&x!=='all');
   if(arr.some(x=>!enums[k].includes(x)))throw Error('Unsupported '+k+' filter.');
  out[k]=[...new Set([...(out[k]||[]),...arr])];
  }else if(typeof defaults[k]==='number'){
   const [lo,hi]=({limit:[1,30],blur:[0,4],vivid:[-4,4],mp:[0,100]})[k]||[0,30000];
   if(!Number.isInteger(+v)||+v<lo||+v>hi)throw Error('Choose '+k+' between '+lo+' and '+hi+'.');
   out[k]=+v;
  }else if(typeof defaults[k]==='boolean')out[k]=[true,1,'1','true'].includes(v);
  else if(k==='color'){if(v&&!/^#?[0-9a-f]{6}$/i.test(v))throw Error('Use a six-digit hex color.');out[k]=v?'#'+v.replace('#',''):''}
 else{
  const raw=String(v).trim().toLowerCase().replaceAll('-','_').replaceAll(' ','_');
  v=valMap[k]?.[raw]||raw;
  if(!enums[k].includes(v))throw Error('Unsupported '+k+' filter.');
  out[k]=v
 }
 }
 if(!explicitUnit){
  if(out.mp>0&&!out.width&&!out.height)out.unit='mp';
  else if((out.width>0||out.height>0)&&!out.mp)out.unit='pixels';
 }
 return out
}
function tryParseJSON(str){
 const cleaned=String(str||'').trim().replace(/^```(?:json|jsonc)?\s*/i,'').replace(/\s*```$/,'').trim();
 if(!cleaned)return {raw:'',parsed:null,looksJSON:false};
 const looksJSON=/^[\[{]/.test(cleaned);
 try{return {raw:cleaned,parsed:JSON.parse(cleaned),looksJSON}}catch{}
 if(looksJSON){
  try{return {raw:cleaned,parsed:JSON.parse(cleaned.replace(/,\s*([}\]])/g,'$1')),looksJSON}}catch{}
 }
 return {raw:cleaned,parsed:null,looksJSON}
}
function extractTerm(x){
 if(typeof x==='string')return x;
 if(!x||typeof x!=='object')return '';
 for(const k of ['query','term','name','search result of','search','keyword','keywords','prompt','title','text','subject','label','q','topic','description']){
  if(typeof x[k]==='string'&&x[k].trim())return x[k];
  if(Array.isArray(x[k])&&x[k].every(s=>typeof s==='string'))return x[k].join(' ');
 }
 return ''
}
function parseList(str){
 const {raw,parsed,looksJSON}=tryParseJSON(str);
 let data=parsed;
 if(data===null){
  if(looksJSON)throw Error('Check the JSON quotes and commas.');
  data=raw.split('\n').map(x=>x.trim()).filter(Boolean);
 }
 let list;
 if(Array.isArray(data))list=data;
 else if(data&&typeof data==='object'){
  for(const k of ['images','queries','icons','items','terms','searches','results','prompts','keywords','list','batch','assets','data']){
   if(Array.isArray(data[k])){list=data[k];break}
  }
  if(!list&&!extractTerm(data)){
   const arrays=Object.values(data).filter(Array.isArray);
   if(arrays.length===1)list=arrays[0];
  }
  if(!list)list=[data];
 }else list=[];
 if(!Array.isArray(list)||!list.length||list.length>50)throw Error('Use 1–50 search terms.');
 return {filters:options(data?.filters||data?.globalFilters),terms:list.map(x=>{
  let term=extractTerm(x);
  if(typeof term!=='string'||!term.trim()||term.length>150)throw Error('Each search needs a name up to 150 characters.');
  return {term:term.trim(),filters:typeof x==='string'?{}:{...options(x),...options(x.filters)}}
 })};
}
function stockURL(term,f,page=1){
 const p=new URLSearchParams({k:term}),add=(k,v)=>p.set('filters['+k+']',v);
 const chosen=f.types.length?f.types:enums.types;
 for(const t of enums.types)add('content_type:'+(t==='vector'?'zip_vector':t),chosen.includes(t)?1:0);
 add('content_type:image',1);
 if(f.price==='standard')p.set('price[$]',1);if(f.price==='premium'){p.set('price[$$]',1);p.set('price[$$$]',1)}
 if(f.sort!=='relevance')p.set('order',f.sort);
 if(f.ai!=='all')add('gentech',f.ai);
 if(f.orientation.length)add('orientation',f.orientation.join(','));
 if(f.people!=='all')add('releases:is_'+f.people,1);
 if(f.ethnicity.length)add('ethnicity',f.ethnicity.join(','));
 if(f.copy)p.set('copy_space[all]',1);
 if(f.local)add('local_artists','only');
 if(f.undiscovered)add('undiscovered','only');
 for(const b of f.background)add(b,'only');
 for(const i of f.icons)add('icon_'+i,'only');
 if(f.rights!=='all'){add('illustrative',f.rights==='editorial'?'only':'exclude')}
 if(f.color)p.set('color',f.color.slice(1));
 if(f.blur)p.set('scoring[ae_depth_of_field]',f.blur);
 if(f.vivid)p.set('scoring[ae_vivid_color]',f.vivid);
 if(f.unit==='mp'&&f.mp){add('size','mega_pixels');add('mega_pixels_min',f.mp)}
 if(f.unit==='pixels'&&(f.width||f.height)){add('size','pixels');if(f.width)add('pixels_width_min',f.width);if(f.height)add('pixels_height_min',f.height)}
 if(page>1)p.set('search_page',page);
 return 'https://stock.adobe.com/search/images?'+p
}
function mediaURL(str){
 try{let u=new URL(str);if(u.protocol==='https:'&&!u.port&&!u.username&&!u.password&&/^(?:as|t)\d+\.ftcdn\.net$/.test(u.hostname)&&/\/(?:\d+)_F_\d+_[a-zA-Z0-9_-]+\.(?:jpg|jpeg|webp|png)$/i.test(u.pathname))return u.origin+u.pathname}catch{}
 return ''
}
function normalize(r){
 const id=String(r.content_id||r.id),small=mediaURL(r.thumbnail_url||r.thumbnail_500_url||r.thumbnail_url_webp||r.thumbnail_240_url);
 const derivedBig=small?mediaURL(small.replace(/^https:\/\/t\d+\.ftcdn\.net\//,'https://as2.ftcdn.net/v2/').replace(/\/(?:110|160|220|240|360|500)_F_/,'/1000_F_')):'';
 const big=mediaURL(r.content_thumb_extra_large_url||r.thumbnail_1000_url)||derivedBig;
 if(!/^\d+$/.test(id)||!small||r.is_video||r.is_audio||r.is_3D||r.is_template)return;
 const label=String(r.media_type_label||r.content_type||'');
 const typeId=Number(r.content_type_id??r.media_type_id);
 const type=r.is_vector||/vector/i.test(label)||typeId===3?'vector':r.is_illustration||/illustration/i.test(label)||typeId===2?'illustration':'photo';
 const rank=r.order_key!==undefined&&r.order_key!==null&&Number.isFinite(Number(r.order_key))?Number(r.order_key):9999;
 return {id,title:String(r.title||'Adobe Stock '+id).slice(0,220),author:String(r.author||r.creator_name||''),w:+(r.content_original_width||r.width)||0,h:+(r.content_original_height||r.height)||0,type,small,big,ai:!!(r.is_gentech||r.is_firefly_generated||r.is_generative_ai||r.gentech===true||r.gentech==='only'),premium:!!(r.is_premium||r.is_premium_asset||Number(r.premium_level_id)>1),transparent:!!(r.is_transparent||r.transparent),panorama:!!(r.is_panoramic||r.panoramic),editorial:!!(r.is_editorial||r.is_illustrative||r.editorial),rank}
}
function parsePage(html){
 const m=html.match(/<script[^>]+id=["']image-detail-json["'][^>]*>([\s\S]*?)<\/script>/i);
 if(!m){if(/browse 0 stock|no results found/i.test(html))return [];throw Error('Adobe Stock did not return a results page.')}
 const domRank=new Map();
 for(const hit of html.matchAll(/data-(?:content|asset)-id=["'](\d+)["']/gi)){
  if(!domRank.has(hit[1]))domRank.set(hit[1],domRank.size);
 }
 const raw=JSON.parse(m[1]);
 const list=Array.isArray(raw)?raw:Object.values(raw);
 return list.map((r,idx)=>{
  const item=normalize(r);
  if(!item)return null;
  if(item.rank===9999){
   item.rank=domRank.has(item.id)?domRank.get(item.id):10000+idx;
  }
  return item
 }).filter(Boolean).sort((a,b)=>a.rank-b.rank)
}
function matches(t,f){
 const hasDims=t.w>0&&t.h>0;
 const ratio=hasDims?t.w/t.h:0;
 const needsSize=f.unit==='mp'?f.mp>0:(f.width>0||f.height>0);
 const sizeOk=!needsSize||(hasDims&&(f.unit==='mp'?t.w*t.h>=f.mp*1e6:t.w>=f.width&&t.h>=f.height));
 const orientOk=!f.orientation.length||!hasDims||f.orientation.some(s=>s==='horizontal'?ratio>1.02:s==='vertical'?ratio<.98:s==='square'?Math.abs(ratio-1)<=.02:t.panorama||ratio>2.2||ratio<.455);
 return (!f.types.length||f.types.includes(t.type))&&(f.price==='all'||!!t.premium===(f.price==='premium'))&&(f.ai==='all'||!!t.ai===(f.ai==='only'))&&
 sizeOk&&(!f.background.includes('transparent')||!!t.transparent)&&
 (f.rights==='all'||!!t.editorial===(f.rights==='editorial'))&&orientOk
}
