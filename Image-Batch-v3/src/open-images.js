// This provider is separate from the Adobe catalog. Do not send API keys,
// original files, identifiers or the rest of a user's batch with the query.
const imageAgent='ImageBatch/3.0 (https://image-batch-studio-mb.bilal-0631.chatgpt.site)';
function openMedia(s){
 try{
  const u=new URL(s);
  if(u.protocol!=='https:'||u.port||u.username||u.password)return '';
  if(u.hostname==='api.openverse.org'&&/^\/v1\/images\/[0-9a-f-]+\/thumb\/?$/.test(u.pathname))return u.href;
  if(/^(?:live|farm\d+)\.staticflickr\.com$/.test(u.hostname)&&/^\/\d+\/[\w-]+\.(jpg|png|jpeg)$/i.test(u.pathname))return u.href;
  if(['upload.wikimedia.org','thumb.wikimedia.org'].includes(u.hostname)&&u.pathname.startsWith('/wikipedia/')&&/\.(jpe?g|webp|png)$/i.test(u.pathname))return u.href;
  if(['images.rawpixel.com','pd.w.org','i0.wp.com','i1.wp.com','i2.wp.com','cdn.stocksnap.io'].includes(u.hostname)&&/\.(jpe?g|webp|png)$/i.test(u.pathname))return u.href
 }catch{}
 return ''
}
function webAddress(s){
 try{const u=new URL(s);if(u.protocol==='https:'&&!u.username&&!u.password)return u.href}catch{}
 return ''
}
function openFilters(f){
 return (f.price==='all'||f.price==='standard')&&(f.ai==='all'||f.ai==='exclude')&&!f.icons.length&&!f.ethnicity.length&&!f.background.includes('isolated')&&f.people==='all'&&(f.rights==='all'||f.rights==='commercial')&&!f.local&&!f.undiscovered&&!f.copy&&!f.blur&&!f.vivid&&!f.color
}
function openItem(r){
 const id=String(r.id),small=openMedia(r.thumbnail),big=openMedia(r.url),source=webAddress(r.foreign_landing_url);
 if(!/^[a-f0-9-]{36}$/.test(id)||!small||r.mature||!source)return;
 const ft=String(r.filetype||'').toLowerCase(),title=String(r.title||'Image').slice(0,220);
 const type=ft==='svg'?'vector':r.category==='illustration'||r.category==='digitized_artwork'?'illustration':'photo';
 const transparent=ft==='png'||ft==='svg'||/\b(transparent|png|cutout|isolated)\b/i.test(title);
 const ai=/\b(midjourney|stable diffusion|dall-?e|ai[- ]generated|firefly)\b/i.test(title);
 return {id:'ov-'+id,provider:'Openverse',title,author:String(r.creator||''),source,license:[r.license,r.license_version].filter(Boolean).join(' ').toUpperCase(),licenseURL:webAddress(r.license_url),attribution:r.attribution||'',w:+r.width||0,h:+r.height||0,type,small,big,transparent,ai,premium:false,editorial:false}
}
function commonsItem(r){
 const i=r.imageinfo?.[0],m=i?.extmetadata||{};
 if(!i||!Number.isSafeInteger(r.pageid))return;
 const isSvg=i.mime==='image/svg+xml';
 if(!isSvg&&(!/^image\/(jpeg|png|webp)$/.test(i.mime)||!openMedia(i.url)))return;
 const thumb=openMedia(i.thumburl);
 if(isSvg&&!thumb)return;
 const title=r.title.replace(/^File:/,'').replace(/\.[a-z]+$/i,'');
 const type=isSvg?'vector':/illustration|drawing|painting|diagram|sketch|cartoon|artwork|poster|clipart|engraving|watercolor/i.test(title)?'illustration':'photo';
 const big=isSvg?(openMedia(thumb.replace(/\/\d+px-/,'/1000px-'))||thumb):i.url;
 const transparent=isSvg||i.mime==='image/png';
 const ai=/\b(midjourney|stable diffusion|dall-?e|ai[- ]generated)\b/i.test(title);
 return {id:'wm-'+r.pageid,provider:'Wikimedia Commons',title,author:String(m.Artist?.value||'').replace(/<[^>]*>/g,'').slice(0,250),source:'https://commons.wikimedia.org/?curid='+r.pageid,license:m.LicenseShortName?.value||'Check source',licenseURL:webAddress(m.LicenseUrl?.value),w:+i.width||0,h:+i.height||0,type,small:thumb||i.url,big,transparent,ai,premium:false,editorial:false}
}
function rankOpenItems(items,term,f){
 const phrase=term.toLowerCase().trim().replace(/\s+/g,' ');
 const words=[...new Set(phrase.split(/[^a-z0-9]+/i).filter(w=>w.length>=2))];
 const junk=/\b(scan|djvu|pdf|grave|tombstone|plaque|signature|coat of arms|locator map)\b/i;
 const allowJunk=junk.test(phrase);
 return items.map((item,idx)=>{
  const title=item.title.toLowerCase();
  let score=-idx*0.6;
  if(phrase&&title.includes(phrase))score+=40;
  if(words.length){
   const hits=words.filter(w=>title.includes(w)).length;
   score+=(hits/words.length)*32;
  }
  if(item.w>=1000&&item.h>=600)score+=10;
  else if(item.w>0&&item.h>0&&Math.max(item.w,item.h)<400)score-=15;
  if(!allowJunk&&junk.test(title))score-=22;
  if(f.sort==='nb_downloads'&&item.w*item.h>=2e6)score+=6;
  return {item,score}
 }).sort((a,b)=>b.score-a.score).map(x=>x.item)
}
function buildOpenverseURL(term,f,page){
 const q=f.background.includes('transparent')&&!/transparent/i.test(term)?term+' transparent':term;
 const o=new URLSearchParams({q,page_size:'20',page:String(page),mature:'false'});
 if(f.types.length===1){
  if(f.types[0]==='photo')o.set('category','photograph');
  else if(f.types[0]==='illustration')o.set('category','illustration');
  else if(f.types[0]==='vector')o.set('extension','svg');
 }else if(f.types.length===2&&!f.types.includes('vector')){
  o.set('category','photograph,illustration');
 }
 if(f.orientation.length){
  const ar=[...new Set(f.orientation.map(s=>s==='horizontal'||s==='panoramic'?'wide':s==='vertical'?'tall':'square'))];
  o.set('aspect_ratio',ar.join(','));
 }
 if((f.unit==='pixels'&&(f.width>=1000||f.height>=1000))||(f.unit==='mp'&&f.mp>=2))o.set('size','large');
 if(f.rights==='commercial')o.set('license_type','commercial');
 if(f.background.includes('transparent')&&!o.has('extension'))o.set('extension','png');
 return 'https://api.openverse.org/v1/images/?'+o
}
function buildWikimediaURL(term,f,page){
 const hints=[term];
 if(f.types.length===1){
  if(f.types[0]==='vector'&&!/\b(vector|svg)\b/i.test(term))hints.push('svg');
  if(f.types[0]==='illustration'&&!/\b(illustration|drawing|painting|artwork)\b/i.test(term))hints.push('illustration');
 }
 if(f.background.includes('transparent')&&!/\b(png|transparent)\b/i.test(term))hints.push('png');
 const count=40;
 const w=new URLSearchParams({action:'query',format:'json',origin:'*',generator:'search',gsrnamespace:'6',gsrlimit:String(count),gsroffset:String(count*(page-1)),gsrsearch:hints.join(' '),prop:'imageinfo',iiprop:'url|size|mime|extmetadata',iiextmetadatafilter:'Artist|LicenseShortName|LicenseUrl',iiurlwidth:'400'});
 return 'https://commons.wikimedia.org/w/api.php?'+w
}
async function openImages(term,f,page,browser=false){
 if(!openFilters(f))throw Error('These filters require the Adobe catalog.');
 const headers=browser?{}:{'User-Agent':imageAgent,Accept:'application/json'};
 const providers=[['Openverse',p=>buildOpenverseURL(term,f,p)],['Wikimedia Commons',p=>buildWikimediaURL(term,f,p)]];
 let empty=false;
 for(const [source,makeURL] of providers){
  const ov=source==='Openverse';
  for(const p of [page,page+1]){
   try{
    const res=await fetch(makeURL(p),{headers,signal:AbortSignal.timeout(browser?11500:6500),credentials:'omit',referrerPolicy:'no-referrer'});
    if(!res.ok)break;
    const d=await res.json();
    if(d.error||d.detail)break;
    const raw=ov?(d.results||[]).map(openItem):Object.values(d.query?.pages||{}).sort((a,b)=>a.index-b.index).map(commonsItem);
    const items=rankOpenItems(raw.filter(x=>x&&matches(x,f)),term,f);
    const more=ov?(d.page_count||0)>p:!!d.continue;
    if(items.length)return {source,items,more,alternative:true};
    empty=true;
    if(!more)break;
   }catch{break}
  }
 }
 if(empty)return {source:'Open images',items:[],more:false,alternative:true};
 throw Error('Open image sources are temporarily unavailable.')
}
