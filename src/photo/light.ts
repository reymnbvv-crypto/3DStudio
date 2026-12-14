/** 以相反方向的深度斜率排除平面，限制長距離輪廓暈染。半徑依成品短邊計算。 */
export const lightGLSL = `
 uniform float reach;
 uniform bool occlusion;
 uniform bool bloom;
 uniform float pixelAngle;
 float horizon(vec2 uv,float z,float stepSize){
   float dz=z-distanceAt(uv);
   float r=dz/stepSize;
   return clamp(r,-1.,1.)*(1.-smoothstep(2.,7.,abs(r)));
 }
 float ambient(vec2 uv,float z){
   if(z>min(.999*clip.y,48.))return 1.;
   float shadow=0.;
   vec2 dir=vec2(1.,0.);
   for(int i=0;i<8;i++){
     float r=1.+(reach*.85-1.)*(float(i)+.5)/8.;
     vec2 delta=dir*r/sourceSize;
     float stepSize=max(.000001,z*pixelAngle*r);
     float a=horizon(uv+delta,z,stepSize);
     float b=horizon(uv-delta,z,stepSize);
     shadow+=max(.0,a+b-.115);
     dir=mat2(.362358,.932039,-.932039,.362358)*dir;
   }
   return 1.-min(.37,shadow*.068)*(1.-smoothstep(18.,48.,z));
 }
 vec3 bright(vec3 color){
   float peak=max(color.r,max(color.g,color.b));
   return min(vec3(6.),color)*smoothstep(.92,2.85,peak);
 }
 vec3 glow(vec2 uv){
   vec3 sum=vec3(0.);
   float weight=0.;
   vec2 dir=vec2(1.,0.);
   for(int i=0;i<12;i++){
     float u=(float(i)+.5)/12.;
     float r=.75+(reach-.75)*u*u;
     vec2 delta=dir*r/sourceSize;
     float w=1.-.5*u;
     sum+=w*(bright(texture2D(image,uv+delta).rgb)+bright(texture2D(image,uv-delta).rgb));
     weight+=2.*w;
     dir=mat2(-.7373689,.6754903,-.6754903,-.7373689)*dir;
   }
   return .18*sum/weight;
 }
`
