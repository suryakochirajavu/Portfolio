const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const icon=d=>'<svg viewBox="0 0 24 24"><path d="'+d+'"/></svg>'
const number=i=>String(i+1).padStart(2,'0')
function draw(data,preview=false){
 const {identity:b,home:h,contact:c}=data, root=document.documentElement
 applyTheme(b, preview)
 const media=s=>esc(/^(logo\.svg|mark\.svg|velor\.png|media\/[\w.-]+)$/.test(s)?(s.startsWith('media/')&&(preview||usesGitMirror())?rawAsset(s):s):/^data:(image|video)\/[\w+.-]+;base64,/.test(s)?s:'')
 const logo=media(b.logo)||'logo.svg'
 const mark = media(h.backgroundLogo) || 'mark.svg'
 root.style.setProperty('--logo','url("'+mark+'")')
 root.style.setProperty('--scale',Math.max(.4,Math.min(1.4,Number(h.logoScale || 100)/100)))
 root.style.setProperty('--dot-size',Math.max(.5,Math.min(1.7,Number(h.dotSize || 100)/100)))
 root.classList.toggle('clearScroll',b.scrollBlur===false)
 root.classList.toggle('noStatus',h.showAvailability===false)
 root.classList.toggle('noLocation',h.showLocation===false)
 root.style.setProperty('--heading-size',Math.min(1.35,Math.max(.7,Number(b.headingSize||100)/100)))
 root.style.setProperty('--radius',Math.min(60,Math.max(0,Number(b.rounding??16)))+'px')
 root.style.setProperty('--typeface',['Arial','Georgia','Articulat'].includes(b.typeface)?b.typeface:'Articulat')
 root.classList.toggle('plain',h.showGrid === false)
 root.classList.toggle('noClock',h.showClock === false)
 root.classList.toggle('tiles',data.work.layout==='Grid')
 root.classList.toggle('solid',h.logoStyle==='Solid')
 root.classList.toggle('noMark',h.logoStyle==='Hidden')
 document.title=b.title; document.querySelector('meta[name=description]').content=b.description
 document.querySelector('link[rel=icon]').href=logo
 let sections=Object.entries(data).filter(([k,v])=>!['identity','home','contact'].includes(k)&&!v.hidden)
 let word='<svg class="word" viewBox="0 0 1000 125" aria-label="'+esc(b.displayName || b.name)+'"><text x="-5" y="117" font-size="160" textLength="1000" lengthAdjust="spacingAndGlyphs">'+esc(b.displayName || b.name)+'</text></svg>'
 let link=(id,label,sub='')=>'<a class="pill '+(sub?'primary':'')+'" href="#'+id+'"><span>'+esc(label)+(sub?'<small>'+esc(sub)+'</small>':'')+'</span><b>→</b></a>'
 const part=([key,v])=>'<section class="reveal" id="'+esc(key)+'"><div class="grid"><div class="label">'+esc(v.label)+'</div><div><h2>'+esc(v.heading)+'</h2>'+
 (v.body?'<p>'+esc(v.body)+'</p>':'')+(key==='work'?'':(v.items||[]).map((item,i)=>'<details name="'+esc(key)+'" '+(!i&&key==='process'?'open':'')+'><summary><small>'+number(i)+'</small>'+esc(item.title)+'</summary><p>'+esc(item.body)+'</p></details>').join(''))+'</div></div>'+
 (key==='work'?projectList(v,media):'')+'</section>'
 document.querySelector('main').innerHTML=(preview||b.introEnabled===false?'':'<div class="intro"><img src="'+logo+'" alt=""><span>'+esc(b.name)+'</span></div>')+
 '<header><a href="#top" class="brand"><img src="'+logo+'" alt="">'+esc(b.name)+'</a><nav><a aria-label="Contact" href="#contact">'+icon('M3 5h18v14H3z M3 6l9 7 9-7')+'</a>'+(data.studio.hidden?'':'<a aria-label="About" href="#studio">'+icon('M5 21a7 7 0 0 1 14 0 M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0')+'</a>')+'<button class="theme" aria-label="Switch theme"></button><button class="menu" aria-expanded="false">'+icon('M3 9h18M3 15h18')+'<span>'+esc(h.menu)+'</span></button></nav></header><aside inert>'+
 [...sections,['contact',c]].map(([k,v],i)=>'<a href="#'+esc(k)+'"><small>'+number(i)+'</small>'+esc(v.label)+'</a>').join('')+'</aside>'+
 '<div class="hero"><div class="art"></div><div class="copy"><div class="meta"><span>'+esc(h.availability)+'</span><span>'+esc(h.location)+'</span><time></time></div><h1>'+esc(h.headline)+' <span>'+esc(h.intro)+'</span></h1><div class="row">'+link('contact',h.primary,h.subtitle)+(data.work.hidden?'':link('work',h.secondary))+'</div></div>'+word+'</div>'+
 sections.map(part).join('')+'<footer id="contact"><h2>'+esc(c.heading)+'</h2><p>'+esc(c.prompt)+'</p><div class="links">'+contactLinks(c)+'<button>'+esc(c.copy)+'</button></div>'+word+'<div class="foot">© '+new Date().getFullYear()+' '+esc(b.name)+'<a href="#top">'+esc(c.back)+' ↑</a></div></footer>'
 const q=s=>document.querySelector(s),menu=q('nav .menu'),aside=q('aside')
 function toggle(open){aside.inert=!open;aside.classList.toggle('open',open);menu.setAttribute('aria-expanded',open);menu.querySelector('span').textContent=open?(h.close||'Close'):h.menu}
 menu.onclick=()=>toggle(aside.inert);aside.onclick=()=>toggle(false)
 document.onkeydown=e=>{if(e.key==='Escape')toggle(false)}
 document.querySelectorAll('header a').forEach(a=>a.onclick=()=>toggle(false))
 q('.links button').onclick=async e=>{let t=c.brief||'Brand & product\n\nAudience\n\nFilm idea\n\nPlatforms & duration\n\nBudget & deadline\n\nContact details',el=e.currentTarget;try{await navigator.clipboard.writeText(t);el.textContent=c.copied||'Brief copied'}catch{prompt('Copy this brief',t)}}
 const clock=()=>q('time').textContent=new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Kolkata'})+' IST'
 clock();clearInterval(window.timer);window.timer=setInterval(clock,30000)
 setupGallery(data.work,media)
 const themeButton=q('.theme')
 function updateIcon(){
   themeButton.innerHTML=root.dataset.theme==='dark'
     ? icon('M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0')
     : icon('M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z')
   themeButton.setAttribute('aria-label',root.dataset.theme==='dark'?'Light mode':'Dark mode')
 }
 updateIcon()
 themeButton.onclick=()=>{
   const next=root.dataset.theme==='dark'?'Light':'Dark'
   if(!preview)try{localStorage.setItem('ape-appearance',next)}catch{}
   applyTheme(b,preview,next)
   updateIcon()
   window.dispatchEvent(new Event('ape-theme'))
 }
 studioMotion(mark, preview)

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

function applyTheme(brand,preview,choice) {
  const root=document.documentElement
  if (!choice && !preview) {
    try { choice=localStorage.getItem('ape-appearance') } catch {}
  }
  const mode=choice || brand.theme || 'System'
  const dark=mode==='Dark' || (mode==='System' && matchMedia('(prefers-color-scheme: dark)').matches)
  root.dataset.theme=dark?'dark':'light'
  const palette={
    blue:dark?brand.darkBlue:brand.blue,
    paper:dark?brand.darkPaper:brand.paper,
    ink:dark?brand.darkInk:brand.ink,
    work:brand.workColor, footer:brand.footerColor
  }
  for(const [key,color] of Object.entries(palette)){
    if(/^#[0-9a-f]{6}$/i.test(color)) root.style.setProperty('--'+key,color)
  }
}

function webLink(url,label){
  if(!url || !label) return ''
  try {
    const parsed=new URL(url)
    if(!['https:','http:'].includes(parsed.protocol)) return ''
    return '<a target="_blank" rel="noopener noreferrer" href="'+esc(parsed.href)+'">'+esc(label)+' ↗</a>'
  } catch { return '' }
}

function contactLinks(contact){
  const email=contact.email?'<a href="mailto:'+esc(contact.email)+'?subject='+encodeURIComponent(contact.subject||'Project brief')+'">'+esc(contact.email)+' ↗</a>':''
  const handle=contact.instagram?.replace(/^https?:\/\/(www\.)?instagram.com\//i,'').replace(/^@/,'').split(/[/?#]/)[0]
  const instagram=handle?webLink('https://www.instagram.com/'+encodeURIComponent(handle)+'/','Instagram'):''
  return email+instagram+(contact.links||[]).map(link=>webLink(link.url,link.label)).join('')
}

function pieces(project){
  const gallery=project.gallery||[]
  const hasCover=gallery.some(item=>item.image && item.image===project.image && !item.video)
  return (hasCover && !project.video ? gallery : [project,...gallery]).filter(item=>item.image||item.video)
}

function artwork(item,media,title){
  if(!item)return ''
  if(item.video)return '<video controls playsinline preload="metadata" poster="'+media(item.image)+'" src="'+media(item.video)+'"></video>'
  return '<img loading="lazy" alt="'+esc(item.caption||title)+'" src="'+media(item.image)+'">'
}

function projectList(work,media){
  return '<div class="projects">'+work.items.map((project,index)=>{
    if(project.hidden)return ''
    const items=pieces(project)
    const opener=items.length?'<button class="view" data-project="'+index+'">'+esc(work.view||'View project')+' <span>↗</span></button>':''
    const cover=project.image?{image:project.image}:items[0]
    return `<article class="project" id="project-${index}">
      <div class="poster">${artwork(cover,media,project.title)}</div>
      <div><small>${esc(project.type)}</small><h3>${esc(project.title)}</h3>
      <p>${esc(project.body)}</p><p class="credit">${esc(project.credit)}</p>
      <div class="projectActions">${opener}${webLink(project.website,work.visit||'Visit website')}</div></div>
    </article>`
  }).join('')+'</div>'
}

function setupGallery(work,media) {
  const viewer=document.createElement('dialog')
  viewer.className='gallery'
  viewer.setAttribute('aria-label','Project gallery')
  viewer.innerHTML='<div class="controls"><strong></strong><button aria-label="Close gallery">×</button></div><figure></figure><div class="controls"><button aria-label="Previous work">←</button><span></span><button aria-label="Next work">→</button></div>'
  document.querySelector('main').append(viewer)
  const [close,previous,next]=viewer.querySelectorAll('button')
  const figure=viewer.querySelector('figure')
  let items,index,title
  function show(n) {
    index=(n+items.length)%items.length
    const item=items[index]
    figure.innerHTML=artwork(item,media,title)+'<figcaption>'+esc(item.caption||'')+'</figcaption>'
    viewer.querySelector('span').textContent=(index+1)+' / '+items.length
    previous.disabled=next.disabled=items.length<2
  }
  previous.onclick=()=>show(index-1)
  next.onclick=()=>show(index+1)
  close.onclick=()=>viewer.close()
  viewer.onclose=()=>figure.replaceChildren()
  viewer.onkeydown=event=>{
    if(event.target.tagName==='VIDEO')return
    if(event.key==='ArrowLeft')previous.click()
    if(event.key==='ArrowRight')next.click()
  }
  document.querySelectorAll('[data-project]').forEach(button=>{
    button.onclick=()=>{
      const project=work.items[Number(button.dataset.project)]
      document.querySelectorAll('video').forEach(video=>video.pause())
      title=project.title
      items=pieces(project)
      viewer.querySelector('strong').textContent=title
      show(0)
      viewer.showModal()
    }
    const img=button.closest('article').querySelector('img')
    if(img)img.onclick=()=>button.click()
  })
}
