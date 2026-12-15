/* Client Supabase simulé, pour les tests et le mode démonstration de l'application : base persistée dans
   localStorage, temps réel simulé, fichiers en mémoire, authentification factice. Aucune donnée ne quitte le navigateur. */
(()=>{
const LS='mock_db_v1',SS='mock_session_v1';
const load=()=>{try{return JSON.parse(localStorage.getItem(LS)||'{}')}catch(e){return{}}};
let DB=load();const save=()=>{try{localStorage.setItem(LS,JSON.stringify(DB))}catch(e){}};
const listeners=[];const files={};
const user=()=>({id:'00000000-0000-4000-8000-000000000001',email:'demo@montastier.fr',user_metadata:{nom:'Camille Martin'}});
const emit=(table,eventType,row,old)=>setTimeout(()=>listeners.forEach(l=>{if(l.table===table)l.cb({eventType,new:row||{},old:old||{},table})}),25);
const delay=v=>new Promise(r=>setTimeout(()=>r(v),15+Math.random()*25));
class Query{
 constructor(t){this.t=t;this.op=null;this.f=[];this.ord=null;this.rng=null;this.cols='*';this.ret=false;this.one=0}
 select(c){if(this.op)this.ret=true;else this.op='select';this.cols=c||'*';return this}
 upsert(rows){this.op='upsert';this.rows=Array.isArray(rows)?rows:[rows];return this}
 insert(rows){return this.upsert(rows)}
 update(v){this.op='update';this.val=v;return this}
 delete(){this.op='delete';return this}
 eq(k,v){this.f.push(r=>r[k]===v);return this}
 in(k,a){const s=new Set(a);this.f.push(r=>s.has(r[k]));return this}
 order(k,o={}){this.ord=[k,o.ascending!==false];return this}
 range(a,b){this.rng=[a,b];return this}
 limit(n){this.rng=[0,n-1];return this}
 maybeSingle(){this.one=1;return this}
 single(){this.one=2;return this}
 proj(r){if(this.cols==='*')return{...r};const o={};this.cols.split(',').map(s=>s.trim()).forEach(k=>o[k]=r[k]);return o}
 exec(){const T=DB[this.t]||(DB[this.t]=[]);const now=new Date().toISOString();let out=[];
  if(this.op==='upsert'){for(const row of this.rows){const i=T.findIndex(x=>x.id===row.id);const n={...(i>=0?T[i]:{created_at:now}),...row,updated_at:now};if(i>=0)T[i]=n;else T.push(n);out.push(n);emit(this.t,i>=0?'UPDATE':'INSERT',n)}save()}
  else if(this.op==='update'){T.forEach((r,i)=>{if(this.f.every(f=>f(r))){T[i]={...r,...this.val,updated_at:now};out.push(T[i]);emit(this.t,'UPDATE',T[i])}});save()}
  else if(this.op==='delete'){const keep=[];T.forEach(r=>{if(this.f.every(f=>f(r))){out.push(r);emit(this.t,'DELETE',null,{id:r.id})}else keep.push(r)});DB[this.t]=keep;save()}
  else{out=T.filter(r=>this.f.every(f=>f(r)));if(this.ord){const [k,asc]=this.ord;out.sort((a,b)=>(a[k]>b[k]?1:a[k]<b[k]?-1:0)*(asc?1:-1))}if(this.rng)out=out.slice(this.rng[0],this.rng[1]+1)}
  if(this.op!=='select'&&!this.ret)return{data:null,error:null};
  out=out.map(r=>this.proj(r));
  if(this.one)return{data:out[0]||null,error:this.one===2&&!out[0]?{message:'no rows',code:'PGRST116'}:null};
  return{data:out,error:null};
 }
 then(res,rej){return delay().then(()=>this.exec()).then(res,rej)}
}
const bucket=b=>({
 async upload(p,blob){await delay();files[b+'/'+p]={url:URL.createObjectURL(blob),size:blob.size,t:new Date().toISOString(),type:blob.type};return{data:{path:p},error:null}},
 async createSignedUrls(ps){await delay();return{data:ps.map(p=>({path:p,signedUrl:files[b+'/'+p]?files[b+'/'+p].url:null,error:files[b+'/'+p]?null:'not found'})),error:null}},
 async createSignedUrl(p){await delay();const f=files[b+'/'+p];return f?{data:{signedUrl:f.url},error:null}:{data:null,error:{message:'Object not found'}}},
 async remove(ps){ps.forEach(p=>delete files[b+'/'+p]);return{data:ps.map(name=>({name})),error:null}},
 async list(){return{data:Object.keys(files).filter(k=>k.startsWith(b+'/')).map(k=>({name:k.slice(b.length+1),id:k,created_at:files[k].t,metadata:{size:files[k].size,mimetype:files[k].type}})).reverse(),error:null}}
});
const authL=[];
const sess=()=>{try{const s=localStorage.getItem(SS);if(s==='out')return null;return s?JSON.parse(s):{user:user(),access_token:'mock'}}catch(e){return null}};
const fire=(e,s)=>setTimeout(()=>authL.forEach(f=>f(e,s)),0);
window.supabase={createClient(){return{
 from:t=>new Query(t),
 channel(){const ch={on(_,o,cb){listeners.push({table:o.table,cb});return ch},subscribe(cb){setTimeout(()=>cb&&cb('SUBSCRIBED'),60);return ch},unsubscribe(){}};return ch},
 removeChannel(){},
 storage:{from:bucket},
 auth:{
  async getSession(){return{data:{session:sess()},error:null}},
  onAuthStateChange(f){authL.push(f);return{data:{subscription:{unsubscribe(){}}}}},
  async signInWithPassword({email,password}){await delay();if(password==='mauvais')return{data:{},error:{message:'Invalid login credentials'}};const s={user:{...user(),email},access_token:'mock'};localStorage.setItem(SS,JSON.stringify(s));fire('SIGNED_IN',s);return{data:{session:s,user:s.user},error:null}},
  async signInWithOtp(){await delay();return{data:{},error:null}},
  async signUp({email}){await delay();return{data:{user:{...user(),email},session:null},error:null}},
  async resetPasswordForEmail(){await delay();return{data:{},error:null}},
  async updateUser(){await delay();return{data:{user:user()},error:null}},
  async signOut(){localStorage.setItem(SS,'out');fire('SIGNED_OUT',null);return{error:null}}
 }}}};
})();
