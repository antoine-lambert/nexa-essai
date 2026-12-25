import { HX, HY, PIV } from './physics.js';

const VERT = `#version 300 es
in vec2 aP; void main(){ gl_Position = vec4(aP*2.-1.,0.,1.); }`;

const HEAD = `#version 300 es
precision highp float;
uniform vec2 uRes, uC; uniform float uU;
out vec4 o;
vec2 world(){ return (vec2(gl_FragCoord.x, uRes.y-gl_FragCoord.y)-uC)/uU; }
float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
float bruit(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y);
}
`;

// Fond : plan de travail au relief très doux, trame de points que le verre viendra dévier.
const BG = HEAD + `
uniform vec4 uBase; uniform vec2 uMotif;
// Éclats de pierre : cellules de Voronoï séparées par le liant. Uniquement des bleus, du marine au bleu clair,
// jamais assez pâles pour gêner les textes clairs.
vec3 eclats(vec3 c, vec2 q, float n, float seuil){
  q = q*n+31.7; vec2 i = floor(q), id = i; float f1 = 9., f2 = 9.;
  for (int y=-1;y<=1;y++) for (int x=-1;x<=1;x++){
    vec2 k = i+vec2(x,y), o_ = vec2(hash(k),hash(k+7.3)); float l = length(k+o_-q);
    if (l < f1) { f2 = f1; f1 = l; id = k; } else f2 = min(f2,l);
  }
  float h = hash(id+3.1), s = smoothstep(.12,.17,f2-f1)*step(seuil,hash(id+11.9));
  vec3 e = h<.36 ? vec3(.02,.05,.22) : h<.68 ? vec3(.03,.2,.72) : h<.9 ? vec3(.13,.29,.74) : vec3(.32,.47,.85);
  return mix(c, e, s*.5);
}
vec3 matiere(vec2 q){
  vec3 c = uBase.rgb; float f = bruit(q*170.)-.5;
  if (uMotif.x < 1.5) return c+(step(.985,hash(floor(q*150.)))*-.07+f*.025)*(uBase.r<.4 ? -1. : 1.);
  if (uMotif.x < 2.5) return c*(1.+(bruit(q*5.)-.5)*.06+(bruit(q*34.)-.5)*.06+f*.1-step(.99,hash(floor(q*110.)))*.08);
  if (uMotif.x > 3.5) return c+f*.005; // laque : lisse, sans mouchetures
  return eclats(eclats(c,q,22.,.8),q+4.,8.,.5)+f*.03;
}
void main(){
  vec2 p = world(), s = gl_FragCoord.xy/uRes;
  vec3 c = mix(vec3(.835,.838,.822), vec3(.925,.925,.912), smoothstep(0.,1.,s.y));
  c += .045*exp(-dot(p-vec2(-.5,-1.1),p-vec2(-.5,-1.1))*.55);
  float a = p.y+.34*sin(p.x*1.15+.7)-1.02, b = p.y+.26*sin(p.x*1.5-1.)+1.18;
  c += .035*smoothstep(-.02,.0,a)*exp(-max(a,0.)*2.2) - .03*smoothstep(.0,-.02,a)*exp(min(a,0.)*3.);
  c += .03*smoothstep(.02,.0,b)*exp(min(b,0.)*2.) - .022*smoothstep(-.02,.0,b)*exp(-max(b,0.)*3.);
  if (uBase.a > .5) {
    // La matière prend la lumière du fond, et s'efface là où l'interface écrit.
    float laque = step(3.5,uMotif.x); // presque noire, elle ne vit que par son relief et ses reflets
    vec3 m = matiere(p*.8)*(.93+(c-.86)*mix(1.3,4.2,laque));
    c = mix(m, uMotif.x>2.5 ? mix(m,uBase.rgb*.8,.72) : uMotif.y>.5 ? m*.92 : mix(m,c,.68), smoothstep(.75,1.35,abs(p.y)));
  }
  vec2 g = (fract(p/.1)-.5)*.1;
  float dot_ = smoothstep(.0062+.7/uU,.0062-.7/uU,length(g));
  c = mix(c, mix(vec3(.42,.44,.42),vec3(.62,.64,.62),uMotif.y), dot_*(uMotif.x>3.5 ? .16 : .34)*exp(-dot(p,p)*.35));
  o = vec4(c+(hash(gl_FragCoord.xy)-.5)/255.,1.);
}`;

// Textes gravés : une passe à part, qui ne couvre que les lignes. a : l'encre ; r : la lèvre éclairée ; g : l'ombre ; b : la paroi à l'ombre.
// uM : inclinaison de la ligne ; uPas : une unité du monde dans l'atlas ; uR : relief, nul pendant le trajet de la fusion.
const INKV = `#version 300 es
in vec2 aP; uniform vec2 uRes, uC; uniform float uU; uniform vec4 uQ, uUV, uM; out vec2 v;
void main(){ vec2 q = aP*uQ.zw, s = ((uQ.xy+vec2(dot(uM.xy,q),dot(uM.zw,q)))*uU+uC)/uRes; v = mix(uUV.xy,uUV.zw,aP);
  gl_Position = vec4(s.x*2.-1., 1.-s.y*2., 0., 1.); }`;
const INKF = `#version 300 es
precision highp float; in vec2 v; uniform sampler2D uT; uniform float uA, uR; uniform vec2 uPas, uV; uniform vec4 uQ, uUV; out vec4 o;
float encre(vec2 d){ vec2 q = v+d*uPas; return texture(uT, vec2(q.x,clamp(q.y,uUV.y,uUV.w))).a; }
void main(){
  // La lumière vient d'en haut à gauche et tourne un peu avec le mouvement ; le relief suit le corps du texte.
  vec2 J = normalize(vec2(.56,.83)+uV*.12)*uQ.w*.03;
  float a = encre(vec2(0.)), h = encre(-J);
  o = vec4(max(vec3(h-a, a-h, encre(J)-a), 0.)*uR, a)*uA;
}`;

const GLASS = HEAD + `
uniform sampler2D uBg, uInk;
uniform vec2 uPA, uPB, uVA, uVB, uMid, uSeam2; uniform vec4 uMA, uMB, uSeam;
uniform vec3 uTouch, uSock, uTA, uTB, uLA, uLB; uniform vec3 uPlan; uniform vec4 uFront; uniform vec2 uReach; uniform float uForce; uniform vec4 uSceau; uniform vec3 uEclat; uniform vec2 uCeram; uniform vec4 uCarte; uniform float uDull; uniform vec4 uOpt, uSurf, uNat; uniform float uClear; uniform float uK, uF, uVis, uTension, uWave, uLift;
const vec2 H = vec2(${HX}, ${HY}), PV = vec2(0., ${PIV});

float box(vec2 p, vec2 h, float r){ vec2 q = abs(p)-h+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
float smin(float a, float b, float k){ k = max(k,1e-4); float h = max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
// Profil du joint : une ligne et un ou deux tenons. Négatif côté A.
float seam(vec2 p){
  float x = uSeam2.y>.5 ? abs(p.x)-uSeam.x : p.x-uSeam.x, y = p.y*uSeam2.x;
  return uSeam2.x*smin(y, box(vec2(x,y-uSeam.z*.5+.25), vec2(uSeam.y,uSeam.z*.5+.25), uSeam.w), .035);
}
// x : distance signée, y : côté (positif dans A), z : distance au joint assemblé.
vec3 map(vec2 p){
  vec2 a = p-uPA+PV, b = p-uPB-PV;
  a = vec2(dot(uMA.xy,a),dot(uMA.zw,a))-PV; b = vec2(dot(uMB.xy,b),dot(uMB.zw,b))+PV;
  vec2 m = (a+b)*.5; float sm = seam(m);
  float dA = -smin(-box(a,H,.17), -seam(a), .045), dB = -smin(-box(b,H,.17), seam(b), .045);
  // Chaque bord s'avance vers l'autre d'une part de l'écart restant : jamais de contact.
  float eA = dA-uK*max(dB,0.)*exp(-max(dB,0.)/.13), eB = dB-uK*max(dA,0.)*exp(-max(dA,0.)/.13);
  float d = mix(min(eA,eB), box(m,H,.17), uF);
  // Seconde carte du poste (centre, demi-tailles) : ni origine, ni jointure.
  if (uCarte.w > 0.) { float c = box(p-uCarte.xy, uCarte.zw, min(.17,uCarte.w*.5)); if (c < d) return vec3(c+(1.-uVis)*.06, 0., 9.); }
  return vec3(d+(1.-uVis)*.06, dB-dA, sm);
}
vec2 uv(vec2 p){ vec2 s = (p*uU+uC)/uRes; return vec2(s.x,1.-s.y); }
// Céramique : distance à la jointure, dans le repère de chaque pièce.
float couture(vec2 p, bool haut){
  vec2 q = haut ? p-uPA+PV : p-uPB-PV; vec4 M = haut ? uMA : uMB;
  return seam(vec2(dot(M.xy,q),dot(M.zw,q))+(haut ? -PV : PV));
}
// L'or borde chaque pièce, s'étire avec elle vers l'autre, puis coule dans la jointure depuis le tenon.
// Il s'efface sous les mots, et se ternit quand on conteste.
vec3 dorer(vec3 c, vec2 p, bool haut){
  float s = couture(p,haut), bord = haut ? s : -s, coule = smoothstep(0.,.3,uClear*1.3-abs(p.x-uMid.x))*uF;
  float l = mix(.009, .0125*(.6+.8*bruit(p*9.+4.)), coule), aa = .8/uU, a = smoothstep(-l-aa,-l+aa,bord)*uCeram.y;
  if (a < .003) return c*(1.-.35*exp(-max(-bord-l,0.)/.012)*uCeram.y);
  vec2 g = vec2(couture(p+vec2(.004,0.),haut),couture(p+vec2(0.,.004),haut))-s; g /= max(length(g),1e-5);
  float jour = dot(g,vec2(-.5,-.866))*clamp(s/l,-1.,1.), mot = 0.;
  vec3 or = mix(vec3(.45,.3,.1), vec3(.88,.68,.34), .55+.45*jour)*(.88+.24*bruit(p*70.))+vec3(.32,.28,.18)*pow(max(jour,0.),3.);
  or = mix(or, vec3(dot(or,vec3(.333)))*.55, .85*uDull);
  for (int i=0;i<12;i++) { float t = float(i)*.5236; mot += texture(uInk, uv(p+vec2(cos(t),sin(t))*(i%2==0 ? .018 : .036))).a; }
  return mix(c, or, a*(1.-.75*smoothstep(0.,3.,mot)));
}
// Encre ton sur ton : sur une matière claire, la couleur de la pièce en très dense ; sur une matière sombre, en très pâle.
// e : lecture de la passe des textes ; appui : la pression du doigt, qui accentue le relief.
vec3 encrer(vec3 c, vec4 e, vec3 tint, float side, float appui){
  float a = min(e.a*(1.+.3*uPlan.x),1.), n = uPlan.y; vec3 r = min(e.rgb*(1.+appui),1.);
  vec3 t = tint/max(tint.r,max(tint.g,tint.b)), l = mix(mix(uLB,uLA,side),vec3(.9,.95,1.),uF);
  vec3 encre = mix(l*.18+.005, vec3(.97,.97,.955)*mix(vec3(1.),t,.4), n);
  // La lèvre basse du creux prend la lumière, son bord haut reste dans l'ombre.
  // Une encre pâle ne perd rien de son trait : l'ombre tombe alors sur la paroi, juste au-dessus.
  encre *= 1.+(1.-n)*(.15-.75*r.y);
  return mix(mix(c*(1.-.6*n*r.z), mix(vec3(1.02),c*1.25+.07,n), r.x),encre,a);
}
// Creux qui émerge de la surface pour recevoir un fragment contesté.
vec3 sock(vec3 c, vec2 p){
  if (uSock.z < .002) return c;
  vec2 q = p-uSock.xy; float d = box(q, vec2(.85,.33)*mix(.86,1.,uSock.z), .2), y = clamp(q.y/.33,-1.,1.);
  float inn = smoothstep(.004,-.004,d);
  c += uPlan.y*uSock.z*(inn*.05+(1.-inn)*exp(-max(d,0.)/.012)*.12);
  c *= 1.-uSock.z*inn*(.05+.17*exp(min(d,0.)/.05)*(.6-.4*y));
  return c+uSock.z*(1.-inn)*exp(-max(d,0.)/.012)*.1*max(y,0.);
}
// Distance grossière aux deux fragments, pour ne calculer la lumière que là où elle tombe.
float loin(vec2 p){ float c = uCarte.w > 0. ? length(max(abs(p-uCarte.xy)-uCarte.zw,0.)) : 9.; return min(c, min(length(max(abs(p-uPA+PV)-vec2(H.x,PV.y),0.)), length(max(abs(p-uPB-PV)-vec2(H.x,PV.y),0.)))); }

void main(){
  vec2 p = world();
  // Onde : part d'un contour (uFront : centre, demi-tailles), s'élargit jusqu'aux bords (uReach : parcouru, à parcourir)
  // et dévie le fond sur son passage.
  float ring = 0., sillage = 0., r = length(p-uFront.xy);
  if (uReach.x > 0.) {
    float w = box(p-uFront.xy, uFront.zw, min(.17,uFront.w))-uReach.x, go = clamp(uReach.x/uReach.y,0.,1.), amp = 1.-.6*go;
    ring = exp(-pow(w/(.035+.05*go),2.))*amp*uForce; sillage = exp(-pow((w+.13)/.1,2.))*amp*uForce;
  }
  vec3 col = sock(textureLod(uBg, uv(p-(p-uFront.xy)/max(r,1e-4)*ring*.075), 0.).rgb, p)*(1.-.085*sillage);
  vec3 m = map(p); float d = m.x, aa = .8/uU, cover = smoothstep(aa,-aa,d);
  // Signature : la lumière part du doigt, longe le bord des deux côtés et se referme à l'opposé.
  float fil = 0.;
  if (uSceau.z > 0.) {
    vec2 s = (p-uMid)*vec2(1.,1.4);
    fil = smoothstep(0.,.12,uSceau.z*1.14-acos(clamp(dot(s/max(length(s),1e-4),uSceau.xy),-1.,1.))/3.1416)*uSceau.w;
  }
  if (cover < 1. && loin(p) < .5) {
    // Ombre portée, plus longue quand un fragment est soulevé.
    // Les décalages suivent l'échelle : la plaque qui s'envole garde sa lumière sous elle.
    float ech = 1./length(uMA.xy), ds = map(p-vec2(.012,.045+.05*uLift)*ech).x;
    float sh = exp(-max(ds,0.)*(17.-7.*uLift))*uVis;
    col *= 1.-sh*vec3(.21,.205,.19);
    // Le verre projette sur la table la couleur de l'origine ; la fusion n'en laisse qu'une lumière blanche.
    vec2 pl = p-vec2(.04,.115+.07*uLift)*ech;
    if (loin(pl) < .26) {
    vec3 l = map(pl), lum = mix(mix(uLB, uLA, smoothstep(-.14,.14,l.y)), uEclat, uF);
    float force = uVis*(1.-.9*uDull)*(.75+.25*uTension), tache = smoothstep(.13,-.15,l.x)*force, foyer = exp(-pow((l.x+.05)/.065,2.))*force;
    col *= mix(vec3(1.), lum, tache*(.8-.5*uPlan.y));
    // Sur un plan sombre ou coloré, la lumière se pose par-dessus : l'ambre reste ambre, même sur du bleu.
    col += (1.-col)*lum*(foyer*.34+tache*.1)*(1.-.35*uF)*(1.-uPlan.y);
    col = mix(col, lum*.62, (foyer*.2+tache*.3)*(1.-.35*uF)*uPlan.y);
    }
    col = mix(col, vec3(1.,.965,.87)*uEclat, fil*exp(-max(d,0.)/.05)*mix(.6,.16,uPlan.y));
  }
  // Lumière d'accompagnement entre deux fragments qui se correspondent.
  vec2 q = (p-uMid)*vec2(1.,2.1);
  col += (1.-col)*vec3(1.,.95,.8)*exp(-dot(q,q)*4.)*uTension*(.75-.4*uPlan.y);
  float fade = exp(-uWave*2.6)*step(0.,uWave);
  col += (1.-col)*ring*(.8-.5*uPlan.y);

  if (cover > 0.) {
    const float e = .005;
    vec2 g = vec2(map(p+vec2(e,0.)).x-d, map(p+vec2(0.,e)).x-d); g /= max(length(g),1e-5);
    float t = clamp(-d/uNat.x,0.,1.), edge = 1.-t, side = smoothstep(-.03,.03,m.y);
    vec2 vel = mix(uVB,uVA,side), f = p-uTouch.xy;
    float press = exp(-dot(f,f)/.03)*uTouch.z*(1.-.9*uCeram.x); // la céramique ne plie pas sous le doigt
    vec2 dim = f*press*7.;
    vec3 N = normalize(vec3(g*edge*edge*1.7-dim*.6, 1.));
    float body = 0., clear = uNat.z*smoothstep(0.,.3,uClear*.95-abs(m.z)), disp = .16*uOpt.x;
    body = smoothstep(.3,.9,uSurf.x*(1.-clear));
    vec2 bord = -g*edge*edge*.12*uOpt.x, off = bord-f*press*.32;
    off -= (p-uFront.xy)/max(r,1e-4)*ring*.05;
    float lod = mix(uOpt.y,uOpt.z,edge); lod = mix(lod, min(lod,1.7*(1.-edge)), clear);
    vec3 c = vec3(textureLod(uBg,uv(p+off*(1.-disp)),lod).r, textureLod(uBg,uv(p+off),lod).g, textureLod(uBg,uv(p+off*(1.+disp)),lod).b);
    c = sock(c, p+off);
    // Une teinte par origine ; la donnée consolidée n'en garde aucune.
    vec3 tint = mix(uTB, uTA, side);
    tint = mix(tint, vec3(.935,.935,.92), uF);
    tint = mix(vec3(.965,.968,.96), tint, uOpt.w);
    // Résister ternit la matière : moins de couleur, presque plus de reflets.
    tint = mix(tint, vec3(dot(tint,vec3(.333))), .75*uDull); float gloss = 1.-.8*uDull;
    c *= pow(tint, vec3(.75+1.5*edge*edge));
    // Sur une matière, le voile porte lui-même la teinte de l'origine, sinon le fond la noierait.
    vec3 lait = mix(vec3(.975,.972,.96)*mix(vec3(1.),tint,body), mix(tint*1.03, pow(tint,vec3(1.5)), uPlan.y), uPlan.x);
    c = mix(c, lait, max(uSurf.x*(1.-clear)*mix(t,1.,body), uPlan.z*clear));
    // Émail noir, à peine réchauffé ou refroidi par l'origine.
    if (uCeram.x > .5) c = vec3(.098,.099,.103)*mix(vec3(1.),tint*1.12,.8)*(1.+1.6*dot(N.xy,vec2(-.42,-.62)))+(bruit(p*60.)-.5)*.008;
    c *= 1.+body*.3*dot(N.xy,vec2(-.42,-.62));
    // Reflet large d'une source diffuse, qui glisse avec le mouvement.
    float u = dot(p,vec2(.86,-.5))+dot(N.xy,vec2(.8,-.5))+dot(vel,vec2(.11,-.09));
    c += gloss*(uSurf.y+clear)*(.085*smoothstep(.1,.32,u)*smoothstep(.62,.36,u)+.05*smoothstep(-.42,-.36,u)*smoothstep(-.24,-.3,u));
    // Film irisé : la couleur dépend de l'angle, donc du mouvement.
    vec3 film = .5+.5*cos(6.283*(vec3(0.,.2,.42)+u*.55+edge*.45+dot(vel,vec2(.05,.07))));
    c *= 1.-uNat.y*(1.-.7*uDull)*.17*(1.-film);
    c += (hash(floor((p-mix(uPB,uPA,side))*uU*.7))-.5)*uNat.w*(1.-clear);
    vec3 Hv = normalize(vec3(-.42-vel.x*.06,-.62-vel.y*.06,1.25));
    c += gloss*.75*(uSurf.z+.7*clear)*pow(max(dot(N,Hv),0.),mix(110.,26.,body))*smoothstep(0.,.25,edge);
    // Arête : claire côté lumière, plus dense à l'opposé, avec la lumière qui traverse.
    float l = dot(g,vec2(-.5,-.866)), rim = exp(-pow((d+.009)/.0065,2.));
    c += rim*(1.-.6*uPlan.y)*(.5*max(l,0.)+.12)*(1.-.55*uDull)-rim*.10*max(-l,0.);
    c -= .13*uSurf.w*pow(edge,5.);
    c += tint*.2*pow(edge,2.)*t*2.*max(-l,0.);
    // La lumière traverse et sort colorée par le bord opposé.
    c += (mix(mix(uLB,uLA,side),uEclat,uF)*mix(1.,.62,uPlan.y)-c)*gloss*.42*(1.-.5*uCeram.x)*pow(edge,1.6)*max(-l,0.);
    c -= press*.035;
    if (uCeram.x > .5) {
      c = dorer(c, p, m.y > 0.);
      c = mix(c, vec3(.88,.68,.34), exp(-pow((d+.014)/.007,2.))*uClear*(1.-uCeram.y)); // cartes : le bord se dore sous le doigt
    }
    // Impulsion le long du joint au moment du verrouillage.
    float run = exp(-pow((abs(p.x-uMid.x)-uWave*3.4)/.16,2.))*fade;
    c += vec3(1.,.96,.86)*uEclat*exp(-abs(m.z)/.013)*run*.8*uForce + ring*.16;
    c *= 1.-.06*uSceau.z*uSceau.w;
    c = mix(c, vec3(1.,.985,.93)*uEclat, fil*(mix(.85,.34,uPlan.y)*exp(-pow((d+.012)/mix(.02,.03,uPlan.y),2.))+mix(.3,.2,uPlan.y)*exp(d/.08)));
    // Seul le doigt déforme les textes, jamais le bord du verre : une donnée reste toujours lisible.
    c = encrer(c, texture(uInk, uv(p+(off-bord)*.7)), tint, side, press);
    col = mix(col, c, cover*uVis);
  }
  o = vec4(col+(hash(gl_FragCoord.xy)-.5)/255.,1.);
}`;

function program(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.bindAttribLocation(p, 0, 'aP'); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const { name } = gl.getActiveUniform(p, i); u[name] = gl.getUniformLocation(p, name); }
  return { p, u };
}

// La teinte pâle d'un fragment, vue comme une lumière : même couleur, plus franche.
const lumiere = t => t.map(v => (v / Math.max(...t)) ** 6);

export function createGlass(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('WebGL2 indisponible');
  const bg = program(gl, VERT, BG), ink = program(gl, INKV, INKF), glass = program(gl, VERT, GLASS);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const texture = min => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  };
  const bgT = texture(gl.LINEAR_MIPMAP_LINEAR), inkT = texture(gl.LINEAR), atlas = texture(gl.LINEAR);
  const fbo = gl.createFramebuffer();
  let view = null, plan = {};
  const drawBg = () => {
    gl.disable(gl.BLEND); target(bgT);
    const u = use(bg); gl.uniform4fv(u.uBase, plan.base || [0, 0, 0, 0]); gl.uniform2f(u.uMotif, plan.motif || 0, plan.sombre ? 1 : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); target(null);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, bgT); gl.generateMipmap(gl.TEXTURE_2D);
  };

  const target = t => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, t ? fbo : null);
    if (t) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  };
  const use = ({ p, u }) => {
    gl.useProgram(p);
    gl.uniform2f(u.uRes, view.w, view.h); gl.uniform2f(u.uC, view.cx, view.cy); gl.uniform1f(u.uU, view.unit);
    return u;
  };
  const inv = ([a, b, c, d]) => { const k = 1 / (a * d - b * c); return [d * k, -b * k, -c * k, a * k]; };

  return {
    limite: gl.getParameter(gl.MAX_TEXTURE_SIZE),
    // v : { w, h, cx, cy, unit } en pixels du canevas.
    resize(v) {
      view = v; canvas.width = v.w; canvas.height = v.h;
      gl.viewport(0, 0, v.w, v.h); gl.disable(gl.BLEND);
      for (const t of [bgT, inkT]) {
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, v.w, v.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      }
      drawBg();
    },
    // La matière du plan de travail n'est calculée qu'ici, pas à chaque image.
    table(mat) { plan = mat; if (view) drawBg(); },
    setAtlas(cv) {
      gl.bindTexture(gl.TEXTURE_2D, atlas);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
    },
    draw(s) {
      gl.activeTexture(gl.TEXTURE0);
      target(inkT); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      let u = use(ink);
      gl.enable(gl.BLEND); gl.bindTexture(gl.TEXTURE_2D, atlas);
      for (const i of s.items) if (i.a > 0.003) {
        gl.uniform4f(u.uQ, i.x, i.y, i.w, i.h); gl.uniform4fv(u.uUV, i.uv); gl.uniform1f(u.uA, i.a);
        gl.uniform4fv(u.uM, i.m); gl.uniform2fv(u.uPas, i.pas); gl.uniform2f(u.uV, i.vx, i.vy); gl.uniform1f(u.uR, i.relief);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      gl.disable(gl.BLEND); target(null);

      u = use(glass);
      gl.bindTexture(gl.TEXTURE_2D, bgT); gl.uniform1i(u.uBg, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, inkT); gl.uniform1i(u.uInk, 1);
      const { A, B } = s;
      gl.uniform2f(u.uPA, A.x, A.y); gl.uniform2f(u.uPB, B.x, B.y);
      gl.uniform2f(u.uVA, A.vx, A.vy); gl.uniform2f(u.uVB, B.vx, B.vy);
      gl.uniform4fv(u.uMA, inv(s.mats[0])); gl.uniform4fv(u.uMB, inv(s.mats[1]));
      gl.uniform2f(u.uMid, (A.x + B.x) / 2, (A.y + B.y) / 2);
      gl.uniform4fv(u.uSeam, s.seam.slice(0, 4)); gl.uniform2fv(u.uSeam2, s.seam.slice(4));
      gl.uniform3f(u.uTouch, s.touch.x, s.touch.y, s.touch.p);
      gl.uniform3f(u.uSock, s.sock.x, s.sock.y, s.sock.z); gl.uniform1f(u.uDull, s.dull);
      gl.uniform1f(u.uClear, s.clear); gl.uniform4fv(u.uCarte, s.carte || [0, 0, 0, 0]);
      gl.uniform4fv(u.uOpt, s.mat.optique); gl.uniform4fv(u.uSurf, s.mat.surface); gl.uniform4fv(u.uNat, s.mat.nature);
      gl.uniform3fv(u.uTA, s.teintes[0]); gl.uniform3fv(u.uTB, s.teintes[1]);
      gl.uniform3fv(u.uLA, lumiere(s.teintes[0])); gl.uniform3fv(u.uLB, lumiere(s.teintes[1]));
      gl.uniform4fv(u.uFront, s.front); gl.uniform2fv(u.uReach, s.reach);
      gl.uniform1f(u.uForce, s.force); gl.uniform4fv(u.uSceau, s.sceau || [0, 1, 0, 0]);
      gl.uniform3fv(u.uEclat, s.mat.eclat || [1, 1, 1]); gl.uniform2f(u.uCeram, s.mat.ceramique ? 1 : 0, s.joint ?? 1);
      gl.uniform3f(u.uPlan, s.mat.base ? 1 : 0, s.mat.sombre ? 1 : 0, s.mat.voile || 0);
      gl.uniform1f(u.uK, s.k); gl.uniform1f(u.uF, s.fusion); gl.uniform1f(u.uVis, s.vis);
      gl.uniform1f(u.uTension, s.tension); gl.uniform1f(u.uWave, s.wave); gl.uniform1f(u.uLift, s.lift);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.activeTexture(gl.TEXTURE0);
    },
  };
}
