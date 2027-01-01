import{An as m,D as re,I as ae,N,Nn as i,X as a,Y as o,Z as s,a as c,c as l,cn as u,ct as f,d,dn as p,et as e,g,i as h,jn as _,kn as v,lt as y,nn as b,pn as x,r as ee,s as te,w as ne}from"./three.core-D3KAhIgX.js";import{n as t,r as ie,t as n}from"./looks-BHaYyvit.js";import{a as oe,n as se,t as ce}from"./stroke-check-CSkPa2-9.js";import{r,t as C}from"./kanji-C2sQQlxT.js";var w=n,T=new Set,le=()=>w,E=e=>ie(w,e),ue=e=>/^#[0-9a-f]{6}$/i.test(e)?`#${E(parseInt(e.slice(1),16)).toString(16).padStart(6,`0`)}`:e;function D(e,t){e(w),T.add(e),t?.addEventListener(`dispose`,()=>T.delete(e))}function de(e,t){return D(()=>e.color.setHex(E(t)),e),e}function et(e){if(e!==w){w=e;for(let e of T)e(w)}}var O=t.print,k=1.1,A=512,j={value:0},M=new v(O.haze.near,O.haze.far),S=e=>new d(e);function P(e){let t=e.blending===2;return Object.assign(e,{blending:5,blendSrc:204,blendDst:t?201:205,blendSrcAlpha:200,blendDstAlpha:201})}function tt(e){let{sky:t,lean:n}=O,r=new p({side:1,depthWrite:!1,toneMapped:!1,defines:{STOPS:t.length},uniforms:{uAt:{value:t.map(([e])=>e)},uInk:{value:t.map(([,e])=>S(e))},uLean:{value:n},uSolid:j},vertexShader:`
      varying vec3 vWay;
      void main() { vWay = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`
      uniform float uAt[STOPS];
      uniform vec3 uInk[STOPS];
      uniform float uLean, uSolid;
      varying vec3 vWay;
      void main() {
        vec3 way = normalize(vWay);
        float y = way.y + way.z * uLean;
        vec3 ink = uInk[0];
        for (int i = 1; i < STOPS; i++) ink = mix(ink, uInk[i], smoothstep(uAt[i - 1], uAt[i], y));
        // A touch of noise, so the fade has no steps in it.
        ink += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 200.0;
        gl_FragColor = vec4(ink, uSolid);
        #include <colorspace_fragment>
      }`});return new a(e,r)}function nt(e){let t={lines:!0,grain:!0},n=null,r,o,s,c=new v;return{settings:t,render(f,d){j.value=t.lines||t.grain?0:1,j.value?e.render(f,d):(r||function(){s={uPicture:{value:null},uPaperMap:{value:function(){let e=A,t=z(5),n=document.createElement(`canvas`);n.width=n.height=e;let r=n.getContext(`2d`);r.fillStyle=`rgb(236, 0, 0)`,r.fillRect(0,0,e,e);let i=t=>{for(let n of[-512,0,e])for(let i of[-512,0,e])r.save(),r.translate(n,i),t(),r.restore()};for(let n=0;n<90;n++){let n=t()*e,a=t()*e,o=18+t()*60,s=t()>.5;i(()=>{let e=r.createRadialGradient(n,a,0,n,a,o);e.addColorStop(0,s?`rgba(205, 0, 0, 0.3)`:`rgba(255, 0, 0, 0.3)`),e.addColorStop(1,s?`rgba(205, 0, 0, 0)`:`rgba(255, 0, 0, 0)`),r.fillStyle=e,r.fillRect(n-o,a-o,o*2,o*2)})}r.globalCompositeOperation=`lighter`;for(let n=0;n<70;n++){let n=t()*e,a=t()*e,o=t()*7,s=8+t()*30,c=(t()-.5)*16,l=.06+t()*.14,u=.4+t()*.6;i(()=>{r.strokeStyle=`rgba(20, 255, 0, ${l})`,r.lineWidth=u,r.beginPath(),r.moveTo(n,a),r.quadraticCurveTo(n+Math.cos(o)*s*.5-Math.sin(o)*c,a+Math.sin(o)*s*.5+Math.cos(o)*c,n+Math.cos(o)*s,a+Math.sin(o)*s),r.stroke()})}let a=r.getImageData(0,0,e,e),{data:o}=a,s=Array.from({length:e},()=>t());for(let n=0;n<o.length;n+=4){let r=n/4%e,i=Math.floor(n/4/e),a=t(),c=r/e*Math.PI*2,l=(i+Math.round(Math.sin(c+i/40)*5+Math.sin(c*3)*2)+e)%e,u=.5+.5*Math.sin(c*2+i/e*Math.PI*4);o[n]=Math.max(0,Math.min(255,o[n]-10+a*20-(s[l>>1]*8+s[l>>3]*9)*u)),o[n+1]=Math.min(255,o[n+1]+(a>.985?90*t():a*26))}r.putImageData(a,0,0);let c=new l(n);return c.wrapS=c.wrapT=b,c}()},uStep:{value:new v},uPaperScale:{value:1},uLine:{value:S(O.line)},uPaper:{value:S(O.paper)},uLines:{value:1},uGrain:{value:1}};let e=new p({uniforms:s,depthTest:!1,depthWrite:!1,toneMapped:!1,vertexShader:`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,fragmentShader:`
        uniform sampler2D uPicture, uPaperMap;
        uniform vec2 uStep;
        uniform float uPaperScale, uLines, uGrain;
        uniform vec3 uLine, uPaper;
        varying vec2 vUv;
        float number(vec2 off) { return texture2D(uPicture, vUv + off * uStep).a; }
        void main() {
          vec4 picture = texture2D(uPicture, vUv);
          vec3 ink = picture.rgb;
          if (uLines > 0.5) {
            // Four looks across the same spot. Their average gives the line a soft edge instead of a jagged one.
            vec4 change = vec4(
              number(vec2(-0.9, -0.9)) - number(vec2(0.9, 0.9)), number(vec2(-0.9, 0.9)) - number(vec2(0.9, -0.9)),
              number(vec2(-0.6, 0.0)) - number(vec2(0.6, 0.0)), number(vec2(0.0, -0.6)) - number(vec2(0.0, 0.6)));
            vec4 line = smoothstep(0.02, 0.26, abs(change));
            ink = mix(ink, uLine, min(1.0, dot(line, vec4(0.34))) * 0.84);
          }
          if (uGrain > 0.5) {
            vec2 paper = texture2D(uPaperMap, gl_FragCoord.xy * uPaperScale).rg;
            ink *= 1.0 - (1.0 - paper.r) * 0.95;
            ink = mix(ink, uPaper, paper.g * 0.2);
          }
          gl_FragColor = vec4(ink, 1.0);
          #include <colorspace_fragment>
        }`});r=new a(new y(2,2),e),r.frustumCulled=!1,o=new te}(),function(){if(e.getDrawingBufferSize(c),n?.width===c.x&&n.height===c.y)return;n?.dispose();let t=e.getPixelRatio();n=new i(c.x,c.y,{samples:t>=2?2:4,colorSpace:u,generateMipmaps:!1}),s.uPicture.value=n.texture,s.uStep.value.set(k*t/2/c.x,k*t/2/c.y),s.uPaperScale.value=1/(A*Math.max(1,t*.75))}(),s.uLines.value=Number(t.lines),s.uGrain.value=Number(t.grain),e.setRenderTarget(n),e.render(f,d),e.setRenderTarget(null),e.render(r,o))},rest(){n?.dispose(),n=null}}}var F=new d,rt=6115950,I=.05,L=class{constructor({close:e=!1}={}){this.close=e,this.batches={matte:[],glow:[],glass:[]},this.stack=[new o],this.count=0}at(e,t,n,r,i){let a=new o().makeRotationY(r).setPosition(e,t,n);this.stack.push(this.stack.at(-1).clone().multiply(a)),i(),this.stack.pop()}add(e,t,n,r,i,{rx:a=0,ry:s=0,rz:c=0,batch:l=`matte`,look:u=null,part:f=null,whole:d=!1,fadeFrom:p=null}={}){let m=e.index?e.toNonIndexed():e;m.attributes.normal||m.computeVertexNormals();let g=function(e,t,n,r){let i=new Int8Array(t.length/3),a=typeof n==`string`?[...n].reduce((e,t)=>e*31+t.charCodeAt(0),7)%997:n;for(let n=0;n<i.length;n++){let[o,s,c]=[t[n*3],t[n*3+1],t[n*3+2]],l=0;l=r||e===`IcosahedronGeometry`||e===`TorusGeometry`?0:e===`CylinderGeometry`?s>.99?1:s<-.99?2:0:Math.abs(s)>.3?s>0?1:2:Math.abs(o)>Math.abs(c)?3:4,i[n]=1+Math.floor(126*((a*.618034+l*.2137)%1))}return i}(e.type,m.attributes.normal.array,f??++this.count,d),h=new o().makeRotationFromEuler(new ne(a,s,c)).setPosition(n,r,i);m.applyMatrix4(this.stack.at(-1).clone().multiply(h));let _=m.attributes.position.array,v=m.attributes.normal.array;p&&it(_,v,p),this.batches[l].push({positions:_,normals:v,marks:g,hex:t,look:u})}box(e,t,n,r,i,a,o,s){this.add(new ee(e,t,n).translate(0,t/2,0),o,r,i,a,s)}post(e,t,n,r,i,a,o,s={}){let c=Math.max(e,t);!s.faceted&&!s.look&&c>=I&&(s.sides??8)>4?(this.post(e,t,n,r,i,a,o,{...s,look:`evening`}),this.post(e,t,n,r,i,a,o,{...s,look:`print`,sides:this.close||c>.3?20:12})):this.add(new g(e,t,n,s.sides??8).translate(0,n/2,0),o,r,i,a,s)}ball(e,t,n,r,i,a={}){if(!a.look&&e>=I&&(a.detail??1)<(this.close?3:2)){this.ball(e,t,n,r,i,{...a,look:`evening`}),this.ball(e,t,n,r,i,{...a,look:`print`,detail:this.close?e>.1?7:3:e<.14?1:e<.6?2:3});return}let o=new ae(e,a.detail??1);o.scale(a.sx??1,a.sy??1,a.sz??1),this.add(o,i,t,n,r,a)}soft(e,t,n,r,i,a,o,s={}){let c=new x(1,20,14),{position:l}=c.attributes,u=e=>Math.sign(e)*Math.abs(e)**.42;for(let r=0;r<l.count;r++)l.setXYZ(r,u(l.getX(r))*e/2,u(l.getY(r))*t/2+t/2,u(l.getZ(r))*n/2);c.computeVertexNormals(),this.add(c,o,r,i,a,{look:`print`,whole:!0,...s})}gable(e,t,n,r,i,a,o,s){let l=[-e/2,0,n/2],u=[e/2,0,n/2],f=[e/2,0,-n/2],d=[-e/2,0,-n/2],p=[-e/2,t,0],m=[e/2,t,0],g=[l,u,m,l,m,p,f,d,p,f,p,m,u,f,m,d,l,p,l,d,f,l,f,u],h=new c;h.setAttribute(`position`,new re(g.flat(),3));let _=`roof ${++this.count}`;if(this.add(h,o,r,i,a,{...s,part:_}),e<5)return;let v=Math.atan2(t,n/2),b=Math.hypot(t,n/2),x=Math.round(e/.42);for(let o of[-1,1])for(let s=1;s<x;s++){let c=new y(.07,b).rotateX(-Math.PI/2);this.add(c,rt,r+(s/x-.5)*e,i+t/2+.015,a+o*n/4,{rx:o*v,look:`print`,part:_})}}hip(e,t,n,r,i,a,o,s,c){let l=new g(r*Math.SQRT1_2,Math.SQRT1_2,n,4).rotateY(Math.PI/4);l.scale(e,1,t).translate(0,n/2,0),this.add(l,s,i,a,o,c)}build(e){let t=new N;t.name=e;for(let[n,r]of Object.entries(this.batches)){if(!r.length)continue;let i=e=>r.filter(t=>t.look===e),o=[...i(`evening`),...i(null),...i(`print`)],s=e=>e.reduce((e,t)=>e+t.positions.length/3,0),l=s(o),u=s(i(`evening`)),f=s(i(`print`)),d=new Float32Array(l*3),p=new Int8Array(l*4),m=0;for(let e of o){d.set(e.positions,m*3);for(let t=0;t<e.marks.length;t++,m++){for(let n=0;n<3;n++)p[m*4+n]=Math.round(e.normals[t*3+n]*127);p[m*4+3]=e.marks[t]}}let g=new c;g.setAttribute(`position`,new h(d,3)),g.setAttribute(`color`,new h(new Float32Array(l*3),3)),g.setAttribute(`mark`,new h(p,4,!0)),g.computeVertexNormals();let _=o.map(e=>[e.hex,e.marks.length]);D(e=>{at(g.attributes.color,_),e===`evening`?g.setDrawRange(0,l-f):g.setDrawRange(u,l-u)},g);let v=new a(g);v.name=`${e}-${n}`,v.userData.batch=n,v.castShadow=v.receiveShadow=n===`matte`,n===`glass`&&(v.renderOrder=2),t.add(v)}return R(t)}};function it(e,t,[n,r,i]){for(let a=0;a<e.length;a+=3){let o=[e[a]-n,e[a+1]-r,e[a+2]-i],s=Math.hypot(...o)||1;for(let e=0;e<3;e++)t[a+e]=o[e]/s}}function at(e,t){let n=0;for(let[r,i]of t){F.setHex(E(r));for(let t=0;t<i;t++)F.toArray(e.array,n++*3)}e.needsUpdate=!0}var ot={matte:new e({vertexColors:!0}),glow:new s({vertexColors:!0}),glass:new s({vertexColors:!0,transparent:!0,opacity:.13,depthWrite:!1})},st=function(){let e=O.lamps.map(([,e,t,n,r])=>new _(e,t,n,r)),t=O.lamps.map(([e,,,,,t])=>{let n=S(e);return new _(n.r,n.g,n.b,t)}),n=n=>new p({vertexShader:`
  attribute vec4 mark;
  varying vec3 vInk, vFacing, vPlace;
  varying float vNumber;
  void main() {
    vInk = color;
    vec4 place = modelMatrix * vec4(position, 1.0);
    vPlace = place.xyz;
    vFacing = mat3(modelMatrix) * mark.xyz;
    vNumber = mark.w;
    gl_Position = projectionMatrix * viewMatrix * place;
  }`,fragmentShader:`
  uniform vec3 uShade, uLit, uDusk, uHaze;
  uniform vec2 uHazeReach;
  uniform float uSolid;
  uniform vec4 uLamps[3];
  uniform vec4 uLampInks[3];
  varying vec3 vInk, vFacing, vPlace;
  varying float vNumber;
  void main() {
    vec3 ink = vInk;
    float far = distance(vPlace, cameraPosition);
    #ifndef LIT
      vec3 n = normalize(vFacing);
      // The sky's light comes from above and a little from the west. Flat sides get one tone each, and round things
      // a soft fade, wiped rather than stepped: hard-edged shadows would look like a cartoon.
      float light = dot(n, vec3(-0.38, 0.84, 0.38));
      // Shadow is a wash of blue printed over the ink, so it cools a colour instead of blackening it.
      ink = mix(ink, mix(ink * uShade, uShade * 0.34, 0.4), (1.0 - smoothstep(-0.75, 0.45, light)) * 0.8);
      ink *= mix(vec3(1.0), uLit * 1.08, smoothstep(0.3, 1.0, light));
      // Walls deepen into the dusk towards the top.
      ink = mix(ink, mix(ink * uDusk, uDusk * 0.5, 0.4), smoothstep(0.8, 6.5, vPlace.y) * (1.0 - abs(n.y)) * 0.55);
      for (int i = 0; i < 3; i++) {
        vec3 to = uLamps[i].xyz - vPlace;
        float near = 1.0 - smoothstep(0.0, uLamps[i].w, length(to));
        ink = mix(ink, ink * uLampInks[i].rgb * 1.9 + uLampInks[i].rgb * 0.05, near * near * uLampInks[i].a * (0.55 + 0.45 * smoothstep(-0.5, 0.7, dot(n, normalize(to)))));
      }
    #endif
    float haze = smoothstep(uHazeReach.x, uHazeReach.y, far);
    ink = mix(ink, uHaze, haze * HAZE);
    // Far away the numbers move together, so the lines thin out instead of turning into noise.
    gl_FragColor = vec4(ink, max(uSolid, mix(0.12 + vNumber * 0.88, 0.5, smoothstep(9.0, 48.0, far) * 0.93)));
    #include <colorspace_fragment>
  }`,defines:n,vertexColors:!0,toneMapped:!1,uniforms:{uShade:{value:S(O.shade)},uLit:{value:S(O.lit)},uDusk:{value:S(O.dusk)},uHaze:{value:S(O.haze.color)},uHazeReach:{value:M},uSolid:j,uLamps:{value:e},uLampInks:{value:t}}});return{matte:n({HAZE:`0.9`}),glow:n({HAZE:`0.55`,LIT:``}),glass:P(new s({vertexColors:!0,transparent:!0,opacity:.1,depthWrite:!1}))}}();function R(e){let t=le()===`evening`?ot:st;return e.traverse(e=>{e.userData.batch&&(e.material=t[e.userData.batch])}),e}function z(e){let t=e*7919+17;return()=>(t=t*16807%0x7fffffff)/0x7fffffff}var ct=9407388,lt=3485002,B=8014389,ut={wood:{body:0xb0703f,face:0xe2b47c,faceBatch:`glow`},lit:{body:0xc4762c,face:0xffe79a,batch:`glow`,faceBatch:`glow`},ghost:{body:4208719,face:6115950}},dt=14,V=.5,H={size:1.12,bottom:1.02,z:.02},U={size:.46,bottom:V,z:.32,apart:.54},W={size:.78,bottom:.96,z:-.12,apart:.96},en=.6,tn={width:2.3,height:1.8,middle:1.35},G=Object.keys(r),K=e=>(G.indexOf(e)-(G.length-1)/2)*U.apart;function nn(e,t){e.box(t.w,.4,t.d,t.x,0,t.z,ct),e.box(t.w+.12,.1,t.d+.12,t.x,.4,t.z,0x9d98a9)}var q=new Map,J=e=>(q.has(e)||q.set(e,oe[e].map(e=>ce(se(e),dt))),q.get(e)),Y=(e,{x:t=0,bottom:n,size:r})=>e.map(e=>e.map(([e,i])=>[t+(e/109-.5)*r,n+(1-i/109)*r])),X=({kanji:e,strokes:t},n)=>n?J(e).slice(t):J(e).slice(0,t);function Z(e){let[t,n]=[e[0],e.at(-1)],r=Math.hypot(n[0]-t[0],n[1]-t[1])||1,i=0,a=0;return e.forEach((e,o)=>{let s=Math.abs((n[0]-t[0])*(t[1]-e[1])-(t[0]-e[0])*(n[1]-t[1]))/r;s>i&&(i=s,a=o)}),i<.005?[t,n]:[...Z(e.slice(0,a+1)),...Z(e.slice(a)).slice(1)]}function Q(e,t,{width:n,depth:r,z:i,look:a}){let{body:o,face:s,batch:c=`matte`,faceBatch:l=`matte`}=ut[a];for(let a of t.map(Z))for(let[t,u,f,d,p,m]of[[n,r,0,o,c,`stroke side`],[n*.74,.012,r/2,s,l,`stroke face`]])a.forEach(([n,r],o)=>{if(e.add(new g(t/2,t/2,u,10),d,n,r,i+f,{rx:Math.PI/2,batch:p,part:m,whole:!0}),!o)return;let[s,c]=a[o-1],l=Math.hypot(n-s,r-c);e.add(new ee(l,t,u),d,(n+s)/2,(r+c)/2,i+f,{rz:Math.atan2(r-c,n-s),batch:p,part:m,whole:!0})})}var $=e=>({width:e*.078,depth:e*.1});function rn(e,t){let n=new N;n.position.set(t.x,0,t.z),e.add(n);let r={};function i(e,t){if(r[e]?.removeFromParent(),r[e]?.traverse(e=>e.geometry?.dispose()),delete r[e],!t)return;let i=new L;t(i),r[e]=i.build(e),r[e].traverse(e=>{e.castShadow=!1}),n.add(r[e])}i(`loose`,e=>{for(let t of G)Q(e,Y(J(t),{x:K(t),...U}),{...$(U.size),z:U.z,look:`wood`})});let a=null,o=null;function s(){let{size:e,bottom:t,z:n}=H;i(`frame`,r=>{r.box(e+.1,e+.1,.04,0,t-.05,n-.13,lt);for(let i of[-1,1])r.box(.07,e+.2,.12,i*(e/2+.08),t-.1,n-.1,B),r.box(e+.3,.07,.12,0,i>0?t+e+.05:t-.12,n-.1,B),r.box(.07,t-V,.1,i*(e/2+.08),V,n-.1,B);if(a.pieces.length<2)for(let e=0;e<6;e++)r.box(.012,.09,.01,-.03,t+.05+e*.185,n-.1,7168640)})}function c(){let{pieces:e,lit:t}=a,n=$(U.size),r=$(H.size);i(`pieces`,e.length&&(i=>{for(let{from:a,to:o,t:s}of e){let e=s*s*(3-2*s),c=(t,n)=>t+(n-t)*e;Q(i,a.map((e,t)=>e.map((e,n)=>[c(e[0],o[t][n][0]),c(e[1],o[t][n][1])])),{width:c(n.width,r.width),depth:c(n.depth,r.depth),z:c(U.z,H.z),look:t?`lit`:`wood`})}}))}return{begin(e){a={item:e,pieces:[],lit:!1},i(`display`,null),i(`ghost`,null),s(),c(),o=null},put(e,t,n,r){let{pieces:o,item:l}=a;o.push({from:Y(J(e),n?{x:n.x,bottom:n.y-U.size/2,size:U.size}:{x:K(e),...U}),to:Y(X(l,t),H),t:+!!r}),i(`ghost`,null),s(),c()},hint(e){i(`ghost`,t=>Q(t,Y(X(a.item,e),H),{width:$(H.size).width,depth:.02,z:H.z-.08,look:`ghost`}))},light(){a.lit=!0,c()},frame(e){if(a?.pieces.some(e=>e.t<1)){for(let t of a.pieces)t.t=Math.min(1,t.t+e/en);c()}},end(){a=null;for(let e of[`frame`,`pieces`,`ghost`,`held`])i(e,null)},show(e){let t=e.join(``);a||t===o||(o=t,i(`display`,t=>C.forEach(({kanji:n},r)=>{let i=(r-(C.length-1)/2)*W.apart;t.box(.5,W.bottom-V-.04,.34,i,V,W.z,8222855),e.includes(n)&&Q(t,Y(J(n),{x:i,...W}),{...$(W.size),z:W.z,look:`lit`})})))},sheet:new f(new m(0,0,1),-(t.z+U.z)),toStand:e=>({x:e.x-t.x,y:e.y}),looseAt({x:e,y:t}){let n=U.apart/2;return G.find(r=>Math.abs(e-K(r))<n&&Math.abs(t-U.bottom-U.size/2)<n+.04)??null},sideAt({x:e,y:t}){let{size:n,bottom:r}=H;return Math.abs(e)<n/2+.2&&t>r-.05&&t<r+n+.25?Number(e>-.02):null},hold(e,t){e&&!r.held&&i(`held`,t=>Q(t,Y(J(e),{bottom:-U.size/2,size:U.size}),{...$(U.size),z:U.z+.06,look:`wood`})),e?r.held.position.set(t.x,t.y,0):i(`held`,null)}}}export{R as a,M as c,le as d,D as f,de as g,et as h,L as i,P as l,ue as m,nn as n,z as o,E as p,rn as r,nt as s,tn as t,tt as u};