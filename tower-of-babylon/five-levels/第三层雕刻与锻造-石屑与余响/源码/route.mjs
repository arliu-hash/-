const {sin,cos,hypot,atan2,PI,abs,max,min}=Math
const P=(r,a)=>[r*sin(a),-r*cos(a)]
export function floor(x,y){
 let r=hypot(x,y),a=atan2(x,-y)
 if(r>30)return 2.4*max(0,min(1,(1.26-a)/.204))
 return 2.4+(r>9&&r<23.91?.053:.013)
}
export function can(x,y){
 let r=hypot(x,y),a=atan2(x,-y)
 if(y>=-2.92&&y<.11&&abs(x-37)<.83)return true
 if(y< -2.58&&a>-.069&&a<1.51&&r>=35.63&&r<=40.05){
 for(let t of [.37,.918,1.341])if(abs(t-a)<.048&&r>37.86)return false
 if(a<.051&&r<36&&abs(x)>2.7)return false
 return true
 }
 if(y< -25&&y>=-38.7&&abs(x)<2.76)return true
 if(y>=25&&y<28.45&&abs(x)<.78)return true
 if(r>24.03&&r<26.07)return true
 if(r>=8.135&&r<=8.86)return true
 if(min(abs(x),abs(y))<1.185&&r>8.25&&r<25.5)return true
 return false
}
export const route=[[37,-1],[37,-3]]
for(let j=0;j<=90;j++)route.push(P(37,1.48*(1-j/90)))
route.push([0,-32],[0,-26],[0,-16],[0,-8.55])
for(let j=1;j<=52;j++)route.push(P(8.55,PI*j/52))
route.push([0,16],[0,24.89])
for(let i=1;i<=116;i++)route.push(P(24.89,PI+2*PI*i/116))
route.push([0,27.5])
let n=0
const ds=route.map(([x,y],i)=>i?n+=hypot(x-route[i-1][0],y-route[i-1][1]):0)
export const total=n,ringStart=ds[ds.length-118]
export function along(d){
 d=max(0,min(d,n))
 let i=max(1,ds.findIndex(x=>x>=d)),t=(d-ds[i-1])/(ds[i]-ds[i-1])
 return route[i].map((x,j)=>route[i-1][j]*(1-t)+x*t)
}
