const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const icon=d=>'<svg viewBox="0 0 24 24"><path d="'+d+'"/></svg>'
const number=i=>String(i+1).padStart(2,'0')
function draw(data,preview=false){
 const {identity:b,home:h,contact:c}=data, root=document.documentElement
 for(let k of ['blue','paper','ink'])if(/^#[0-9a-f]{6}$/i.test(b[k]))root.style.setProperty('--'+k,b[k])
 const media=s=>esc(/^(logo.svg|velor.png|media\/[\w.-]+)$/.test(s)?(s.startsWith('media/')&&(preview||usesGitMirror())?rawAsset(s):s):/^data:(image|video)\/[\w+.-]+;base64,/.test(s)?s:'')
 const logo=media(b.logo)||'logo.svg'
 root.style.setProperty('--logo',b.logo==='logo.svg'?'url("mark.svg")':'url("'+logo+'")')
 document.title=b.title; document.querySelector('meta[name=description]').content=b.description
 document.querySelector('link[rel=icon]').href=logo
 let sections=Object.entries(data).filter(([k,v])=>!['identity','home','contact'].includes(k)&&!v.hidden)
 let word='<svg class="word" viewBox="0 0 1000 125" aria-label="'+esc(b.name)+'"><text x="-5" y="117" font-size="160" textLength="1000" lengthAdjust="spacingAndGlyphs">'+esc(b.name)+'</text></svg>'
 let link=(id,label,sub='')=>'<a class="pill '+(sub?'primary':'')+'" href="#'+id+'"><span>'+esc(label)+(sub?'<small>'+esc(sub)+'</small>':'')+'</span><b>→</b></a>'
 const part=([key,v])=>'<section class="reveal" id="'+esc(key)+'"><div class="grid"><div class="label">'+esc(v.label)+'</div><div><h2>'+esc(v.heading)+'</h2>'+
 (v.body?'<p>'+esc(v.body)+'</p>':'')+(key==='work'?'':(v.items||[]).map((item,i)=>'<details name="'+esc(key)+'" '+(!i&&key==='process'?'open':'')+'><summary><small>'+number(i)+'</small>'+esc(item.title)+'</summary><p>'+esc(item.body)+'</p></details>').join(''))+'</div></div>'+
 (key==='work'?v.items.map(item=>'<article class="project"><div>'+(item.video?'<video controls playsinline preload="none" poster="'+media(item.image)+'" src="'+media(item.video)+'"></video>':item.image?'<img loading="lazy" alt="'+esc(item.title)+'" src="'+media(item.image)+'">':'')+'</div><div><small>'+esc(item.type)+'</small><h3>'+esc(item.title)+'</h3><p>'+esc(item.body)+'</p></div></article>').join(''):'')+'</section>'
 document.querySelector('main').innerHTML=(preview?'':'<div class="intro"><img src="'+logo+'" alt=""><span>'+esc(b.name)+'</span></div>')+
 '<header><a href="#top" class="brand"><img src="'+logo+'" alt="">'+esc(b.name)+'</a><nav><a aria-label="Contact" href="#contact">'+icon('M3 5h18v14H3z M3 6l9 7 9-7')+'</a>'+(data.studio.hidden?'':'<a aria-label="About" href="#studio">'+icon('M5 21a7 7 0 0 1 14 0 M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0')+'</a>')+'<button aria-expanded="false">'+icon('M3 9h18M3 15h18')+'<span>'+esc(h.menu)+'</span></button></nav></header><aside inert>'+
 [...sections,['contact',c]].map(([k,v],i)=>'<a href="#'+esc(k)+'"><small>'+number(i)+'</small>'+esc(v.label)+'</a>').join('')+'</aside>'+
 '<div class="hero"><div class="art"></div><div class="copy"><div class="meta"><span>'+esc(h.availability)+'</span><span>'+esc(h.location)+'</span><time></time></div><h1>'+esc(h.headline)+' <span>'+esc(h.intro)+'</span></h1><div class="row">'+link('contact',h.primary,h.subtitle)+(data.work.hidden?'':link('work',h.secondary))+'</div></div>'+word+'</div>'+
 sections.map(part).join('')+'<footer id="contact"><h2>'+esc(c.heading)+'</h2><p>'+esc(c.prompt)+'</p><div class="links">'+(c.email?'<a href="mailto:'+esc(c.email)+'?subject=Project%20brief">'+esc(c.email)+' ↗</a>':'')+(c.instagram?'<a href="https://instagram.com/'+encodeURIComponent(c.instagram.replace(/^@/,'').replace(/^https?:\/\/(www\.)?instagram.com\//,'').split('/')[0])+'">Instagram ↗</a>':'')+'<button>'+esc(c.copy)+'</button></div>'+word+'<div class="foot">© '+new Date().getFullYear()+' '+esc(b.name)+'<a href="#top">'+esc(c.back)+' ↑</a></div></footer>'
 const q=s=>document.querySelector(s),menu=q('nav button'),aside=q('aside')
 function toggle(open){aside.inert=!open;aside.classList.toggle('open',open);menu.setAttribute('aria-expanded',open);menu.querySelector('span').textContent=open?'Close':h.menu}
 menu.onclick=()=>toggle(aside.inert);aside.onclick=()=>toggle(false)
 document.onkeydown=e=>{if(e.key==='Escape')toggle(false)}
 document.querySelectorAll('header a').forEach(a=>a.onclick=()=>toggle(false))
 q('.links button').onclick=async e=>{let t='Brand & product\n\nAudience\n\nFilm idea\n\nPlatforms & duration\n\nBudget & deadline\n\nContact details',el=e.currentTarget;try{await navigator.clipboard.writeText(t);el.textContent='Brief copied'}catch{prompt('Copy this brief',t)}}
 const clock=()=>q('time').textContent=new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Kolkata'})+' IST'
 clock();clearInterval(window.timer);window.timer=setInterval(clock,30000)
 if(preview)root.style.scrollBehavior='auto';if(!preview&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
 const art=q('.art');q('.hero').onpointermove=e=>art.style.transform='translate('+(e.clientX/innerWidth-.5)*28+'px,'+(e.clientY/innerHeight-.5)*28+'px)'
 let obs=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.remove('pending');obs.unobserve(e.target)}}))
 document.querySelectorAll('.reveal').forEach(s=>{s.classList.add('pending');obs.observe(s)})
 }
}
function usesGitMirror() {
  return location.hostname.endsWith('.chatgpt.site')
}

async function loadStudio() {
  if (usesGitMirror()) {
    try {
      const response = await fetch(rawAsset('content.json'), {
        cache: 'no-cache',
        signal: AbortSignal.timeout(3000)
      })
      if (response.ok) {
        const content = await response.json()
        draw(content)
        return
      }
    } catch {
      // The deployed copy keeps the studio available while GitHub is unreachable.
    }
  }
  const response = await fetch('content.json', {cache: 'no-cache'})
  if (!response.ok) throw new Error('The studio content could not be loaded.')
  draw(await response.json())
}

if (window.parent !== window && location.search === '?preview') {
  addEventListener('message', event => {
    if (event.source !== parent || event.origin !== location.origin || !event.data?.site) return
    draw(event.data.site, true)
    document.getElementById(event.data.section)?.scrollIntoView({behavior: 'instant'})
  })
} else {
  loadStudio().catch(() => {
    const message = document.createElement('p')
    message.textContent = 'The studio could not load. Please refresh to try again.'
    document.querySelector('main').append(message)
  })
}
