// Christmas on the main menu: falling snow, a string of lights and snow on the panels. It costs nothing while the menu is hidden.
const CALM=matchMedia('(prefers-reduced-motion:reduce)'),COLORS=['#ff5a48','#ffce5a','#4fdc84','#64b4ff']
export function decorate(menu,awake){
 menu.classList.add('festive')
 const lights=document.createElement('div');lights.className='bulbs';lights.setAttribute('aria-hidden','true')
 // Each swag is one short drawing, repeated across the header.
 lights.innerHTML=Array.from({length:14},(_,s)=>'<svg viewBox="0 0 200 34"><path d="M0 2Q100 32 200 2" fill="none" stroke="#1d2a22" stroke-width="1.6"/>'+[0,1,2,3,4].map(i=>{const t=(i+.5)/5,y=2+60*t*(1-t);return '<g class="'+((i+s)%2?'odd':'')+'" fill="'+COLORS[(i+s)%4]+'"><circle cx="'+200*t+'" cy="'+(y+6)+'" r="9" opacity=".2"/><ellipse cx="'+200*t+'" cy="'+(y+6)+'" rx="3" ry="4.6"/></g><path d="M'+(200*t-1.8)+' '+y+'h3.6v2.6h-3.6z" fill="#1d2a22"/>'}).join('')+'</svg>').join('')
 menu.querySelector('header').after(lights)
 const c=document.createElement('canvas'),x=c.getContext('2d');c.className='snowfall';c.setAttribute('aria-hidden','true');menu.querySelector('.shade').after(c)
 const flakes=Array.from({length:110},()=>({x:Math.random(),y:Math.random(),z:Math.random()**2,p:Math.random()*6.3}));let last=0,drawn=''
 const tick=()=>{
  const seen=!document.hidden&&awake(),still=CALM.matches,size=innerWidth+'x'+innerHeight
  if(seen&&!(still&&drawn===size)){
   if(drawn!==size){drawn=size;c.width=innerWidth;c.height=innerHeight}
   const now=performance.now()/1000,dt=Math.min(.1,now-last),h=c.height;last=now;x.clearRect(0,0,c.width,h);x.fillStyle='#fff'
   for(const f of flakes){
    if(!still){f.y+=dt*(.035+.075*f.z);f.x+=dt*(.008+.012*Math.sin(now*.7+f.p));if(f.y>1.02){f.y=-.02;f.x=Math.random()}if(f.x>1.02)f.x=-.02}
    x.globalAlpha=.25+.5*f.z;x.beginPath();x.arc(f.x*c.width,f.y*h,h/900*(1+3*f.z),0,6.3);x.fill()
   }
  }
  // Thirty frames a second is plenty for snow.
  setTimeout(()=>seen&&!still?requestAnimationFrame(tick):tick(),seen&&!still?24:400)
 }
 tick()
}
