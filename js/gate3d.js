/* Revisi 165 - Opening 3D: stik game dengan layar + logo Gaming Corner emas melayang.
   Scroll / geser ke atas = kamera masuk ke dalam layar stik, lalu masuk ke Home.
   Tanpa library luar (WebGL murni). Jika WebGL tidak ada / gagal, opening lama tetap tampil. */
(function () {
  'use strict';
  var intro = document.getElementById('gc-intro');
  var root = document.documentElement;
  if (!intro || !root.classList.contains('gc-intro-on')) return;
  var gate = intro.querySelector('.gc-gate');
  var cv = gate && gate.querySelector('.gc-gate__cv');
  if (!cv) return;

  /* ---------- pill bergerak (dipakai juga oleh tombol lain nanti) ---------- */
  var pills = [];
  function initPill(el) {
    var st = { el: el, tx: el.querySelector('.gc-pill__tx'), x: 0, y: 0, vx: 0, vy: 0, tx0: 0, ty0: 0, s: 1, sv: 0, st: 1, hover: false, down: false, bx: 0, by: 0 };
    function rect() { return el.getBoundingClientRect(); }
    function move(e) {
      var r = rect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var dx = e.clientX - cx, dy = e.clientY - cy;
      st.tx0 = Math.max(-12, Math.min(12, dx * 0.22)); st.ty0 = Math.max(-7, Math.min(7, dy * 0.28));
    }
    el.addEventListener('pointerenter', function (e) {
      var r = rect(); st.hover = true;
      el.style.setProperty('--fx', (e.clientX - r.left) + 'px'); el.style.setProperty('--fy', (e.clientY - r.top) + 'px');
      el.classList.add('is-hover'); st.sv += 0.04; kick();
    });
    el.addEventListener('pointermove', function (e) { move(e); kick(); });
    el.addEventListener('pointerleave', function (e) {
      var r = rect(); st.hover = false; st.tx0 = 0; st.ty0 = 0;
      el.style.setProperty('--fx', (e.clientX - r.left) + 'px'); el.style.setProperty('--fy', (e.clientY - r.top) + 'px');
      el.classList.remove('is-hover'); kick();
    });
    el.addEventListener('pointerdown', function () { st.down = true; st.st = 0.93; kick(); });
    window.addEventListener('pointerup', function () { if (st.down) { st.down = false; st.st = 1; st.sv -= 0.05; kick(); } });
    pills.push(st);
  }
  var pillRaf = 0;
  function kick() { if (!pillRaf) pillRaf = requestAnimationFrame(pillTick); }
  function pillTick() {
    pillRaf = 0; var busy = false;
    pills.forEach(function (p) {
      var ax = (p.tx0 - p.x) * 0.2, ay = (p.ty0 - p.y) * 0.2;
      p.vx = (p.vx + ax) * 0.74; p.vy = (p.vy + ay) * 0.74; p.x += p.vx; p.y += p.vy;
      var target = p.st * (p.hover ? 1.045 : 1);
      p.sv = (p.sv + (target - p.s) * 0.22) * 0.72; p.s += p.sv;
      var sp = Math.min(1, Math.sqrt(p.vx * p.vx + p.vy * p.vy) / 4);
      var sx = p.s * (1 + sp * 0.05), sy = p.s * (1 - sp * 0.05);
      p.el.style.transform = 'translate3d(' + p.x.toFixed(2) + 'px,' + p.y.toFixed(2) + 'px,0) scale(' + sx.toFixed(4) + ',' + sy.toFixed(4) + ')';
      if (p.tx) p.tx.style.transform = 'translate3d(' + (p.x * 0.55).toFixed(2) + 'px,' + (p.y * 0.55).toFixed(2) + 'px,0)';
      if (Math.abs(p.vx) > 0.02 || Math.abs(p.vy) > 0.02 || Math.abs(p.tx0 - p.x) > 0.05 || Math.abs(p.ty0 - p.y) > 0.05 || Math.abs(p.sv) > 0.0006 || Math.abs(target - p.s) > 0.001) busy = true;
    });
    if (busy) pillRaf = requestAnimationFrame(pillTick);
  }
  Array.prototype.forEach.call(gate.querySelectorAll('.gc-pill'), initPill);

  /* ---------- WebGL ---------- */
  var gl = null;
  try { gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' }) || cv.getContext('experimental-webgl'); } catch (e) {}
  function bail() { root.classList.remove('gc-3d'); }   /* gagal -> opening lama tampil lagi */
  if (!gl) { bail(); return; }

  var hp = gl.getShaderPrecisionFormat && gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
  var PREC = (hp && hp.precision > 0) ? 'highp' : 'mediump';

  var VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  /* warna badan stik (supaya beda dari latar): putih mutiara */
  var PV = 'A';
  var PADBASE = PV === 'A' ? 'vec3(.80,.78,.76)' : 'vec3(.07,.11,.33)';
  var PADRIM = PV === 'A' ? 'vec3(.55,.45,1.)' : 'vec3(.45,.65,1.)';
  var PADKEY = PV === 'A' ? '.95' : '1.5';
  var FS = [
    'precision ' + PREC + ' float;',
    'uniform vec2 uRes;uniform float uT,uIn,uP,uLogoOn,uQ,uAS;uniform vec2 uM;uniform vec3 uKP,uKR;uniform vec2 uSh;',
    'uniform float uSc,uOpen;uniform vec3 uTint,uSF,uSR,uSU,uLC;uniform vec2 uLR;uniform float uLA;vec3 gSky;float gSM=0.;',
    'uniform vec3 uCP,uCF,uCR,uCU;uniform float uF;',
    'uniform sampler2D uLogo,uScr;',
    'const vec3 GOLD=vec3(1.,.80,.42);',
    /* pilar cahaya (juga dipantulkan di stik dan meja) */
    'vec3 env(vec3 d){',
    ' float a=atan(d.x,-d.z)*uAS;float s=0.;',
    ' s+=exp(-pow((a+.40)/.085,2.))*1.7*(.9+.1*sin(uT*.8));',
    ' s+=exp(-pow((a+.21)/.028,2.))*.95;',
    ' s+=exp(-pow((a-.32)/.035,2.))*1.25*(.9+.1*sin(uT*.6+2.));',
    ' s+=exp(-pow((a-.50)/.07,2.))*.55;',
    ' s+=exp(-pow((a+.25)/.5,2.))*.10;',
    ' s*=uIn/(1.+.12*(uAS-1.));',
    ' float v=smoothstep(-.9,.15,d.y);',
    ' return vec3(.018,.016,.013)+s*GOLD*(.35+.65*v);',
    '}',
    'float bayer(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}',
    'float sdRBox(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}',
    'float sdCap(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-r;}',
    'float sdCyl(vec3 p,float r,float h){vec2 d=abs(vec2(length(p.xz),p.y))-vec2(r,h);return min(max(d.x,d.y),0.)+length(max(d,0.));}',
    'float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}',
    /* stik: x=jarak, y=id material */
    'vec2 map(vec3 p){',
    ' vec3 q=p;q.x=abs(q.x);',
    ' float body=sdRBox(p-vec3(0.,.32,-.1),vec3(1.95,.2,.85),.2);',
    ' vec3 g=vec3(q.x,(q.y-.3)*1.7,q.z);',
    ' float grip=sdCap(g,vec3(1.72,0.,.2),vec3(2.02,0.,1.32),.42)/1.7;',
    ' float d=smin(body,grip,.38);',
    ' vec2 r=vec2(d,0.);',
    ' float stick=sdCyl(q-vec3(1.42,.58,.42),.2,.06)-.03; if(stick<r.x) r=vec2(stick,1.);',
    ' float cap=length(q-vec3(1.42,.66,.42))-.17; cap=max(cap,-(q.y-.62)); if(cap<r.x) r=vec2(cap,1.);',
    ' vec3 dp=p-vec3(-1.5,.52,-.5);',
    ' float dpad=min(sdRBox(dp,vec3(.34,.06,.11),.05),sdRBox(dp,vec3(.11,.06,.34),.05)); if(dpad<r.x) r=vec2(dpad,2.);',
    ' vec3 bp=p-vec3(1.5,.52,-.5);',
    ' float bt=min(min(length(bp-vec3(0.,0.,-.22))-.11,length(bp-vec3(0.,0.,.22))-.11),min(length(bp-vec3(-.22,0.,0.))-.11,length(bp-vec3(.22,0.,0.))-.11)); if(bt<r.x) r=vec2(bt,3.);',
    ' float tg=sdRBox(vec3(q.x,p.y,p.z)-vec3(1.5,.5,-.92),vec3(.55,.1,.1),.08); if(tg<r.x) r=vec2(tg,0.);',
    ' return r;}',
    'vec3 nrm(vec3 p){vec2 e=vec2(.0025,-.0025);return normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);}',
    'float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
    /* langit galaxy: kabut ungu/biru/putih lembut + bintang putih berkelip */
    'vec3 meteor(float a,float b,float per,float sd,float bo,float bj){',
    ' float ks=floor(uT/per),ph=uT-ks*per;',
    ' float on=step(.35,hs(vec2(ks,3.7+sd)));',
    ' vec2 s0=vec2((hs(vec2(ks,1.3+sd))-.5)*.6,uCF.y+bo-hs(vec2(ks,9.1+sd))*bj);',
    ' float sg=hs(vec2(ks,5.5+sd))<.5?-1.:1.;vec2 dr=normalize(vec2(sg*.9,-.4));',
    ' vec2 v=vec2(a,b)-(s0+dr*ph*.42);',
    ' float al=dot(v,-dr),pp=dot(v,vec2(-dr.y,dr.x));',
    ' float tail=step(0.,al)*exp(-max(al,0.)*11.)*exp(-abs(pp)*260.)*smoothstep(.0,.12,ph)*smoothstep(1.3,.8,ph);',
    ' float head=exp(-length(v)*150.)*smoothstep(.0,.08,ph)*smoothstep(1.3,.9,ph);',
    ' return on*(tail*vec3(.8,.85,1.)*1.6+head*vec3(1.,.95,.8)*2.4);}',
    'vec3 spiral(vec3 d,vec3 c,float sz,float rot,float tilt,vec3 tint){',
    ' float cd=dot(d,c);if(cd<.9)return vec3(0.);',
    ' vec3 u=normalize(cross(c,vec3(0.,1.,.001)));vec3 v=cross(c,u);',
    ' vec2 q=vec2(dot(d,u),dot(d,v))/sz;',
    ' float cr=cos(rot),sr=sin(rot);q=vec2(cr*q.x-sr*q.y,sr*q.x+cr*q.y);q.y/=tilt;',
    ' float r=length(q)+1e-3,th=atan(q.y,q.x);',
    ' float arm=pow(.5+.5*cos(2.*th-5.*log(r*3.+.6)+uT*.02),2.5);',
    ' float m=exp(-r*2.4)*(.25+.95*arm)+exp(-r*r*40.)*1.6;',
    ' return 1.5*m*mix(tint,vec3(1.,.92,.75),exp(-r*5.))*smoothstep(.9,.96,cd);}',
    'vec3 galaxy(vec3 d){',
    ' float a=atan(d.x,-d.z)*uAS,b=d.y;vec2 p=vec2(a*3.2,b*3.2);',
    ' vec3 PL=vec3(.66,.50,1.),PD=vec3(.24,.08,.52),BL=vec3(.36,.72,1.),BD=vec3(.05,.13,.52),WH=vec3(.92,.94,1.);',
    /* pita warna mengalir: ungu tua -> biru tua -> ungu muda -> biru muda */
    ' float w=.5+.5*sin(p.x*.85+p.y*1.7+uT*.045+sin(p.y*2.1-uT*.06)*1.2);',
    ' vec3 nc=w<.34?mix(PD,BD,w/.34):(w<.67?mix(BD,PL,(w-.34)/.33):mix(PL,BL,(w-.67)/.33));',
    ' float n=(sin(p.x*1.6+uT*.07+sin(p.y*2.3-uT*.05)*1.5)*.5+.5)*(sin(p.y*2.0-p.x*.8+uT*.05+1.7)*.5+.5);n=smoothstep(.10,.80,n);',
    ' float vy=.55+.45*smoothstep(-1.,-.18,d.y);',
    ' float pole=1.-.85*smoothstep(.5,.92,-d.y);',
    ' vec3 g=nc*(.30+n*(.80+.45*vy))*(.55+.45*vy)*pole;',
    ' g+=WH*pow(n,3.)*.20*vy*pole;',
    ' g+=mix(BD,BL,.5+.5*sin(p.x*.6+uT*.05))*.16*smoothstep(.22,.0,abs(d.y+.34));',
    /* Revisi 187/188: pita warna memudar sampai nol tepat di belakang stik, supaya tidak ada garis sambungan di tengah saat kamera berputar 360 */
    ' g*=smoothstep(3.1,2.0,abs(atan(d.x,-d.z)));',
    /* bintang */
    ' vec3 p3=d*85.;vec3 id3=floor(p3),f3=fract(p3)-.5;float h=hs(id3.xy+id3.z*17.3);',
    ' vec3 jt=vec3(hs(id3.xy+3.1+id3.z),hs(id3.yz+7.7),hs(id3.zx+1.3))-.5;',
    ' float st=step(.88,h)*smoothstep(.34,0.,length(f3-jt*.5));',
    ' st*=.55+.45*sin(uT*(1.+h*3.)+h*40.);',
    ' g+=st*mix(WH,vec3(1.,.9,.7),step(.96,h))*2.0;',
    /* bintang jatuh / meteor: dua aliran, jarang, posisinya mengikuti arah kamera */
    ' g+=meteor(a,b,11.,0.,.25,.05)+meteor(a,b,17.3,40.,-.05,.3);',
    /* galaksi spiral jauh + awan nebula di seluruh ruang (juga di bawah) */
    ' float lowW=smoothstep(-.1,-.6,d.y);',
    ' float nb=(sin(d.x*3.+sin(d.y*4.+uT*.03)*1.5)*sin(d.z*3.4+d.y*2.2-uT*.02)*.5+.5);nb=smoothstep(.30,.9,nb);',
    ' vec3 ncol=mix(mix(PD,BD,.5+.5*sin(d.x*5.)),mix(PL,BL,.5+.5*sin(d.z*4.+1.)),.5+.5*sin(d.y*3.));',
    ' g+=ncol*nb*.62*(.35+.65*lowW)+vec3(1.,.9,.72)*pow(nb,4.)*.18*lowW;',
    ' return g;}',
    'vec3 bg(vec3 rd){',
    ' vec3 c=env(rd);',
    ' float m=clamp((c.r-.03)*1.1,0.,1.);',
    ' vec2 gp=fract(gl_FragCoord.xy/5.)-.5;float dots=step(length(gp),.15+m*.5);',
    ' c*=mix(.55+.45*dots,1.,smoothstep(.5,.95,m));',
    ' c=mix(c,vec3(dot(c,vec3(.33)))*vec3(.62,.5,1.35),.75*smoothstep(-.15,.45,rd.y));',
    ' c+=galaxy(rd)*.82*(1.-.75*m);',
    ' return c;}',
    'vec3 table(vec3 hp,vec3 rd){',
    ' vec3 rf=reflect(rd,vec3(0.,1.,0.));',
    ' float fr=pow(1.-max(-rd.y,0.),3.);',
    ' vec3 c=vec3(.012,.011,.01)+env(rf)*(.10+.5*fr)*exp(-length(hp.xz)*.22);',
    ' vec2 bd=abs(hp.xz-vec2(0.,.25))-vec2(2.2,1.1);float sd=length(max(bd,0.))+min(max(bd.x,bd.y),0.);',
    ' c*=mix(.1,1.,smoothstep(-.1,1.3,sd));',
    ' c+=GOLD*.045*exp(-length(hp.xz-vec2(0.,.3))*.9)*uIn;',
    ' return c;}',
    'vec3 pad(vec3 p,vec3 rd,vec2 h,vec3 logoPos){',
    ' vec3 n=nrm(p);',
    ' vec3 base=h.y<.5?'+PADBASE+':(h.y<1.5?vec3(.028,.028,.03):(h.y<2.5?vec3(.78,.62,.30):vec3(.95,.74,.34)));',
    ' vec3 L=normalize(vec3(-.45,.85,.55));float df=max(dot(n,L),0.);',
    ' vec3 R=reflect(rd,n);float fr=pow(1.-max(dot(n,-rd),0.),3.);',
    ' float gls=h.y<.5?1.:.7;',
    ' vec3 sp=env(R)*(.12+.65*fr)*gls;',
    ' vec3 c=base*(.30+.85*df)+sp;',
    ' if(h.y<.5){c=base*(.34+'+PADKEY+'*df)+sp*1.5+'+PADRIM+'*fr*.85*uIn+GOLD*.06*pow(1.-n.y,2.)*uIn;}',
    ' float ao=clamp(map(p+n*.14).x/.14,0.,1.);c*=.5+.5*ao;',
    ' c+=GOLD*.10*max(n.y,0.)*exp(-length(p.xz)*.55)*uIn;',
    ' if(h.y<.5&&n.y>.92){',
    '  vec2 dd=abs(vec2(p.x,p.z+.12));',
    '  if(dd.x<1.17&&dd.y<.67){',
    '   if(dd.x<1.12&&dd.y<.62){',
    '    vec2 su=vec2(p.x/2.24+.5,(p.z+.12)/1.24+.5);',
    '    float gq=uOpen*.56;float ex=abs(su.x-.5)-gq;',
    '    if(ex<0.){c=gSky*.95+GOLD*.5*exp(ex*30.)*uOpen;}',
    '    else{su.x+=su.x<.5?gq:-gq;vec3 s=texture2D(uScr,su).rgb;',
    '    s*=.94+.06*sin(gl_FragCoord.y*1.6);',
    '    c=s*(1.05+.35*uP)+sp*.12;c+=GOLD*.9*exp(-ex*60.)*uOpen*(.4+.6*uOpen);}',
    '   } else c=vec3(.008,.008,.01)+sp*.3;',
    '  } else {float edge=length(max(dd-vec2(1.17,.67),0.));c+=GOLD*.20*exp(-edge*7.)*uIn;}',
    ' }',
    ' return c;}',
    /* logo emas: dibuat dari beberapa lapis bidang (jadi tebal) */
    'vec3 lshade(float fk,vec2 uv,vec4 tx,vec3 rd,mat3 Rm){',
    ' vec3 col;',
    ' if(fk<.5){',
    '  float e=0.;vec2 px=vec2(.012,.012);',
    '  e+=1.-texture2D(uLogo,uv+vec2(px.x,0.)).a;e+=1.-texture2D(uLogo,uv-vec2(px.x,0.)).a;',
    '  e+=1.-texture2D(uLogo,uv+vec2(0.,px.y)).a;e+=1.-texture2D(uLogo,uv-vec2(0.,px.y)).a;',
    '  float band=smoothstep(.0,.22,fract(uv.x*.9+uv.y*.55-uT*.12)) * (1.-smoothstep(.22,.4,fract(uv.x*.9+uv.y*.55-uT*.12)));',
    '  col=tx.rgb*(.9+.35*band)+GOLD*.5*band*band;',
    '  col+=vec3(1.,.92,.7)*e*.22;',
    '  vec3 nn=normalize(vec3(0.,0.,1.));vec3 rf=reflect(rd,normalize(mat3(Rm[0],Rm[1],Rm[2])*nn));',
    '  col+=env(rf)*.10;',
    ' } else {',
    '  float f=fk/13.;col=mix(vec3(.62,.42,.14),vec3(.16,.09,.02),f);',
    '  col*=.7+.6*smoothstep(.0,.6,uv.x)*.5;',
    '  col+=env(reflect(rd,normalize(Rm*vec3(sign(uv.x-.5),0.,0.))))*.06;',
    ' }',
    ' return col;}',
    'vec4 logo(vec3 ro,vec3 rd,vec3 C,out float tL){',
    ' tL=1e9;if(uLogoOn<.5)return vec4(0.);',
    ' float ay=uM.x*.5+sin(uT*.55)*.13+uKR.y,ax=-uM.y*.5+sin(uT*.43)*.03+uKR.x,az=uKR.z;if(gSM>.5){ay=uLR.y+sin(uT*.55)*.13;ax=uLR.x+sin(uT*.43)*.03;az=0.;}',
    ' float cy=cos(ay),sy=sin(ay),cx=cos(ax),sx=sin(ax),cz=cos(az),sz=sin(az);',
    ' mat3 Ry=mat3(cy,0.,-sy, 0.,1.,0., sy,0.,cy);',
    ' mat3 Rx=mat3(1.,0.,0., 0.,cx,sx, 0.,-sx,cx);',
    ' mat3 Rz=mat3(cz,sz,0., -sz,cz,0., 0.,0.,1.);',
    ' mat3 Rm=Ry*Rx*Rz;mat3 Ri=mat3(Rm[0][0],Rm[1][0],Rm[2][0],Rm[0][1],Rm[1][1],Rm[2][1],Rm[0][2],Rm[1][2],Rm[2][2]);',
    ' vec3 o=Ri*(ro-C),d=Ri*rd;',
    ' float W=1.78,H=1.95,TH=.26;',
    ' if(uSh.x<0.){',
    ' if(abs(d.z)<1e-4)return vec4(0.);',
    ' for(int k=0;k<14;k++){',
    '  float fk=float(k);float z=TH*.5-fk*(TH/13.);',
    '  float t=(z-o.z)/d.z;if(t<=0.)continue;',
    '  vec3 q=o+d*t;vec2 uv=vec2(q.x/W+.5,.5-q.y/H);',
    '  if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)continue;',
    '  vec4 tx=texture2D(uLogo,uv);if(tx.a<.5)continue;',
    '  tL=t;return vec4(lshade(fk,uv,tx,rd,Rm),1.);',
    ' }',
    ' return vec4(0.);}',
    /* logo pecah jadi 16 kepingan puzzle (4x4): menyebar kiri/kanan/belakang lalu menyatu lagi */
    ' float bestT=1e9;vec3 bestC=vec3(0.);',
    ' for(int i=0;i<16;i++){',
    '  float fi=float(i);float gx=mod(fi,4.),gy=floor(fi/4.);',
    '  vec3 ctr=vec3(((gx+.5)/4.-.5)*W,(.5-(gy+.5)/4.)*H,0.);',
    '  vec2 hh=vec2(hs(vec2(fi,1.7)),hs(vec2(fi,4.1)));float h3=hs(vec2(fi,7.3)),h4=hs(vec2(fi,2.9)),h5=hs(vec2(fi,6.1));',
    '  float p1=clamp((uSh.x-hh.x*.25)/.7,0.,1.);p1=1.-pow(1.-p1,3.);',
    '  float p2=clamp((uSh.x-1.35-hh.y*.35)/.9,0.,1.);p2=p2*p2*(3.-2.*p2);',
    '  float e=p1*(1.-p2);',
    '  vec3 off=e*vec3(((gx-1.5)/1.5*2.4+(hh.y-.5)*1.6)*uSh.y,(1.5-gy)/1.5*.5+(h3-.5)*.8,-(.5+h4*1.6));',
    '  float ang=e*(h5-.5)*6.;float cA=cos(ang),sA=-sin(ang);',
    '  vec3 ax=normalize(vec3(h3-.5,h4-.5,h5-.2)+vec3(.001));',
    '  mat3 Rq=mat3(cA)+sA*mat3(0.,ax.z,-ax.y,-ax.z,0.,ax.x,ax.y,-ax.x,0.)+(1.-cA)*mat3(ax.x*ax,ax.y*ax,ax.z*ax);',
    '  vec3 o2=ctr+Rq*(o-ctr-off),d2=Rq*d;',
    '  if(abs(d2.z)<1e-4)continue;',
    '  float tc=dot(ctr-o2,d2);vec3 dv=o2+d2*tc-ctr;if(dot(dv,dv)>.26)continue;',
    '  for(int k=0;k<14;k++){',
    '   float fk=float(k);float z=TH*.5-fk*(TH/13.);',
    '   float t=(z-o2.z)/d2.z;if(t<=0.||t>=bestT)continue;',
    '   vec3 q=o2+d2*t;vec2 uv=vec2(q.x/W+.5,.5-q.y/H);',
    '   if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)continue;',
    '   if(floor(uv.x*4.)!=gx||floor(uv.y*4.)!=gy)continue;',
    '   vec4 tx=texture2D(uLogo,uv);if(tx.a<.5)continue;',
    '   bestT=t;bestC=lshade(fk,uv,tx,rd,Rm);',
    '  }',
    ' }',
    ' if(bestT<1e8){tL=bestT;return vec4(bestC,1.);}',
    ' return vec4(0.);}',
    'void main(){',
    ' vec2 uv=(gl_FragCoord.xy-.5*uRes)/uRes.y;',
    ' vec3 rd=normalize(uv.x*uCR+uv.y*uCU+uF*uCF);vec3 ro=uCP;',
    ' vec3 col=bg(rd);float tb=1e9;vec3 rdS=normalize(uv.x*uSR+uv.y*uSU+uF*uSF);gSky=bg(rdS);',
    /* batas kotak stik */
    ' vec3 bmin=vec3(-2.6,-.1,-1.3),bmax=vec3(2.6,.95,1.95);',
    ' vec3 inv=1./rd;vec3 t0=(bmin-ro)*inv,t1=(bmax-ro)*inv;vec3 tmn=min(t0,t1),tmx=max(t0,t1);',
    ' float tn=max(max(tmn.x,tmn.y),max(tmn.z,0.)),tf=min(min(tmx.x,tmx.y),tmx.z);',
    ' vec3 C=vec3(0.,1.78+uP*0.+sin(uT*.9)*.05,0.);',
    ' C.y+=3.2*smoothstep(0.,.55,uP)+(1.-uIn)*(-1.3);C+=uKP;',
    ' if(tf>tn&&uSc<.999){',
    '  float t=tn;vec2 h=vec2(1.,0.);bool hit=false;',
    '  for(int i=0;i<80;i++){h=map(ro+rd*t);if(h.x<.0025){hit=true;break;}t+=h.x*.92;if(t>tf)break;}',
    '  if(hit&&t<tb){col=pad(ro+rd*t,rd,h,C);tb=t;}',
    ' }',
    ' float tL=1e9;vec4 lg=vec4(0.);if(uSc<.999)lg=logo(ro,rd,C,tL);',
    ' if(lg.a>.5&&tL<tb){col=lg.rgb;}',
    ' col*=smoothstep(0.,.35,uIn);',
    ' col+=GOLD*.06*exp(-length(uv)*2.2)*uIn;',
    ' col*=1.-.45*smoothstep(.45,1.25,length(uv*vec2(.85,1.)));',
    ' col=mix(col,gSky,uSc);',
    ' if(uSc>.999&&uLA>.001){gSM=1.;float zc=1.7*1.95/uLC.z;vec3 Cs=vec3(uLC.x*zc/1.7,uLC.y*zc/1.7,-zc);vec3 rl=vec3(dot(rdS,uSR),dot(rdS,uSU),-dot(rdS,uSF));float tS=1e9;vec4 l2=logo(vec3(0.),rl,Cs,tS);if(l2.a>.5)col=mix(col,l2.rgb,uLA);}',
    ' col*=uTint;col=col/(1.+col*.28)*1.12;',
    ' col+=(bayer(gl_FragCoord.xy)-.5)*.03;',
    ' gl_FragColor=vec4(col,1.);}'
  ].join('\n');

  function sh(type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { window.__gateErr = gl.getShaderInfoLog(s); return null; }
    return s;
  }
  var vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) { bail(); return; }
  var prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { window.__gateErr = gl.getProgramInfoLog(prog); bail(); return; }
  gl.useProgram(prog);
  var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  var U = {};
  ['uRes', 'uT', 'uIn', 'uP', 'uLogoOn', 'uQ', 'uAS', 'uKP', 'uKR', 'uSh', 'uM', 'uCP', 'uCF', 'uCR', 'uCU', 'uF', 'uLogo', 'uScr', 'uSc', 'uOpen', 'uSF', 'uSR', 'uSU', 'uTint', 'uLC', 'uLR', 'uLA'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });

  function mkTex(unit) {
    var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return t;
  }
  var texLogo = mkTex(0), texScr = mkTex(1);
  gl.uniform1i(U.uLogo, 0); gl.uniform1i(U.uScr, 1);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texLogo);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
  var logoOn = 0;
  var im = new Image();
  im.onload = function () {
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texLogo);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); logoOn = 1; need = true;
  };
  var AM = null, AW = 96, AH = 105;
  im.addEventListener('load', function () {
    try {
      var c = document.createElement('canvas'); c.width = AW; c.height = AH; var x = c.getContext('2d'); x.drawImage(im, 0, 0, AW, AH);
      var d = x.getImageData(0, 0, AW, AH).data, raw = new Uint8Array(AW * AH), i, j, a, b;
      for (i = 0; i < AW * AH; i++) raw[i] = d[i * 4 + 3] > 100 ? 1 : 0;
      AM = new Uint8Array(AW * AH);
      for (j = 0; j < AH; j++) for (i = 0; i < AW; i++) { var on = 0; for (b = -5; b <= 5 && !on; b++) for (a = -5; a <= 5; a++) { var xx = i + a, yy = j + b; if (xx >= 0 && yy >= 0 && xx < AW && yy < AH && raw[yy * AW + xx]) { on = 1; break; } } AM[j * AW + i] = on; }
    } catch (e) { AM = null; }
  });
  im.src = 'assets/img/logo-512.webp';

  /* isi layar stik */
  function drawScreen() {
    var c = document.createElement('canvas'); c.width = 2048; c.height = 1152; var x = c.getContext('2d'); window.__gScr = c;
    var logoImg = null, fontOk = false;
    /* seluruh layar digambar ulang dari nol setiap kali (supaya teks tidak numpuk dobel) */
    function paint() {
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 2048, 1152); x.scale(2, 2);
      var g = x.createRadialGradient(512, 250, 20, 512, 288, 560); g.addColorStop(0, '#2a2112'); g.addColorStop(.55, '#120e08'); g.addColorStop(1, '#050403');
      x.fillStyle = g; x.fillRect(0, 0, 1024, 576);
      x.strokeStyle = 'rgba(232,194,122,.07)'; x.lineWidth = 1;
      for (var i = 0; i < 1024; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 576); x.stroke(); }
      for (var j = 0; j < 576; j += 32) { x.beginPath(); x.moveTo(0, j); x.lineTo(1024, j); x.stroke(); }
      var halo = x.createRadialGradient(512, 175, 10, 512, 175, 250); halo.addColorStop(0, 'rgba(232,194,122,.35)'); halo.addColorStop(1, 'rgba(232,194,122,0)');
      x.fillStyle = halo; x.fillRect(0, 0, 1024, 576);
      if (logoImg) { var w = 200, h = w * logoImg.height / logoImg.width; x.drawImage(logoImg, 512 - w / 2, 175 - h / 2, w, h); }
      x.textAlign = 'center'; x.fillStyle = '#F3EEE4'; x.font = '800 66px Oxanium, Arial, sans-serif';
      x.fillText('GAMING', 512, 372); x.fillStyle = '#E8C27A'; x.fillText('CORNER', 512, 446);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texScr);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); need = true;
    }
    var li = new Image(); li.onload = function () { logoImg = li; paint(); }; li.src = 'assets/img/logo-512.webp';
    paint();
    /* gambar ulang setelah font Oxanium siap (tidak dobel, karena paint() menghapus dulu) */
    /* font Google bisa datang terlambat: gambar ulang beberapa kali + saat font selesai dimuat */
    [600, 1500, 3000, 6000].forEach(function (ms) { setTimeout(function () { try { document.fonts.load('800 66px Oxanium').then(paint, function () {}); } catch (e) {} }, ms); });
    try { if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', paint); } catch (e) {}
    try { if (document.fonts && document.fonts.load) { document.fonts.load('800 66px Oxanium').then(paint, function () {}); if (document.fonts.ready) document.fonts.ready.then(paint); } } catch (e) {}
  }
  drawScreen();

  /* ---------- kamera & waktu ---------- */
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norm(a) { var l = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function sstep(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function ease(x) { x = Math.max(0, Math.min(1, x)); return x * x * x * (x * (x * 6 - 15) + 10); }

  /* dorongan logo: 3 gaya berbeda (kiri, kanan, tengah/belakang), lalu kembali ke posisi awal */
  function dmp(t, k, w) { return Math.exp(-k * t) * Math.sin(w * t); }
  function kickPose(type, t) {
    var asp = S.W / S.H, kx = Math.min(1, 0.5 + asp * 0.5), P = [0, 0, 0], R = [0, 0, 0];
    if (type < 0 || t > 2.6) return [P, R];
    if (type === 3) return [P, R];
    if (type === 0) {            /* kiri: terlempar ke kiri sambil memutar badan, mantul balik pelan */
      var d = dmp(t, 3.4, 6.9) / 0.51;
      P = [-2.0 * kx * d, 0.18 * d, -0.4 * d]; R = [0, 0.95 * d, 0.32 * d];
    } else if (type === 1) {     /* kanan: ayunan bandul, goyang cepat berulang lalu tenang */
      var d2 = dmp(t, 2.6, 11.9) / 0.73, sw = dmp(t, 2.0, 10.0) / 0.62;
      P = [2.0 * kx * d2, 0.26 * Math.abs(Math.sin(10.0 * t)) * Math.exp(-2.6 * t), 0]; R = [0, -0.35 * d2, -0.95 * sw];
    } else {                     /* tengah: ditonjok ke belakang sambil berputar satu putaran penuh, lalu melesat balik */
      var d3 = dmp(t, 3.0, 6.28) / 0.53, u = Math.min(1, t / 1.05), spin = 6.2832 * (1 - Math.pow(1 - u, 3));
      P = [0, 0.1 * d3, -2.9 * d3]; R = [0.7 * d3, spin, 0];
    }
    return [P, R];
  }
  var S = { p: 0, pT: 0, mx: 0, my: 0, mxT: 0, myT: 0, t: 0, intro: 0, q: 0.7, W: 0, H: 0, frozen: false, done: false, dest: 'home', skip: false, dp: 0, kickType: -1, kickT: 9, kickIdx: 0, cam: null };
  var need = true;
  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2), r = cv.getBoundingClientRect();
    var coarse = window.matchMedia && matchMedia('(pointer:coarse)').matches;
    var qual = S.q * (coarse ? 0.8 : 1);
    var w = Math.max(2, Math.round(r.width * dpr * qual)), h = Math.max(2, Math.round(r.height * dpr * qual));
    if (w !== S.W || h !== S.H) { cv.width = w; cv.height = h; S.W = w; S.H = h; gl.viewport(0, 0, w, h); need = true; }
  }
  function draw() {
    resize();
    var asp = S.W / S.H, P = S.p, e = ease(Math.min(P, 1)), scn = P > 1.0005;
    var yaw = S.mx * 3.14159 * (1 - sstep(0, 0.5, e)), pit = 0.52 + (S.my < 0 ? S.my * 0.95 : S.my * 0.78) * (1 - e);
    var D0 = Math.max(8.6, 9.8 / asp);
    var t0 = [0, 1.0, 0.1];
    var p0 = [t0[0] + D0 * Math.sin(yaw) * Math.cos(pit), t0[1] + D0 * Math.sin(pit), t0[2] + D0 * Math.cos(yaw) * Math.cos(pit)];
    var p1 = [0, 0.52 + Math.max(1.95, 1.3 / asp), -0.12 + 0.0001], t1 = [0, 0.52, -0.12];
    var pos = [mix(p0[0], p1[0], e), mix(p0[1], p1[1], e), mix(p0[2], p1[2], e)];
    var tgt = [mix(t0[0], t1[0], e), mix(t0[1], t1[1], e), mix(t0[2], t1[2], e)];
    var up0 = norm([mix(0, 0, e), mix(1, 0, e), mix(0, -1, e)]);
    var fwd = norm(sub(tgt, pos));
    var right = norm(cross(fwd, up0)); var up = cross(right, fwd);
    /* Revisi 200 v2: kamera adegan (ruang galaxy) selalu dihitung; layar terbelah di dalam shader mengikuti scroll */
    var yw = (Math.max(P, 1) - 1) * 0.32 + Math.sin(S.t * 0.12) * 0.06 + S.mx * 0.22, pt = -0.38 + Math.sin(Math.max(P, 1) * 0.7) * 0.08 - S.my * 0.12;
    var sF = norm([Math.sin(yw) * Math.cos(pt), Math.sin(pt), -Math.cos(yw) * Math.cos(pt)]), sR = norm(cross(sF, [0, 1, 0])), sU = cross(sR, sF);
    gl.uniform3f(U.uSF, sF[0], sF[1], sF[2]); gl.uniform3f(U.uSR, sR[0], sR[1], sR[2]); gl.uniform3f(U.uSU, sU[0], sU[1], sU[2]);
    var sc = sstep(0.93, 1.0, P);
    gl.uniform1f(U.uOpen, sstep(0.28, 0.98, Math.min(P, 1)));
    if (scn) { pos = [0, 0, 0]; fwd = sF; right = sR; up = sU; }
    if (window.__gScn) window.__gScn.update(P, S);
    var L3 = (window.__gScn && window.__gScn.logo) || { a: 0, x: 0, y: 0, h: 1, rx: 0, ry: 0 };
    gl.uniform3f(U.uLC, L3.x, L3.y, Math.max(0.02, L3.h)); gl.uniform2f(U.uLR, L3.rx, L3.ry); gl.uniform1f(U.uLA, scn ? L3.a : 0);
    var tnt = scn && window.__gScn ? window.__gScn.tint(P) : [1, 1, 1];
    gl.uniform1f(U.uSc, sc); gl.uniform3f(U.uTint, tnt[0], tnt[1], tnt[2]);
    var kp = kickPose(S.kickType, S.kickT); gl.uniform3f(U.uKP, kp[0][0], kp[0][1], kp[0][2]); gl.uniform3f(U.uKR, kp[1][0], kp[1][1], kp[1][2]);
    gl.uniform2f(U.uSh, S.kickType === 3 ? S.kickT : -1, Math.min(1, 0.45 + (S.W / S.H) * 0.55));
    S.cam = { pos: pos, right: right, up: up, fwd: fwd, asp: asp, kp: kp[0] };
    gl.uniform2f(U.uRes, S.W, S.H); gl.uniform1f(U.uT, S.t); gl.uniform1f(U.uIn, S.intro); gl.uniform1f(U.uP, e);
    gl.uniform1f(U.uAS, Math.max(1, Math.atan(0.889 / 1.7) / Math.atan(asp * 0.5 / 1.7))); gl.uniform1f(U.uLogoOn, logoOn); gl.uniform1f(U.uQ, S.q); gl.uniform2f(U.uM, S.mx, S.my);
    gl.uniform3f(U.uCP, pos[0], pos[1], pos[2]); gl.uniform3f(U.uCF, fwd[0], fwd[1], fwd[2]);
    gl.uniform3f(U.uCR, right[0], right[1], right[2]); gl.uniform3f(U.uCU, up[0], up[1], up[2]); gl.uniform1f(U.uF, 1.7);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    /* tampilan HTML ikut: tombol memudar saat kamera masuk */
    gate.style.setProperty('--gp', e.toFixed(4)); gate.classList.toggle('is-diving', e > 0.02);
  }

  /* ---------- input ---------- */
  function leave() {
    if (S.done) return; S.done = true;
    var act = navigator.userActivation ? navigator.userActivation.hasBeenActive : true;
    var btn = intro.querySelector('.gc-intro__enter');
    if (act && btn) btn.click(); else document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  }
  var anim = null;
  function nS() { return window.__gScn ? window.__gScn.N : 0; }
  function pMax() { return nS() ? nS() + 1.35 : 1; }
  /* Rev 209: scroll terus melewati slide terakhir -> putar balik ke stik PS (layar menutup), bukan masuk Home */
  var rewPh = 0;
  function rewind() { if (S.rew) return; S.rew = true; rewPh = 1; clearTimeout(snapT); rewVeil(1); diveTo(nS() + 1.45, 380, true); }
  function rewVeil(on) { var v = gate.querySelector('.gc-rewveil'); if (!v) { v = document.createElement('div'); v.className = 'gc-rewveil'; v.style.cssText = 'position:absolute;inset:0;background:#06040f;opacity:0;pointer-events:none;z-index:6;transition:opacity .14s linear'; gate.appendChild(v); v.getBoundingClientRect(); } v.style.transition = 'opacity ' + (on ? '.16s' : '.22s') + ' linear'; v.style.opacity = on ? '1' : '0'; }   /* 1) slide terakhir lewat; 2) layar menutup & kamera keluar ke stik */
  function capScroll(np) {
    var N = nS(); if (!N) return np;
    if (np > N + 1.12) { if (S.pT >= N + 0.85) { rewind(); return S.pT; } return N + 1; }
    return np;
  }
  function snapTarget() {   /* sesudah layar terbelah: berhenti tepat di tengah adegan terdekat, mengikuti arah scroll */
    var b = Math.floor(S.pT), f = S.pT - b, t = S.dp >= 0 ? (f > 0.18 ? b + 1 : b) : (f < 0.82 ? b : b + 1);
    return Math.min(S.pT > nS() + 1.25 ? pMax() : t, pMax());
  }
  var snapT = 0;
  function snapSoon(ms) { clearTimeout(snapT); snapT = setTimeout(function () { if (S.pT > 1 && !anim) diveTo(snapTarget(), 520); }, ms); }
  function diveTo(v, ms, out) { var a = S.pT, t0 = performance.now(); anim = { a: a, v: v, t0: t0, ms: ms, out: !!out }; }
  window.addEventListener('wheel', function (ev) { if (!document.body.contains(gate)) return; if (S.rew) { ev.preventDefault(); return; } anim = null; S.dest = 'home'; S.skip = false; S.dp = ev.deltaY; var npw = capScroll(Math.max(0, Math.min(pMax(), S.pT + ev.deltaY * 0.0011 * (S.pT >= 1 ? 1.35 : 1)))); if (S.rew) { ev.preventDefault(); return; } S.pT = npw; snapSoon(170); ev.preventDefault(); }, { passive: false });
  var coarse = !!(window.matchMedia && matchMedia('(pointer:coarse)').matches), lastIn = performance.now(), ty = null;
  window.addEventListener('touchstart', function (ev) { if (!document.body.contains(gate)) { ty = null; return; } var pl = ev.target.closest && ev.target.closest('.gc-pill'); if (pl && !pl.closest('.gc-sc')) return; ty = ev.touches[0].clientY; lastIn = performance.now(); S.mxT = (ev.touches[0].clientX / window.innerWidth) * 2 - 1; S.myT = (ev.touches[0].clientY / window.innerHeight) * 2 - 1; }, { passive: true });
  window.addEventListener('touchmove', function (ev) { if (ty == null) return; if (!document.body.contains(gate)) { ty = null; return; } if (S.rew) { ev.preventDefault(); return; } var y = ev.touches[0].clientY; lastIn = performance.now(); S.mxT = (ev.touches[0].clientX / window.innerWidth) * 2 - 1; S.myT = (y / window.innerHeight) * 2 - 1; anim = null; S.dest = 'home'; S.skip = false; S.dp = ty - y; var npt = capScroll(Math.max(0, Math.min(pMax(), S.pT + (ty - y) * (S.pT >= 1 ? 0.0032 : 0.0026)))); if (S.rew) { ty = y; ev.preventDefault(); return; } S.pT = npt; ty = y; ev.preventDefault(); }, { passive: false });
  window.addEventListener('touchend', function () { ty = null; if (S.rew) return; if (S.pT > 0.35 && S.pT < 1) diveTo(1, 900); else if (S.pT <= 0.35 && S.pT > 0) diveTo(0, 500); else if (S.pT > 1) diveTo(snapTarget(), 520); }, { passive: true });
  window.addEventListener('pointermove', function (ev) { if (ev.pointerType === 'touch') return; lastIn = performance.now(); S.mxT = (ev.target.closest && ev.target.closest('.gc-pill, .gc-gate__scroll')) ? 0 : (ev.clientX / window.innerWidth) * 2 - 1; S.myT = (ev.clientY / window.innerHeight) * 2 - 1; });
  /* klik / tap di badan logo = dorongan (kiri -> kanan -> tengah -> ulang) */
  function hitLogo(cx, cy) {
    var cm = S.cam; if (!cm || !AM) return false;
    var rc = cv.getBoundingClientRect(), uvx = ((cx - rc.left) / rc.width - 0.5) * cm.asp, uvy = 0.5 - (cy - rc.top) / rc.height;
    var rd = [uvx * cm.right[0] + uvy * cm.up[0] + 1.7 * cm.fwd[0], uvx * cm.right[1] + uvy * cm.up[1] + 1.7 * cm.fwd[1], uvx * cm.right[2] + uvy * cm.up[2] + 1.7 * cm.fwd[2]];
    var zc = cm.kp[2]; if (Math.abs(rd[2]) < 1e-5) return false;
    var t = (zc - cm.pos[2]) / rd[2]; if (t <= 0) return false;
    var hx = cm.pos[0] + rd[0] * t - cm.kp[0], hy = cm.pos[1] + rd[1] * t - (1.78 + Math.sin(S.t * 0.9) * 0.05 + cm.kp[1]);
    var u = hx / 1.78 + 0.5, v = 0.5 - hy / 1.95; if (cm.pos[2] < zc) u = 1 - u;   /* kamera di belakang: logo terlihat terbalik kiri-kanan */ if (u < 0 || u > 1 || v < 0 || v > 1) return false;
    return AM[Math.min(AH - 1, Math.floor(v * AH)) * AW + Math.min(AW - 1, Math.floor(u * AW))] === 1;
  }
  var pd = null;
  window.addEventListener('pointerdown', function (ev) { if (ev.target.closest && ev.target.closest('.gc-pill, .gc-gate__scroll')) { pd = null; return; } pd = { x: ev.clientX, y: ev.clientY, t: performance.now() }; });
  window.addEventListener('pointerup', function (ev) {
    if (!pd || S.done || S.p > 0.04 || anim || S.dest === 'shop') { pd = null; return; }
    var moved = Math.hypot(ev.clientX - pd.x, ev.clientY - pd.y), dtp = performance.now() - pd.t; pd = null;
    if (moved > 10 || dtp > 600) return;
    if (S.kickType >= 0 && (S.kickT < 0.6 || S.kickType === 3)) return;
    if (hitLogo(ev.clientX, ev.clientY)) { S.kickType = S.kickIdx % 4; S.kickIdx++; S.kickT = 0; }
  });
  /* HP: logo ikut miring saat jari menyentuh / HP dimiringkan (Android); kalau tidak ada gerakan, logo bergoyang pelan sendiri */
  window.addEventListener('deviceorientation', function (ev) { if (!coarse || ev.gamma == null || ev.beta == null) return; lastIn = performance.now(); S.mxT = Math.max(-1, Math.min(1, ev.gamma / 50)); S.myT = Math.max(-1, Math.min(1, (ev.beta - 50) / 25)); });
  var homeBtn = gate.querySelector('[data-gate="home"]'), shopBtn = gate.querySelector('[data-gate="shop"]');
  if (homeBtn) homeBtn.addEventListener('click', function () { S.dest = 'home'; S.skip = true; diveTo(1, 1800); });
  if (shopBtn) shopBtn.addEventListener('click', function () { S.dest = 'shop'; diveTo(1, 1800); });   /* Shop: animasi masuk layar stik sama seperti Home, lalu membuka halaman Shop */
  var cue = gate.querySelector('.gc-gate__scroll'); if (cue) cue.addEventListener('click', function () { S.skip = false; if (nS()) diveTo(2, 2600); else diveTo(1, 1700); });

  /* ---------- loop ---------- */
  var last = performance.now(), slow = 0, fast = 0, started = performance.now();
  function frame(now) {
    if (S.frozen) return;
    if (!document.body.contains(gate)) { return; }
    var dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (S.kickType >= 0) { S.kickT += dt * 0.6; if (S.kickT > 2.6) S.kickType = -1; }
    S.t += dt; S.intro = Math.min(1, (now - started) / 2200);
    if (anim) { var k = Math.min(1, (now - anim.t0) / anim.ms); S.pT = mix(anim.a, anim.v, anim.out ? 1 - Math.pow(1 - k, 2.2) : k * k * (3 - 2 * k)); if (k >= 1) anim = null; }
    if (S.rew && !anim) { if (rewPh === 1) { rewPh = 2; S.p = 1; S.pT = 1; rewVeil(0); diveTo(0, 1250, true); } else { rewPh = 0; S.rew = false; } }
    if (coarse && now - lastIn > 1500 && !anim) { S.mxT = 0.3 * Math.sin(S.t * 0.5); S.myT = 0.28 * Math.sin(S.t * 0.5 + 1); }
    if (S.rew) S.p = S.pT; else S.p += (S.pT - S.p) * Math.min(1, dt * 7);
    S.mx += (S.mxT - S.mx) * Math.min(1, dt * 3); S.my += (S.myT - S.my) * Math.min(1, dt * 3);
    draw();
    /* kualitas otomatis */
    if (dt > 0.034) { slow++; fast = 0; } else { fast++; if (slow > 0 && fast > 30) slow--; }
    if (slow > 24 && S.q > 0.36) { S.q = Math.max(0.36, S.q * 0.82); slow = 0; }
    if (S.p > 0.985 && S.dest === 'shop' && !S.done) { S.done = true; var sb = intro.querySelector('.gc-intro__shopbtn'); if (sb) sb.click(); else window.location.href = 'shop.html'; }
    var LV = nS() ? nS() + 1.5 : 0.985;
    var want = nS() ? (S.skip ? S.p > 0.985 : S.p > LV) : S.p > 0.985;
    if (want && !S.fading && S.dest !== 'shop') { S.fading = true; intro.style.transition = 'opacity .6s ease'; intro.style.opacity = '0'; setTimeout(function () { if (S.skip || !nS() ? S.p > 0.95 : S.p > LV - 0.1) leave(); else S.fading = false; }, 620); }
    if (S.fading && !S.done && (S.skip || !nS() ? S.p < 0.9 : S.p < LV - 0.3)) { S.fading = false; intro.style.opacity = '1'; }
    requestAnimationFrame(frame);
  }
  intro.classList.add('gc-intro--3d');
  window.__gate = {
    S: S,
    render: function (p, mx, my, t, intro01, q, kt, ktime) { S.frozen = true; S.kickType = kt == null ? -1 : kt; S.kickT = ktime || 0; S.p = p; S.pT = p; S.mx = mx || 0; S.my = my || 0; S.t = t || 0; S.intro = intro01 == null ? 1 : intro01; if (q) S.q = q; draw(); },
    enterHome: function (cb) { if (S.fading || S.done) return; S.skip = true; S.fading = true; intro.style.transition = 'opacity .6s ease'; intro.style.opacity = '0'; setTimeout(function () { leave(); if (cb) cb(); }, 620); },
    err: function () { return window.__gateErr || null; }
  };
  requestAnimationFrame(frame);
})();
