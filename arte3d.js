// Arbolito 3D (Three.js r149)
const hay3d = (() => { try { return !!window.THREE && !!document.createElement('canvas').getContext('webgl') } catch { return false } })();
// Distancia inicial de cámara para todos los modelos 3D.
// 1.00 = encuadre actual; 1.08 = 8 % más alejado; 1.12 = 12 % más alejado.
// El zoom manual sigue disponible y no se limita por este valor.
const ZOOM_INICIAL = 1.08;
const pieza = (padre, geo, color, x=0, y=0, z=0, extra) => {
  const m = new THREE.Mesh(geo, new THREE.MeshPhongMaterial({color, shininess:45, specular:0x333333, ...extra}));
  m.position.set(x,y,z); m.castShadow = m.receiveShadow = true; padre.add(m); return m;
};
const esfera = r => new THREE.SphereGeometry(r, 16, 12);
const cil = (a,b,h,n=40,abierto=false) => new THREE.CylinderGeometry(a,b,h,n,1,abierto);
const cubo = (x,y,z) => new THREE.BoxGeometry(x,y,z);
function extruir(tipo, s, prof) {
  const f = new THREE.Shape();
  if (tipo === 'corazón') { f.moveTo(0,-1); f.bezierCurveTo(-1.5,0,-1,1.25,0,.45); f.bezierCurveTo(1,1.25,1.5,0,0,-1) }
  else if (tipo === 'rombo') { f.moveTo(0,1.2); f.lineTo(.78,0); f.lineTo(0,-1.2); f.lineTo(-.78,0); f.closePath() }
  else if (tipo === 'redonda') { f.moveTo(1,0); f.absarc(0,0,1,0,Math.PI*2,false); f.closePath() }
  else { for (let i = 0; i < 10; i++) { const a = Math.PI/2 + i*Math.PI/5, r = i%2 ? .5 : 1; f[i ? 'lineTo' : 'moveTo'](Math.cos(a)*r, Math.sin(a)*r) } f.closePath() }
  const g = new THREE.ExtrudeGeometry(f, {depth:prof/s, bevelSize:.08, bevelThickness:.08, bevelSegments:3});
  g.center(); g.scale(s,s,s); return g;
}
function lazo3d(padre, color, y, s, colas = .18) {
  const g = new THREE.Group(); g.position.y = y; g.scale.setScalar(s); padre.add(g);
  for (const d of [-1,1]) {
    const aro = pieza(g, new THREE.TorusGeometry(.085,.024,10,28), color, d*.092, .035); aro.scale.set(1.2,.68,1.4); aro.rotation.z = d*.38;
    pieza(g, cubo(.036,colas,.014), color, d*.055, -colas/2, .03).rotation.z = d*.5;
  }
  pieza(g, esfera(.033), color);
  return g;
}
function redondeada(w,h,r) {
  const f = new THREE.Shape(), x = w/2-r, P = Math.PI/2;
  [[x,x],[-x,x],[-x,-x],[x,-x]].forEach(([a,b],k) => f.absarc(a,b,r,k*P,(k+1)*P));
  const g = new THREE.ExtrudeGeometry(f, {depth:h-.04, bevelSize:.02, bevelOffset:-.02, bevelThickness:.02, bevelSegments:3, curveSegments:8});
  g.rotateX(-P); g.center(); return g;
}
const texturas = {};
function papel(color, tipo) {
  if (tipo === 'liso') return null;
  return texturas[color+tipo] ||= (() => {
    const c = document.createElement('canvas'); c.width = c.height = 96;
    const x = c.getContext('2d'); x.fillStyle = color; x.fillRect(0,0,96,96);
    x.fillStyle = x.strokeStyle = '#ffffffc8'; x.lineWidth = 5; x.font = '25px serif'; x.textAlign = 'center';
    if (tipo === 'rayas') {
      for (let k=-96;k<192;k+=30) { x.beginPath(); x.moveTo(k,0); x.lineTo(k+96,96); x.stroke() }
    } else if (['lunares','puntitos'].includes(tipo)) {
      for (const [a,b] of [[22,22],[70,22],[22,70],[70,70]]) { x.beginPath(); x.arc(a,b,5,0,Math.PI*2); x.fill() }
    } else if (tipo === 'estrellas') {
      for (const [a,b] of [[24,25],[72,25],[48,72]]) { x.save(); x.translate(a,b); x.beginPath(); for(let i=0;i<10;i++){const r=i%2?5:12,ang=-Math.PI/2+i*Math.PI/5;x[i?'lineTo':'moveTo'](Math.cos(ang)*r,Math.sin(ang)*r)} x.closePath(); x.fill(); x.restore() }
    } else {
      for (const [a,b] of [[24,28],[72,28],[48,76]]) x.fillText('♥',a,b+8);
    }
    const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(4,4); return tex;
  })();
}
function regalo3d(estilo, i = 0) {
  const e = elegir(ARTE['12'].regalo, estilo), g = new THREE.Group(), tapa = new THREE.Group();
  if (!estilo?.papel) e.papel = ['liso','lunares','rayas','liso','corazones'][i%5];
  const c = PAL[e.color], claro = '#' + new THREE.Color(c).lerp(new THREE.Color('#fff'), .22).getHexString(), corazon = e.forma === 'corazón';
  const [w,h] = e.forma === 'campana' ? [.27,.45] : e.forma === 'bola' ? [.41,.25] : [.36,.27];
  const plano = (s,p) => { const x = extruir('corazón', s, p), uv = x.attributes.uv; x.rotateX(-Math.PI/2); for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k)*s, uv.getY(k)*s); return x };
  const piel = (padre, geo, base, y) => { const map = papel(base, e.papel); pieza(padre, geo, map ? '#ffffff' : base, 0, y, 0, map ? {map} : {}) };
  piel(g, corazon ? plano(.21,.21) : redondeada(w, h, e.forma === 'bola' ? w/2-.001 : .045), c, h/2);
  tapa.position.y = h; g.add(tapa);
  piel(tapa, corazon ? plano(.226,.045) : redondeada(w+.035, .075, e.forma === 'bola' ? w/2+.016 : .045), claro, .02);
  {
    const lc = PAL[e.lazo] || PAL.dorado, a = corazon ? .37 : w;
    pieza(g, cubo(.042,h,a+.008), lc, 0, h/2); pieza(tapa, cubo(.042,.084,a+.042), lc, 0, .02);
    if (!corazon) { pieza(g, cubo(w+.008,h,.042), lc, 0, h/2); pieza(tapa, cubo(w+.042,.082,.042), lc, 0, .02) }
    lazo3d(tapa, lc, .085, .95, .12).rotation.x = -.7;
  }
  tapa.userData.y = h;
  const carta = pieza(g, cubo(.27,.18,.012), '#fffaf3', 0, h*.5);
  pieza(carta, esfera(.022), '#a96b73', 0, 0, .008); carta.visible = false; carta.userData.y = h*.5;
  Object.assign(g.userData, {alto: h+.06, tapa, carta});
  return g;
}
const CAPAS = [[1.4,.55],[1.17,1.05],[.94,1.54],[.71,2.02],[.48,2.48]];
const PERFIL = [[0,.14],[.82,0],[.98,.03],[1,.1],[.9,.22],[.66,.36],[.4,.52],[.22,.68],[.02,.84]];
const radioEn = y => Math.max(...CAPAS.map(([R,b]) => {
  for (let k = 2; k < PERFIL.length; k++) { const [a0,y0] = PERFIL[k-1], [a1,y1] = PERFIL[k], h = y-b; if (h >= y0 && h <= y1) return R*(a0+(a1-a0)*(h-y0)/(y1-y0)) }
  return 0;
}));
function baseCircular3d(padre, escala = 1, topY = .17) {
  const g = new THREE.Group();
  pieza(g, cil(2.5,2.5,.1,120), '#fcecea', 0, .12);
  pieza(g, cil(2.34,2.4,.18,90), '#e3b7bb', 0, -.02);
  pieza(g, new THREE.TorusGeometry(2.39,.03,8,120), '#fff6ef', 0, 0).rotation.x = Math.PI/2;
  g.scale.setScalar(escala);
  g.position.y = topY - .17 * escala;
  padre.add(g);
  return g;
}
function arbol3d(mundo, diseno, luces, conBase = true) {
  const d = elegir(ARTE['12'].obj, diseno), tono = new THREE.Color(PAL[d.color]), blanco = new THREE.Color('#fff');
  const oro = '#dcc08a', crema = '#fff6ef', rosa = '#d98a98', detalle = d.color === 'rosa' ? crema : rosa;
  const brillo = {shininess:100, specular:0x999999}, cuenta = esfera(.032), TAU = Math.PI*2;
  // Base circular unificada (oculta en el menú de personalización)
  if (conBase) baseCircular3d(mundo, 1, .17);
  pieza(mundo, cil(.17,.23,.55), '#b28d80', 0, .45);
  CAPAS.forEach(([R,base], i) => {
    const n = 12-i, S = 144, L = PERFIL.length;
    const borde = (a,y) => Math.pow(Math.abs(Math.sin(a*n/2)), .55) * Math.max(0, 1-y/.4);
    const geo = new THREE.LatheGeometry(PERFIL.map(([a,b]) => new THREE.Vector2(a*R,b)), S), p = geo.attributes.position;
    for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), o = borde(Math.atan2(z,x), y)*Math.hypot(x,z)/R; p.setXYZ(k, x*(1+.1*o), y-.09*o, z*(1+.1*o)) }
    geo.computeVertexNormals();
    const nr = geo.attributes.normal; // une la costura para que no se marque
    for (let j = 0; j < L; j++) { const u = S*L+j, m = ['getX','getY','getZ'].map(f => (nr[f](j)+nr[f](u))/2); nr.setXYZ(j,...m); nr.setXYZ(u,...m) }
    pieza(mundo, geo, tono.clone().lerp(blanco, .06+i*.07), 0, base, 0, {side:THREE.DoubleSide, shininess:18, specular:0x1a1a1a});
    const encaje = Array.from({length:144}, (_,k) => { const a = k/144*TAU, o = borde(a,.06), r = R*(1+.1*o)*1.005; return new THREE.Vector3(Math.cos(a)*r, base+.06-.09*o, Math.sin(a)*r) });
    pieza(mundo, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(encaje,true), 220, .018, 6, true), crema);
    for (let j = 0; j < n; j++) { const a = Math.PI*(2*j+1)/n; pieza(mundo, cuenta, crema, Math.cos(a)*R*1.1, base-.07, Math.sin(a)*R*1.1, brillo) }
    // Moños o corazones unidos por guirnaldas en caída
    const m = 7-i, alto = base+.3;
    for (let q = 0; q < m; q++) {
      const a = (q+i*.5)/m*TAU, r = radioEn(alto)+.045, x = Math.cos(a)*r, z = Math.sin(a)*r;
      if (i%2 === 0) { const l = lazo3d(mundo, detalle, 0, .85, .2); l.position.set(x,alto,z); l.rotation.order = 'YXZ'; l.rotation.set(-.5, Math.PI/2-a, 0) }
      else pieza(mundo, extruir('corazón',.09,.05), detalle, x, alto-.05, z, brillo).rotation.y = Math.PI/2-a;
      if (d.luces !== 'ninguna') for (let s = 1; s < 9; s++) {
        const t = a + s/9*TAU/m, y = alto - .16*Math.sin(Math.PI*s/9), rr = radioEn(y)+.035, perla = d.luces === 'perlas';
        const col = perla ? crema : d.luces === 'doradas' ? '#ffe0a0' : d.luces === 'arcoiris' ? [PAL.coral,PAL.turquesa,PAL.durazno,PAL.ciruela,PAL.petalo][(s+q)%5] : [PAL.rosa,PAL.cielo,PAL.dorado,PAL.lila,PAL.menta][(s+q)%5];
        const b = pieza(mundo, cuenta, col, Math.cos(t)*rr, y, Math.sin(t)*rr, perla ? brillo : {emissive:col, emissiveIntensity:.45});
        if (!perla) luces.push(b);
      }
    }
  });
  const punta = new THREE.Group(); punta.position.y = 3.45; mundo.add(punta);
  if (d.punta === 'moño') for (const g of [0, Math.PI/2]) lazo3d(punta, rosa, .02, g ? 2 : 2.4, .26).rotation.y = g;
  else if (d.punta === 'estrella' || d.punta === 'corazón' || d.punta === 'rombo') {
    pieza(punta, extruir(d.punta,.24,.17), d.punta === 'corazón' ? rosa : oro, 0, .1, 0, brillo);
  } else {
    pieza(punta, esfera(.23), crema, 0, .1);
    for (const s of [-1,1]) {
      pieza(punta, new THREE.ConeGeometry(.09,.17,16), crema, s*.14, .31).rotation.z = -s*.45;
      pieza(punta, esfera(.028), '#4b3a3d', s*.08, .13, .215); pieza(punta, esfera(.035), '#efb3bb', s*.14, .06, .178).scale.z = .4;
    }
    pieza(punta, esfera(.02), rosa, 0, .07, .232);
    lazo3d(punta, rosa, .29, .8, .06).position.set(.13,.29,.1);
  }
  return punta;
}
function placaVertical(w,h,r,prof=.025) {
  const f = new THREE.Shape(), x = w/2-r, y = h/2-r;
  f.moveTo(-x,-h/2); f.lineTo(x,-h/2); f.absarc(x,-y,r,-Math.PI/2,0);
  f.lineTo(w/2,y); f.absarc(x,y,r,0,Math.PI/2);
  f.lineTo(-x,h/2); f.absarc(-x,y,r,Math.PI/2,Math.PI);
  f.lineTo(-w/2,-y); f.absarc(-x,-y,r,Math.PI,Math.PI*1.5);
  const g = new THREE.ExtrudeGeometry(f,{depth:prof,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:2,curveSegments:10});
  g.translate(0,0,-prof/2); return g;
}
function iconoEtiqueta(mundo, tipo, z) {
  const oro='#d9ad50', rosa='#d985a1', azul='#68a9d6', crema='#fffaf3';
  if (tipo === 'carta') {
    pieza(mundo,placaVertical(.25,.18,.035,.02),'#f2aabd',0,-.015,z);
    pieza(mundo,cubo(.014,.14,.012),crema,-.065,-.015,z+.02).rotation.z=-.78;
    pieza(mundo,cubo(.014,.14,.012),crema,.065,-.015,z+.02).rotation.z=.78;
    pieza(mundo,extruir('corazón',.055,.018),'#fff8f4',0,-.005,z+.035,{shininess:130,specular:0xffffff});
  } else if (tipo === 'luna') {
    const f=new THREE.Shape();f.moveTo(.08,.16);f.bezierCurveTo(-.18,.17,-.2,-.15,.05,-.17);f.bezierCurveTo(-.01,-.08,-.01,.08,.08,.16);
    pieza(mundo,new THREE.ExtrudeGeometry(f,{depth:.035,bevelEnabled:true,bevelSize:.012,bevelThickness:.01,bevelSegments:2}),azul,0,0,z,{shininess:145,specular:0xffffff});
    pieza(mundo,esfera(.018),'#fff5c8',-.035,.065,z+.035);
  } else if (tipo === 'flor') {
    for(let i=0;i<5;i++){const a=i*Math.PI*2/5;pieza(mundo,esfera(.052),'#ee9db8',Math.cos(a)*.085,Math.sin(a)*.085,z,{shininess:125,specular:0xffffff})}
    pieza(mundo,esfera(.045),'#f2c96b',0,0,z+.02,{shininess:145,specular:0xffffff});
  } else if (tipo === 'gatito') {
    pieza(mundo,placaVertical(.22,.19,.055,.018),'#b6a0df',0,-.005,z);
    for(const x of [-.07,.07]) pieza(mundo,new THREE.ConeGeometry(.05,.1,16),'#b6a0df',x,.09,z).rotation.z=x<0?-.25:.25;
    for(const x of [-.045,.045]) pieza(mundo,esfera(.012),'#51434e',x,.005,z+.027);
    pieza(mundo,extruir('corazón',.022,.01),'#d985a1',0,-.045,z+.03);
  } else {
    pieza(mundo,extruir('estrella',.14,.04),oro,0,0,z,{shininess:150,specular:0xffffff,emissive:'#9a6d29',emissiveIntensity:.16});
    for(const [x,y] of [[-.2,.14],[.2,-.12]]) pieza(mundo,esfera(.022),'#f3c7d4',x,y,z+.025,{emissive:'#f3c7d4',emissiveIntensity:.25});
  }
}

function frasco3d(mundo, diseno, conBase = true) {
  const d = elegir(ARTE['01'].obj,diseno);
  const paletaVidrio = ARTE['01'].obj[0][2], paletaTapa = ARTE['01'].obj[1][2];
  const vidrio = paletaVidrio[d.vidrio] || PAL[d.vidrio];
  const tapaColor = paletaTapa[d.tapa] || PAL[d.tapa];
  const perfil = [[0,.07],[.48,.07],[.62,.11],[.72,.22],[.76,.36],[.76,1.42],[.73,1.57],[.59,1.75],[.56,1.88],[.56,1.96]];
  const geo = new THREE.LatheGeometry(perfil.map(([r,y])=>new THREE.Vector2(r,y)),112);
  const cristal = pieza(mundo,geo,vidrio,0,0,0,{transparent:true,opacity:.34,depthWrite:false,side:THREE.DoubleSide,shininess:175,specular:0xffffff});
  cristal.renderOrder = 5;

  // Fondo de cristal más grueso y anillos finos que dan acabado de vidrio moldeado.
  pieza(mundo,cil(.57,.57,.075,72),'#d7e8e7',0,.105,0,{shininess:145,specular:0xffffff});
  pieza(mundo,new THREE.TorusGeometry(.57,.029,10,88),'#fffaf3',0,.16,0).rotation.x=Math.PI/2;
  pieza(mundo,new THREE.TorusGeometry(.565,.014,8,88),vidrio,0,.205,0,{transparent:true,opacity:.72}).rotation.x=Math.PI/2;
  pieza(mundo,new THREE.TorusGeometry(.575,.012,8,88),vidrio,0,1.82,0,{transparent:true,opacity:.82}).rotation.x=Math.PI/2;

  // La lectura del cristal se apoya en el material y los bordes moldeados;
  // evitamos líneas y puntos blancos superpuestos sobre la pared.

  const temaEtiqueta = {carta:'#e9a4b8', luna:'#8fc5e5', flor:'#eea0b8', brillos:'#e8bd68', gatito:'#b6a0df'}[d.etiqueta] || '#d9ad75';
  // La cuerda adopta una tonalidad coordinada con cada diseño de etiqueta.
  const tonosCuerda = {
    carta:{base:'#c98296', claro:'#f1c3cf', oscuro:'#89586a'},
    luna:{base:'#78a6cc', claro:'#c3deef', oscuro:'#4e7395'},
    flor:{base:'#cf789a', claro:'#f2bfd1', oscuro:'#8f526e'},
    brillos:{base:'#b48a43', claro:'#ead39a', oscuro:'#765b30'},
    gatito:{base:'#927cbb', claro:'#d2c3ed', oscuro:'#655184'}
  };
  const cuerdaColor = tonosCuerda[d.etiqueta] || tonosCuerda.brillos;
  // La etiqueta cuelga algo más baja y ladeada, como si el peso la hiciera girar.
  const etiqueta = new THREE.Group();
  etiqueta.position.set(.88,1.06,.4); etiqueta.rotation.y=.29; etiqueta.rotation.z=-.12; etiqueta.rotation.x=.045; mundo.add(etiqueta);
  pieza(etiqueta,placaVertical(.44,.57,.105,.04),temaEtiqueta,0,0,0,{shininess:105,specular:0xffffff});
  pieza(etiqueta,placaVertical(.39,.52,.085,.035),'#fff8ed',0,0,.035,{shininess:115,specular:0xffffff});
  pieza(etiqueta,cubo(.23,.012,.012),new THREE.Color(temaEtiqueta).lerp(new THREE.Color('#fff'),.3),0,.19,.058);
  pieza(etiqueta,cubo(.23,.012,.012),new THREE.Color(temaEtiqueta).lerp(new THREE.Color('#fff'),.3),0,-.19,.058);
  iconoEtiqueta(etiqueta,d.etiqueta,.075);
  // Ojillo en el extremo superior: punto real de unión de la cuerda.
  pieza(etiqueta,new THREE.TorusGeometry(.034,.008,8,24),cuerdaColor.oscuro,0,.265,.052,{shininess:85,specular:0x665544});
  pieza(etiqueta,esfera(.012),cuerdaColor.claro,0,.265,.052);

  // Tapa independiente para que pueda abrirse al seleccionar una estrellita.
  const t = new THREE.Group(); t.position.y=1.94; mundo.add(t);
  const claro = new THREE.Color(tapaColor).lerp(new THREE.Color('#fff'),.3), brillo = {shininess:120,specular:0xffffff}, crema = '#fff4e6';
  pieza(t,cil(.6,.6,.17,72),tapaColor,0,.065,0,brillo);
  pieza(t,cil(.5,.58,.055,72),claro,0,.177,0,brillo);
  for (const y of [-.015,.148]) pieza(t,new THREE.TorusGeometry(.592,.021,10,88),crema,0,y,0,brillo).rotation.x=Math.PI/2;
  for (let n=0;n<30;n++) { const a=n*Math.PI/15; pieza(t,esfera(.022),crema,Math.cos(a)*.607,.066,Math.sin(a)*.607,brillo) }
  pieza(t,cil(.05,.075,.06,32),claro,0,.23,0,brillo);
  pieza(t,esfera(.085),crema,0,.31,0,brillo);

  // Cordel atado al cuello con un moñito: la etiqueta cuelga por fuera del hombro.
  const mate = {shininess:8,specular:0x222222}, phi = .62;
  const polar = (r,a,y) => new THREE.Vector3(Math.cos(a)*r, y, Math.sin(a)*r);
  for (const y of [1.838,1.874]) pieza(mundo,new THREE.TorusGeometry(.587,.017,10,120),cuerdaColor.base,0,y,0,mate).rotation.x=Math.PI/2;
  const nudo = polar(.605,phi,1.856);
  const mono = lazo3d(mundo,cuerdaColor.base,0,.72,.19); mono.position.copy(polar(.622,phi,1.856)); mono.rotation.y = Math.PI/2-phi;
  etiqueta.updateMatrix();
  const ojillo = new THREE.Vector3(0,.265,.052).applyMatrix4(etiqueta.matrix);
  for (const lado of [-1,1]) {
    const curva = new THREE.CatmullRomCurve3([nudo, polar(.7,.58+lado*.04,1.8), polar(.84,.53+lado*.065,1.68), polar(.95,.48+lado*.045,1.53), ojillo], false, 'centripetal');
    pieza(mundo,new THREE.TubeGeometry(curva,64,.011,8,false),lado>0 ? cuerdaColor.base : cuerdaColor.oscuro,0,0,0,mate);
  }

  // Misma base circular que los demás modelos, escalada a la proporción del frasco
  if (conBase) baseCircular3d(mundo, .46, .07);
  return t;
}
const estampas = {};
function estampa(color, tipo) {
  if (tipo === 'liso') return null;
  return estampas[color+tipo] ||= (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'), k = new THREE.Color(color), claro = k.r*.3+k.g*.59+k.b*.11 > .66;
    x.fillStyle = color; x.fillRect(0,0,128,128); x.fillStyle = x.strokeStyle = claro ? '#8a5a6a' : '#fbf5ee';
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '62px serif';
    if (tipo === 'rayas') { x.lineWidth = 22; for (let n=-128;n<=256;n+=64) { x.beginPath(); x.moveTo(n,0); x.lineTo(n+128,128); x.stroke() } }
    else for (const [a,b] of [[32,32],[96,96]]) {
      if (tipo === 'puntitos') { x.beginPath(); x.arc(a,b,19,0,7); x.fill() } else x.fillText(tipo === 'estrellas' ? '★' : '♥', a, b);
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.7,1.7); return t;
  })();
}
function estrella3d(estilo, i=0) {
  const e=elegir(ARTE['01'].regalo,estilo), g=new THREE.Group();
  const c=ARTE['01'].regalo[1][2][e.color], brillo=ARTE['01'].regalo[3][2][e.brillo];
  const oscuro=new THREE.Color(c).multiplyScalar(.6), mapa=estampa(c,e.estampado);
  const luz={emissive:brillo, specular:0x000000};
  // Aura del color del brillo alrededor de toda la figura
  pieza(g,extruir(e.forma,.255,.02),'#000000',0,0,-.05,{...luz,transparent:true,opacity:.5,depthWrite:false});
  pieza(g,extruir(e.forma,.205,.065),oscuro,0,0,-.018);
  const base=pieza(g,extruir(e.forma,.19,.06),mapa?'#ffffff':c,0,0,.012,{map:mapa,shininess:60,specular:0x222222,emissive:mapa?'#222222':new THREE.Color(c).multiplyScalar(.15)});
  base.rotation.z=(i%5)*.08;
  for(const [x,y,s] of [[-.16,.15,.085],[.18,-.1,.065],[.13,.19,.04]]) pieza(g,extruir('rombo',s,.012),'#000000',x,y,.09,luz);
  return g;
}

// ---- Caja de bombones ----
const ALTO = {cuadrado:.2, corazón:.15, redondo:.36, kiss:.37};
function bombon3d(estilo) {
  const e=elegir(ARTE['02'].regalo,estilo), g=new THREE.Group(), o=ARTE['02'].regalo;
  const c=o[1][2][e.color], ch=o[3][2][e.chispas], h=ALTO[e.forma], brillo={shininess:90,specular:0x555555};
  if (e.forma==='cuadrado') pieza(g,redondeada(.42,h,.11),c,0,h/2,0,brillo);
  else if (e.forma==='corazón') { const x=extruir('corazón',.18,h); x.rotateX(-Math.PI/2); pieza(g,x,c,0,h/2,0,brillo) }
  else if (e.forma==='redondo') pieza(g,esfera(.22),c,0,h/2,0,brillo).scale.y=h/.44;
  else pieza(g,new THREE.LatheGeometry([[0,0],[.23,0],[.245,.04],[.2,.13],[.11,.21],[.05,.28],[.018,.35],[0,.37]].map(([a,b])=>new THREE.Vector2(a,b)),32),c,0,0,0,brillo);
  // Altura de la superficie a una distancia r del centro
  const sup = r => e.forma==='redondo' ? h/2+h/2*Math.sqrt(Math.max(0,1-(r/.22)**2)) : e.forma==='kiss' ? Math.max(.08,.36-r*1.5) : h;
  for (let k=0;k<16;k++) {
    const a=k*2.4, r=.07+.09*Math.sqrt(k/16), m=pieza(g,cubo(.045,.016,.016),ch,Math.cos(a)*r,sup(r)+.008,Math.sin(a)*r,{emissive:ch,emissiveIntensity:.3});
    m.rotation.y=k*1.7;
  }
  const y=sup(0);
  if (e.adorno==='hilos') {
    const pts=Array.from({length:7},(_,k)=>{const x=-.15+k*.05, z=k%2?.09:-.09; return new THREE.Vector3(x,sup(Math.hypot(x,z))+.02,z)});
    pieza(g,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),48,.016,6),e.color==='blanco'?'#5a3022':'#fff2dc');
  } else if (e.adorno==='cereza') { pieza(g,esfera(.072),'#d3132f',0,y+.055,0,{shininess:140,specular:0xffffff}); pieza(g,cil(.007,.007,.11,6),'#4e7a32',.025,y+.16,0).rotation.z=-.5 }
  else if (e.adorno==='almendra') pieza(g,esfera(.095),'#dba566',0,y+.025,0).scale.set(1,.42,.62);
  else if (e.adorno==='flor') { for(let k=0;k<5;k++){const a=k*1.257; pieza(g,esfera(.045),'#ffd0e0',Math.cos(a)*.055,y+.025,Math.sin(a)*.055).scale.y=.5} pieza(g,esfera(.032),'#f4bf3c',0,y+.04,0) }
  const carta=pieza(g,cubo(.27,.18,.012),'#fffaf3',0,h); pieza(carta,esfera(.022),'#a96b73',0,0,.008);
  carta.visible=false; carta.userData.y=h;
  Object.assign(g.userData,{alto:h,carta});
  return g;
}
// Recorta el contorno a una franja, para que la cinta siga exactamente la forma
function franja(pts, eje, w) {
  return [1,-1].reduce((p,s) => p.flatMap((a,i) => {
    const b=p[(i+1)%p.length], fa=s*a[eje]-w, fb=s*b[eje]-w, sale=fa<=0?[a]:[];
    if ((fa<=0)!==(fb<=0)) { const t=fa/(fa-fb); sale.push([a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t]) }
    return sale;
  }), pts);
}
const K_CAJA = 1.12, Y_CAJA = .17 + .022 * K_CAJA;
function caja3d(mundo, diseno, conBase = true) {
  const d=elegir(ARTE['02'].obj,diseno), o=ARTE['02'].obj;
  const color=o[1][2][d.color], cinta=o[2][2][d.lazo];
  const pts=contorno(d.forma), oro='#cdb07a', interior='#f8eee7';
  const ruta=(p,escala)=>{
    const r=new THREE.Shape();
    const puntos=p.map(([x,z])=>new THREE.Vector2(x*escala,z*escala));
    r.moveTo(puntos[0].x,puntos[0].y);
    for(let i=1;i<puntos.length;i++)r.lineTo(puntos[i].x,puntos[i].y);
    r.closePath();
    return r;
  };
  const losa=(padre,p,escala,alto,c,y)=>{
    const geo=new THREE.ExtrudeGeometry(ruta(p,escala),{depth:alto,bevelEnabled:false,curveSegments:20});
    geo.rotateX(-Math.PI/2);
    return pieza(padre,geo,c,0,y,0,{side:THREE.DoubleSide,shininess:105,specular:0x777777});
  };
  // Un anillo extruido construye simultáneamente la pared exterior, la interior
  // y el borde superior: evita las caras completas superpuestas que deformaban
  // visualmente el hueco del corazón.
  const anillo=(padre,p,exterior,interiorEscala,alto,c,y)=>{
    const forma=ruta(p,exterior), hueco=ruta(p,interiorEscala);
    forma.holes.push(hueco);
    const geo=new THREE.ExtrudeGeometry(forma,{depth:alto,bevelEnabled:false,curveSegments:20});
    geo.rotateX(-Math.PI/2);
    return pieza(padre,geo,c,0,y,0,{side:THREE.DoubleSide,shininess:105,specular:0x777777});
  };

  // Misma base circular unificada (oculta en el menú de personalización)
  if (conBase) baseCircular3d(mundo, 1, .17);

  const caja=new THREE.Group(); caja.position.y=Y_CAJA; caja.scale.setScalar(K_CAJA); mundo.add(caja);
  // Cavidad real: un suelo marfil y una sola pared hueca, siguiendo el corazón.
  losa(caja,pts,.86,.05,interior,-.022);
  anillo(caja,pts,1,.86,.31,color,.004);
  // Forro interior muy fino y moldura dorada alrededor de la boca.
  anillo(caja,pts,.858,.835,.265,'#f3e4e1',.022);
  anillo(caja,pts,1.015,.855,.028,oro,.302);
  anillo(caja,pts,1.012,.995,.052,cinta,.105);
  anillo(caja,pts,1.014,1.003,.009,'#f8e9d8',.265);

  // Tapa entreabierta, con cara interior clara y ribete fino.
  const tapa=new THREE.Group(), ys=pts.map(p=>p[1]), min=Math.min(...ys), max=Math.max(...ys), ang=1.3;
  losa(tapa,pts,1.02,.12,color,0);
  losa(tapa,pts,.90,.012,'#fff8f0',.12);
  anillo(tapa,pts,1.025,.89,.022,oro,.132);
  losa(tapa,franja(pts,0,.085),1.03,.026,cinta,.145);
  lazo3d(tapa,cinta,.22,2.45,.2).rotation.x=-Math.PI/2;
  tapa.scale.setScalar(.84);
  tapa.rotation.x=ang;
  tapa.position.set(0,-min*.84*Math.sin(ang)-.07,-max-.15+min*.84*Math.cos(ang));
  tapa.userData.homePosition=tapa.position.clone();
  tapa.userData.homeRotation=tapa.rotation.clone();
  caja.add(tapa);
  return tapa;
}
// Lugares para los bombones que existen, centrados dentro de la caja
function huecos(forma, n) {
  const p=contorno(forma), dentro=(x,y)=>p.reduce((s,[a,b],i)=>{const [c,d]=p[(i+1)%p.length]; return (b>y)!==(d>y) && x<(c-a)*(y-b)/(d-b)+a ? !s : s},false);
  for (let s=.62;;s*=.92) {
    const h=[], m=s*.45, cabe=(x,y)=>[[m,0],[-m,0],[0,m],[0,-m]].every(([u,v])=>dentro((x+u)/.91,(y+v)/.91));
    for(let i=-9;i<=9;i++) for(let j=-9;j<=9;j++) if(cabe(i*s,j*s)) h.push([i*s,j*s]);
    if(h.length>=n||s<.2) {
      const usados=h.sort((a,b)=>Math.hypot(...a)-Math.hypot(...b)||a[1]-b[1]).slice(0,n);
      const [cx,cy]=[0,1].map(e=>usados.reduce((t,q)=>t+q[e],0)/(usados.length||1));
      const centrados=usados.map(([x,y])=>[x-cx,y-cy]);
      return {s, h:centrados.every(q=>cabe(...q))?centrados:usados};
    }
  }
}

function puesto(i) {
  let k = i % 50;
  for (const [r,n] of [[1.78,18],[2.2,22],[1.38,10]]) {
    if (k < n) return [r, Math.PI/2 + (k%2 ? (k+1)/2 : -k/2)*2*Math.PI/n, Math.floor(i/50)];
    k -= n;
  }
}
function Vista3D(cont, modelo='arbol', opciones={}) {
  const T=THREE, esPieza=['regalo','estrella','bombon'].includes(modelo), conBase=opciones.conBase!==false;
  const ren=new T.WebGLRenderer({antialias:true,alpha:true}), el=ren.domElement;
  // Menor coste de renderizado en móviles, manteniendo buena nitidez.
  const limitePixelRatio=matchMedia('(max-width: 700px)').matches?1.5:2;
  ren.setPixelRatio(Math.min(devicePixelRatio,limitePixelRatio));
  ren.shadowMap.enabled=true; ren.shadowMap.type=T.PCFSoftShadowMap; cont.replaceChildren(el);
  const escena=new T.Scene(), cam=new T.PerspectiveCamera(28,1,.1,80), mundo=new T.Group();
  // Luz principal cálida + relleno suave: conserva volumen sin oscurecer la cara opuesta.
  const sol=new T.DirectionalLight(0xfff0e6,.62); sol.position.set(3,7,5); sol.castShadow=true;
  sol.shadow.mapSize.set(1024,1024); sol.shadow.bias=-.001;
  Object.assign(sol.shadow.camera,{left:-3.5,right:3.5,top:5,bottom:-3}); sol.shadow.camera.updateProjectionMatrix();
  const relleno=new T.DirectionalLight(0xfffaf7,.24); relleno.position.set(-4,3,-5);
  escena.add(mundo,sol,relleno,new T.HemisphereLight(0xffffff,0xe8c6ca,.92));
  const quieto=matchMedia('(prefers-reduced-motion: reduce)').matches, dedos=new Map();
  const vuelta=d=>Math.atan2(Math.sin(d),Math.cos(d));
  const SENSIBILIDAD_GIRO=.01, FRICCION_GIRO=4.4;
  let regalos=[],luces=[],datos=[],abrir,previos,firma,giro=-.25,velGiro=0,ultimaMuestra=0,meta=null,movido=0,zoom=1,sep=0,sel=null,activo=false,p=0,W,H,antes=0,tapaFrasco=null,tapaCaja=null,animacion;
  const enfocar=g=>{
    if(!g||activo)return;
    const r=datos[g.userData.i]; if(!r)return;
    sel=g; activo=true; velGiro=0;
    meta=giro+vuelta(Math.atan2(g.position.z,g.position.x)-Math.PI/2-giro);
    setTimeout(async()=>{await abrir(r);if(!document.querySelector('dialog[open]'))activo=false},quieto?50:1000);
  };
  el.onpointerdown=e=>{
    try{el.setPointerCapture(e.pointerId)}catch{}
    dedos.set(e.pointerId,[e.clientX,e.clientY]);
    if(dedos.size===1){movido=0;velGiro=0;ultimaMuestra=performance.now()}
    else{movido=99;velGiro=0}
    sep=0;
  };
  el.onpointermove=e=>{
    const a=dedos.get(e.pointerId); if(!a||activo)return;
    const b=[e.clientX,e.clientY];dedos.set(e.pointerId,b);
    if(dedos.size===2){
      const [u,v]=[...dedos.values()],distancia=Math.hypot(u[0]-v[0],u[1]-v[1]);
      if(sep&&distancia>0)zoom=Math.min(1.2,Math.max(.55,zoom*sep/distancia));
      sep=distancia;velGiro=0;
    }else{
      const dx=b[0]-a[0],ahora=performance.now(),dt=Math.max(8,ahora-ultimaMuestra)/1000;
      giro+=dx*SENSIBILIDAD_GIRO;
      // Conserva velocidad angular al soltar, con un límite para evitar giros bruscos.
      velGiro=Math.max(-3.2,Math.min(3.2,(dx*SENSIBILIDAD_GIRO/dt)*.34));
      ultimaMuestra=ahora;
      movido+=Math.abs(dx)+Math.abs(b[1]-a[1]);
    }
  };
  el.onpointercancel=e=>{dedos.delete(e.pointerId);sep=0;if(!dedos.size)velGiro=0};
  el.onlostpointercapture=e=>{dedos.delete(e.pointerId);sep=0};
  el.onpointerup=e=>{
    dedos.delete(e.pointerId);sep=0;if(dedos.size||movido>10||!abrir||activo)return;
    const b=el.getBoundingClientRect(),rayo=new T.Raycaster();
    rayo.setFromCamera({x:(e.clientX-b.left)/b.width*2-1,y:1-(e.clientY-b.top)/b.height*2},cam);
    // El cristal está delante de las estrellitas: se recorren todas las intersecciones
    // hasta encontrar una pieza que tenga asociado el índice de su carta.
    const hits=rayo.intersectObjects(mundo.children,true); let elegido=null;
    for(const hit of hits){let o=hit.object;while(o&&o.userData.i===undefined)o=o.parent;if(o){elegido=o;break}}
    enfocar(elegido);
  };
  const cuadro=t=>{
    animacion=requestAnimationFrame(cuadro);
    const w=cont.clientWidth,h=cont.clientHeight;if(!w||!h||document.hidden)return;
    const dt=Math.min(50,t-antes)/1000;antes=t;
    if(w!==W||h!==H){W=w;H=h;ren.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix()}
    let encuadre;
    if(modelo==='bombon')encuadre=[.72,.72,.14,.75];
    else if(modelo==='caja')encuadre=conBase?[5.05,4.7,1.45,.6]:[4.85,4.55,1.62,.58];
    else if(esPieza)encuadre=modelo==='estrella'?[.72,.72,.02,.35]:[.9,.9,.2,.4];
    else if(modelo==='frasco')encuadre=conBase?[2.65,3.0,1.0,.3]:[2.15,2.55,1.12,.28];
    else encuadre=conBase?[5.05,4.7,1.6,.36]:[3.35,3.95,1.98,.25];
    const [an,al,cy,sube]=encuadre,tan=Math.tan(cam.fov*Math.PI/360);
    const dist=Math.max(an/(2*tan*cam.aspect),al/(2*tan))*zoom*ZOOM_INICIAL,mira=new T.Vector3(0,cy,0);
    cam.position.set(0,cy+dist*sube,dist*.94);
    p+=((activo?1:0)-p)*Math.min(1,dt*5.5);const e=p<.002?0:p*p*(3-2*p);
    if(sel){
      if(modelo==='frasco'){
        cam.position.lerp(new T.Vector3(0,2.65,4.4),e);mira.lerp(new T.Vector3(0,1.45,.05),e);
        if(tapaFrasco){tapaFrasco.position.y=1.94+e*.3;tapaFrasco.rotation.z=-e*.5;tapaFrasco.rotation.x=-e*.12}
      }else if(modelo==='caja'){
        const {carta}=sel.userData;
        cam.position.lerp(new T.Vector3(0,3.35,4.35),e);mira.lerp(new T.Vector3(0,.98,.42),e);
        if(carta){carta.visible=e>.05;carta.position.y=carta.userData.y+e*.48;carta.rotation.y=-giro}
      }else{
        const y=sel.userData.y,{tapa,carta}=sel.userData,fuera=sel.userData.rad*1.3;
        cam.position.lerp(new T.Vector3(0,y+2.7,fuera+4),e);mira.lerp(new T.Vector3(0,y+1.15,fuera),e);
        if(tapa){tapa.position.set(0,tapa.userData.y+e*.38,-e*.24);tapa.rotation.x=-e*1.05}
        if(carta){carta.visible=e>.05;carta.position.y=carta.userData.y+e*.45;carta.rotation.y=-(giro+sel.rotation.y)}
      }
    }else if(tapaFrasco){tapaFrasco.position.y=1.94;tapaFrasco.rotation.set(0,0,0)}
    if(tapaCaja){
      const q=sel&&modelo==='caja'?e:0, hp=tapaCaja.userData.homePosition, hr=tapaCaja.userData.homeRotation;
      tapaCaja.position.set(hp.x,hp.y+q*.12,hp.z-q*.06);
      tapaCaja.rotation.set(hr.x+q*.14,hr.y,hr.z);
    }
    cam.lookAt(mira);
    if(meta!==null){giro+=(meta-giro)*Math.min(1,dt*7);if(!activo)meta=null}
    else if(!dedos.size&&!quieto){
      if(Math.abs(velGiro)>.006){giro+=velGiro*dt;velGiro*=Math.exp(-FRICCION_GIRO*dt)}
      else{velGiro=0;giro+=dt*.13}
    }else if(quieto)velGiro=0;
    mundo.rotation.y=giro;
    luces.forEach((l,n)=>{if(l.material.emissiveIntensity!==undefined)l.material.emissiveIntensity=.35+.3*Math.sin(t/500+n*1.7)});
    for(const g of regalos){
      const u=g.userData,caida=u.cae?Math.min(1,(performance.now()-u.cae)/900):1,esta=g===sel?e:0;
      if(modelo==='frasco'){
        g.position.x=u.x*(1-esta*.85);g.position.z=u.z*(1-esta*.85);g.position.y=u.y+(1-caida)*(1-caida)*.55+esta*(2.24-u.y);
        g.rotation.y=u.rotY;
      }else if(modelo==='caja'){
        g.position.set(u.x*(1-esta*.28),u.y+(1-caida)*(1-caida)*1.2+esta*.34,u.z*(1-esta*.24)+esta*.16);
        g.scale.setScalar(u.esc*(1+esta*.28)); g.rotation.y=u.rotY+esta*.22;
      }else{
        g.position.y=u.y+(1-caida)*(1-caida)*2.5;
        g.position.x=u.x*(1+esta*.3);g.position.z=u.z*(1+esta*.3);g.position.y+=esta*.85;
        g.visible=!(sel&&e>.05&&u.i===sel.userData.i+1&&u.i%6===5);
      }
    }
    ren.render(escena,cam);
  };
  animacion=requestAnimationFrame(cuadro);
  return {
    destruir:()=>{cancelAnimationFrame(animacion);mundo.traverse(m=>{m.geometry?.dispose();if(Array.isArray(m.material))m.material.forEach(a=>a.dispose());else m.material?.dispose()});ren.dispose()},
    soltar:()=>activo=false,
    enfocar:id=>enfocar(regalos.find(g=>g.userData.id===id)),
    pintar(diseno,lista=[],esNuevo=()=>false,alTocar){
      abrir=alTocar;datos=lista;
      const f=JSON.stringify([modelo,conBase,diseno,lista.map(r=>[r.id,r.estilo,esNuevo(r)])]);if(f===firma)return;firma=f;
      for(const o of [...mundo.children]){o.traverse(m=>{m.geometry?.dispose();if(Array.isArray(m.material))m.material.forEach(a=>a.dispose());else m.material?.dispose()});mundo.remove(o)}
      const seleccionado=sel?.userData.id;
      regalos=[];luces=[];tapaFrasco=null;tapaCaja=null;
      if(esPieza){sel=null;mundo.add(modelo==='bombon'?bombon3d(diseno):modelo==='estrella'?estrella3d(diseno):regalo3d(diseno));return}
      if(modelo==='frasco'){
        tapaFrasco=frasco3d(mundo,diseno,conBase);
        const n=lista.length,porNivel=8,niveles=Math.max(1,Math.ceil(n/porNivel));
        const mismo=previos&&lista.some(r=>previos.has(r.id));
        lista.forEach((r,i)=>{
          const nivel=Math.floor(i/porNivel),slot=i%porNivel,a=slot/porNivel*Math.PI*2+nivel*.31+Math.PI/2;
          const radio=slot===0?.08:.37+Math.sin(i*4.7)*.035;
          const x=Math.cos(a)*radio,z=Math.sin(a)*radio;
          const y=.24+((nivel+.5)/niveles)*1.48;
          const g=estrella3d(r.estilo,i),escala=Math.max(.43,.88-Math.max(0,n-18)*.006);
          g.scale.setScalar(escala);g.position.set(x,y,z);g.rotation.y=Math.atan2(x,z);
          Object.assign(g.userData,{i,id:r.id,x,y,z,rad:radio,rotY:g.rotation.y,cae:mismo&&!previos.has(r.id)?performance.now():0});
          if(esNuevo(r)){
            const halo=pieza(g,new T.TorusGeometry(.22,.012,8,32),'#e8758c',0,0,-.045,{emissive:'#e8758c',emissiveIntensity:.65});
            halo.scale.setScalar(1.04);luces.push(halo);
          }
          mundo.add(g);regalos.push(g);
        });
      }else if(modelo==='caja'){
        tapaCaja=caja3d(mundo,diseno,conBase);
        const forma=elegir(ARTE['02'].obj,diseno).forma, {s,h}=huecos(forma,lista.length), esc=s/.56;
        const mismo=previos&&lista.some(r=>previos.has(r.id));
        h.forEach(([hx,hy],i)=>{
          const r=lista[i]; if(!r)return;
          const x=hx*K_CAJA, z=-hy*K_CAJA, k=esc*K_CAJA;
          const g=bombon3d(r.estilo); g.scale.setScalar(k);
          const yPiso=Y_CAJA+.026*K_CAJA; g.position.set(x,yPiso,z);
          Object.assign(g.userData,{i,id:r.id,x,y:yPiso,z,esc:k,rotY:0,cae:mismo&&!previos.has(r.id)?performance.now():0});
          if(esNuevo(r))luces.push(pieza(g,esfera(.04),'#e8758c',0,g.userData.alto+.2,0,{emissive:'#e8758c',emissiveIntensity:.5}));
          mundo.add(g);regalos.push(g);
        });
      }else{
        arbol3d(mundo,diseno,luces,conBase);
        const mismo=previos&&lista.some(r=>previos.has(r.id));
        lista.forEach((r,i)=>{
          const g=regalo3d(r.estilo,i),encima=i%6===5,n=encima?i-1:i;
          const [rad,a,piso]=puesto(n-Math.floor(n/6)),abajo=encima?regalos[i-1]:null;
          const y=abajo?abajo.userData.y+abajo.userData.alto*abajo.scale.y:.17+piso*.6,radio=rad+Math.sin(n*13)*.06;
          g.scale.setScalar(encima?.66:.9+(i*7%4)*.06);g.position.set(Math.cos(a)*radio,y,Math.sin(a)*radio);g.rotation.y=Math.PI/2-a+Math.sin(i*7)*.4;
          Object.assign(g.userData,{i,y,x:g.position.x,z:g.position.z,rad:radio,id:r.id,cae:mismo&&!previos.has(r.id)?performance.now():0});
          if(esNuevo(r))luces.push(pieza(g,esfera(.04),'#e8758c',0,g.userData.alto+.2,0,{emissive:'#e8758c',emissiveIntensity:.5}));
          mundo.add(g);regalos.push(g);
        });
      }
      previos=new Set(lista.map(r=>r.id));
      sel=seleccionado?regalos.find(g=>g.userData.id===seleccionado)||null:null;
    }
  };
}
