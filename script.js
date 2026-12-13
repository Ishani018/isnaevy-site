(function(){var y=document.getElementById('year');if(y)y.textContent=new Date().getFullYear()})();
document.querySelectorAll('[data-carousel]').forEach(function(c){
  var track=c.querySelector('.carousel-track'),n=track.children.length,dots=c.querySelector('.carousel-dots'),i=0,timer,startX=null;
  for(var k=0;k<n;k++){var b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Go to screenshot '+(k+1));(function(k){b.onclick=function(){go(k);restart()}})(k);dots.appendChild(b)}
  function go(x){i=(x+n)%n;track.style.transform='translateX(-'+i*100+'%)';[].forEach.call(dots.children,function(d,j){d.classList.toggle('active',j===i)})}
  function restart(){clearInterval(timer);timer=setInterval(function(){go(i+1)},5000)}
  c.querySelector('.prev').onclick=function(){go(i-1);restart()};
  c.querySelector('.next').onclick=function(){go(i+1);restart()};
  c.addEventListener('touchstart',function(e){startX=e.touches[0].clientX},{passive:true});
  c.addEventListener('touchend',function(e){if(startX===null)return;var d=e.changedTouches[0].clientX-startX;if(Math.abs(d)>40){go(i+(d<0?1:-1));restart()}startX=null});
  go(0);restart();
});
(function(){
  var v=document.querySelector('[data-eleven-video]'),btn=document.querySelector('[data-eleven-toggle]');
  if(!v||!btn)return;
  var rm=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)'),userPaused=!!(rm&&rm.matches),inView=false;
  function sync(){var p=v.paused;btn.setAttribute('data-state',p?'paused':'playing');btn.setAttribute('aria-label',p?'Play preview':'Pause preview')}
  function play(){var r=v.play();if(r&&r.catch)r.catch(function(){sync()})}
  function update(){if(inView&&!userPaused)play();else v.pause()}
  v.addEventListener('play',sync);v.addEventListener('pause',sync);
  btn.hidden=false;sync();
  btn.addEventListener('click',function(){userPaused=!v.paused;if(userPaused)v.pause();else play()});
  if('IntersectionObserver' in window){new IntersectionObserver(function(e){inView=e[0].isIntersecting;update()},{threshold:.35}).observe(v)}else{inView=true;update()}
})();

/* Scroll reveal for elements marked .reveal (currently just the
   homepage content sections). No-ops everywhere else. */
(function(){
  var els = document.querySelectorAll('.reveal');
  if(!els.length) return;
  if(!('IntersectionObserver' in window) || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)){
    els.forEach(function(el){ el.classList.add('is-visible') });
    return;
  }
  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(entry){
      if(entry.isIntersecting){
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: .15, rootMargin: '0px 0px -40px 0px' });
  els.forEach(function(el){ io.observe(el) });
})();

/* Dark mode toggle (shares the homepage's saved choice) and big-screen scaling */
(function(){
  var root=document.documentElement;
  try{localStorage.removeItem('isnaevy-theme')}catch(e){}
  var btn=document.getElementById('mode-btn');
  if(btn){
    var sync=function(){btn.setAttribute('aria-pressed',root.getAttribute('data-mode')==='dark')};
    btn.addEventListener('click',function(){
      var dark=root.getAttribute('data-mode')!=='dark';
      if(dark)root.setAttribute('data-mode','dark');else root.removeAttribute('data-mode');
      try{localStorage.setItem('isnaevy-mode',dark?'dark':'light')}catch(e){}
      sync();
    });
    sync();
  }
  function fit(){
    var z=window.innerWidth>=900?Math.min(1.5,Math.max(1,window.innerWidth/1280)):1;
    root.style.setProperty('--z',z.toFixed(3));
  }
  fit();
  window.addEventListener('resize',fit);
})();
