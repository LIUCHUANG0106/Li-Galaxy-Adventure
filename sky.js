import * as T from "three";
export function sky(renderer, scene) {
  let rt = new T.WebGLRenderTarget(1, 1),
    bg = new T.Scene(),
    cam = new T.Camera();
  let tex = new T.DataTexture(
    Uint8Array.from({ length: 256 * 256 * 4 }, () => Math.random() * 256),
    256,
    256,
  );
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.magFilter = tex.minFilter = T.LinearFilter;
  tex.needsUpdate = true;
  let mat = new T.ShaderMaterial({
    uniforms: {
      tex: { value: tex },
      aspect: { value: 1 },
      level: { value: 0 },
    },
    vertexShader: `
varying vec2 v;
void main(){v=uv-.5;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
varying vec2 v;
uniform sampler2D tex; uniform float aspect,level;
float h(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float n(vec2 p){return texture2D(tex,p/256.).r;}
float f(vec2 p){float s=0.,a=.52;for(int i=0;i<6;i++){s+=a*n(p);p=mat2(1.64,1.22,-1.22,1.64)*p+3.1;a*=.5;}return s;}
void main(){
vec2 p=v*vec2(aspect,1.);
vec2 q=p+level*4.;
if(level==4.){
vec2 center=vec2(0.,.063);
vec2 delta=p-center;
float radius=max(.02,length(delta));
q+=delta*.048/(radius*radius);
}
float w=f(q*3.),a=f(q*6.+w*2.),b=f(q*17.+a*3.);
float ribbon=p.y-.36*p.x+.08+.42*(w-.5);
float g=exp(-abs(ribbon)*6.)*pow(a*1.8,3.)*(.2+b);
vec3 c=vec3(.009,.021,.073)+vec3(.06,.13,.31)*w*w+g*mix(vec3(.045,.23,.62),vec3(.49,.22,.63),smoothstep(.24,.8,w));
c+=vec3(.95,.47,.21)*pow(max(0.,g-.55),2.)*.45;
if(level==3.)c+=vec3(.02,.85,.52)*exp(-abs(p.y-.25+.65*(a-.5))*15.)*b;
if(level==6.)c=c.bgr*vec3(.91,.52,1.9);
if(level<3.){
vec2 d=p+vec2(.43*aspect,.65);float r=.91;
if(level==1.){d=p+vec2(0.,2.46);r=2.3;}
if(level==2.){d=p-vec2(.168,.05);r=.296;}
float l=length(d)/r;float z=sqrt(max(0.,1.-l*l));
vec3 N=vec3(d/r,z);
float light=max(0.,dot(N,normalize(vec3(.6,.9,-.32))));
vec2 u=vec2(atan(N.x,N.z),asin(clamp(N.y,-1.,1.)));
float land=f(6.*u+f(u*14.)),cloud=f(u*16.+land*3.);
vec3 earth=mix(vec3(.02,.19,.48),vec3(.10,.42,.53),smoothstep(.49,.55,land));
earth=mix(earth,vec3(.91,.98,1.),smoothstep(.42,.7,cloud)*(.45+f(u*100.)));
earth=earth*pow(light,2.)+vec3(.008,.03,.095);
earth+=vec3(.12,.57,1.)*pow(1.-z,3.)+vec3(.6,.88,1.)*pow(1.-z,16.);
vec3 halo=vec3(.1,.46,1.);
if(level==1.){earth=vec3(.73,.71,.78)*(land+cloud*.32)*light;halo=vec3(.23);}
if(level==2.){earth=vec3(1.,.73,.42)*(.45+f(vec2(u.y*33.,1.)))*(.36+.85*z);halo=vec3(.95,.51,.19);}
c=mix(earth,c+halo*(.72*exp(-max(l-1.,0.)*75.)+.22*exp(-max(l-1.,0.)*12.)),smoothstep(.999,1.001,l));
}
if(level==0.){vec2 s=p-vec2(-.43*aspect+.445,.145);c+=vec3(1.,.72,.42)*(.012/(length(s)+.002)+.26*exp(-abs(s.y)*350.-abs(s.x)*4.));}
gl_FragColor=vec4(pow(max(c,vec3(0.)),vec3(2.2))+(h(gl_FragCoord.xy)-.5)*.001,1.);}`,
  });
  bg.add(new T.Mesh(new T.PlaneGeometry(2, 2), mat));
  scene.background = rt.texture;
  rt.texture.colorSpace = T.SRGBColorSpace;
  let key = "";
  return (level, scale, force = false) => {
    const k = [level, innerWidth, innerHeight].join();
    if (!force && key == k) return;
    key = k;
    mat.uniforms.level.value = level;
    mat.uniforms.aspect.value = innerWidth / innerHeight;
    rt.setSize(
      Math.ceil(innerWidth * Math.min(scale, 1400 / innerWidth)),
      Math.ceil(innerHeight * Math.min(scale, 1400 / innerWidth)),
    );
    renderer.setRenderTarget(rt);
    renderer.render(bg, cam);
    renderer.setRenderTarget(null);
  };
}
