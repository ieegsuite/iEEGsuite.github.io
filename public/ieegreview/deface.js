'use strict';
/* ---------- T1 defacing ----------
   niimath (WebAssembly) only registers the T1 to the MNI template. The template face mask is then applied here, on the T1's own grid (no resampling).
   Only the T1-to-template matrix is kept: it lets every contact be checked against the removed region, and it does not describe the face.
   Uses mulv, add, vs, parseNii, gunzip and prog from app.js (called after both files have loaded). */
const DEF_NEAR=5; /* mm: warn when a contact is this close to the removed region */
const defKit=(async()=>{const g=async f=>{const r=await fetch('vendor/niimath/'+f);if(!r.ok)throw Error();return r};
 const[js,wasm,tpl,msk]=await Promise.all([g('niimath.js').then(r=>r.text()),...['niimath.wasm','avg152T1.nii.gz','avg152T1mask.nii.gz'].map(f=>g(f).then(r=>r.arrayBuffer()))]);
 const un=b=>{const u=new Uint8Array(b);return u[0]==31&&u[1]==139?gunzip(u):u}; /* some servers send .gz files already unzipped */
 return{js,wasm,tpl:await un(tpl),msk:await un(msk)}})();
defKit.catch(()=>{}); /* reported when a T1 is loaded */
let defVols;const defTpl=async()=>{const K=await defKit;return defVols||(defVols={T:parseNii(K.tpl),M:parseNii(K.msk)})};
/* The worker is one blob (niimath loader + this handler), so it inherits the page's security policy and needs no request of its own. A new one per T1; it is ended afterwards */
const DEF_W=`
onmessage=async({data:d})=>{const L=[];try{const W=await WebAssembly.compile(d.wasm),m=await Module({instantiateWasm:(i,ok)=>{WebAssembly.instantiate(W,i).then(ok)},print:s=>L.push(s),printErr:s=>L.push(s)});
for(const[n,b]of d.files)m.FS_createDataFile('.',n,b,true,true);const c=m.callMain(d.args);if(c)throw Error('code '+c);postMessage({ok:m.FS_readFile(d.out)})}catch(e){postMessage({err:1})}}`;
async function defRun(files,args,out){const K=await defKit,url=URL.createObjectURL(new Blob([K.js,DEF_W],{type:'text/javascript'}));let w,t;
 try{return await new Promise((ok,no)=>{w=new Worker(url,{type:'module'});t=setTimeout(()=>no(Error('it took longer than 3 minutes')),18e4);
  w.onmessage=e=>e.data.ok?ok(e.data.ok):no(Error('the registration program stopped'));w.onerror=()=>no(Error('the registration program could not start'));w.postMessage({wasm:K.wasm,files,args,out})})}
 finally{clearTimeout(t);if(w)w.terminate();URL.revokeObjectURL(url)}}
/* T1 copy whose only geometry is V.A, so that niimath and this page use the same millimetre frame */
function defNii(V){const u=V.raw.slice(),w=new DataView(u.buffer);w.setInt16(252,0,true);w.setInt16(254,1,true);V.A.forEach((r,i)=>r.forEach((v,k)=>w.setFloat32(280+16*i+4*k,v,true)));
 [0,1,2].forEach(k=>w.setFloat32(80+4*k,Math.hypot(V.A[0][k],V.A[1][k],V.A[2][k]),true));return u}
const defMap=(M,p)=>M.map(r=>r[0]*p[0]+r[1]*p[1]+r[2]*p[2]+r[3]);
const defVox=(V,p)=>vs(V,...mulv(V.I,sub(p,V.t)));
/* Agreement between the template and the T1 at the fitted position: correlation over the whole template grid (all), over the template head only (head), and the share of the template head inside the T1 */
function defFit(V,T,F){const z=()=>({m:0,a:0,b:0,aa:0,bb:0,ab:0}),A=z(),H=z(),[nx,ny,nz]=T.dims,thr=T.max*.2,put=(c,x,q)=>{c.m++;c.a+=x;c.b+=q;c.aa+=x*x;c.bb+=q*q;c.ab+=x*q},r=c=>(c.m*c.ab-c.a*c.b)/Math.sqrt((c.m*c.aa-c.a*c.a)*(c.m*c.bb-c.b*c.b))||0;let n=0;
 for(let k=0;k<nz;k+=2)for(let j=0;j<ny;j+=2)for(let i=0;i<nx;i+=2){const x=vs(T,i,j,k),h=x>thr;n+=h;const y=defVox(V,defMap(F,add(mulv(T.A,[i,j,k]),T.t)));if(!isFinite(y))continue;const q=Math.min(y,V.wl[1]);put(A,x,q);if(h)put(H,x,q)}
 return{all:r(A),head:r(H),cover:H.m/n}}
/* Limits set on three public T1s. Correct fits: all .85 to .90, head .55 to .66. Fits moved by 10 mm: all up to .77, head up to .45. A skull-stripped T1 passes by "head" */
const DEF_MIN={all:.78,head:.6,cover:.6};
function defCheck(V,T,M,F){const d=M[0][0]*(M[1][1]*M[2][2]-M[1][2]*M[2][1])-M[0][1]*(M[1][0]*M[2][2]-M[1][2]*M[2][0])+M[0][2]*(M[1][0]*M[2][1]-M[1][1]*M[2][0]);
 const f=defFit(V,T,F);if(![...M,...F].flat().every(isFinite)||!(d>.5&&d<2)||!(f.all>=DEF_MIN.all||f.head>=DEF_MIN.head)||!(f.cover>=DEF_MIN.cover))throw Error('the T1 could not be matched to the head template');return f}
/* inside the removed region? (mask below 0.5, or outside the template) */
const defOut=(K,q)=>!(defVox(K,q)>=.5);
async function defApply(V,M){const{M:K}=await defTpl(),[nx,ny,nz]=V.dims,D=V.data;let lo=Infinity,hi=-Infinity;
 for(let i=0;i<D.length;i++){const v=D[i];if(v<lo)lo=v;if(v>hi)hi=v}
 const fill=V.sl<0?hi:lo,o=(i,j,k)=>mulv(K.I,sub(defMap(M,add(mulv(V.A,[i,j,k]),V.t)),K.t)),z=o(0,0,0),e=sub(o(1,0,0),z);
 for(let k=0,n=0;k<nz;k++){if(k%16==0)await prog('Removing the face…',k/nz);for(let j=0;j<ny;j++){const s=o(0,j,k);for(let i=0;i<nx;i++,n++)if(!(vs(K,s[0]+e[0]*i,s[1]+e[1]*i,s[2]+e[2]*i)>=.5))D[n]=fill}}}
/* Removes the face from V in place (V.data is a view into V.raw, the copy that gets saved). Throws if it cannot be done reliably */
async function deface(V){await prog('Removing the face: matching the T1 to a head template (about 10 to 20 seconds)…');let K,v;
 try{K=await defKit;v=await defTpl()}catch{throw Error('the defacing files could not be loaded. Reload the page while online')}
 const j=JSON.parse(new TextDecoder().decode(await defRun([['t1.nii',defNii(V)],['tpl.nii',K.tpl]],['t1.nii','-gz','0','-allineate','tpl.nii','-cost','fastx','-savemat','x.json','o.nii'],'x.json')));
 const M=j.moving_to_fixed.slice(0,3),F=j.fixed_to_moving.slice(0,3);V.fit=defCheck(V,v.T,M,F);await defApply(V,M);V.def=M;return V}
/* 2 = contact in the removed region, 1 = within DEF_NEAR mm of it, 0 = clear */
const DEF_DIR=[];for(const x of[-1,0,1])for(const y of[-1,0,1])for(const z of[-1,0,1])if(x||y||z){const h=DEF_NEAR/Math.hypot(x,y,z);DEF_DIR.push([x*h,y*h,z*h])}
const defNear=(M,p)=>{if(!defVols)return 0;const K=defVols.M;return defOut(K,defMap(M,p))?2:DEF_DIR.some(d=>defOut(K,defMap(M,add(p,d))))?1:0};
