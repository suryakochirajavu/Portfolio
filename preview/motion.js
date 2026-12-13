function animateMark(art, source) {
  const hero = art.closest('.hero')
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  const image = new Image()
  const padding = 150
  const pointer = {x: Infinity, y: Infinity}
  let dots = []
  let width, spacing, radius, frame, previous, resize
  let stopped = false
  const dotScale = Number(getComputedStyle(art).getPropertyValue('--dot-size')) || 1

  function tick(time) {
    frame = 0
    const step = Math.min(1.5, (time - previous) / 16.67 || 1)
    previous = time
    const damping = Math.pow(0.72, step)
    context.clearRect(-padding, -padding, width + 2 * padding, width + 2 * padding)
    const size = spacing * 0.55 * dotScale
    let moving = false
    for (const dot of dots) {
      const dx = dot.homeX - pointer.x
      const dy = dot.homeY - pointer.y
      let x = dot.homeX
      let y = dot.homeY
      if (dx * dx + dy * dy < radius * radius) {
        const distance = Math.hypot(dx, dy)
        const angle = Math.atan2(dy, dx)
        const edge = radius * (0.65 + 0.35 * distance / radius)
        x = pointer.x + Math.cos(angle) * edge
        y = pointer.y + Math.sin(angle) * edge
      }
      dot.vx = (dot.vx + (x - dot.x) * 0.14 * step) * damping
      dot.vy = (dot.vy + (y - dot.y) * 0.14 * step) * damping
      dot.x += dot.vx * step
      dot.y += dot.vy * step
      if (Math.abs(x-dot.x)+Math.abs(y-dot.y)+Math.abs(dot.vx)+Math.abs(dot.vy) > 0.08) {
        moving = true
      } else {
        dot.x = x
        dot.y = y
        dot.vx = dot.vy = 0
      }
      context.fillRect(dot.x - size / 2, dot.y - size / 2, size, size)
    }
    if (moving) schedule()
  }
  function schedule() {
    if (!frame && !stopped) frame = requestAnimationFrame(tick)
  }
  function build() {
    width = art.clientWidth
    if (!width) return
    const ratio = Math.min(devicePixelRatio || 1, 2)
    const extent = width + 2 * padding
    canvas.width = canvas.height = Math.round(extent * ratio)
    canvas.style.width = canvas.style.height = extent + 'px'
    context.setTransform(ratio,0,0,ratio,padding * ratio,padding * ratio)
    context.fillStyle = getComputedStyle(art).getPropertyValue('--blue').trim()
    const mask = document.createElement('canvas')
    mask.width = mask.height = width
    const sample = mask.getContext('2d')
    const scale = width / Math.max(image.naturalWidth, image.naturalHeight)
    const w = image.naturalWidth * scale
    const h = image.naturalHeight * scale
    sample.drawImage(image, (width-w)/2, (width-h)/2, w, h)
    const pixels = sample.getImageData(0,0,width,width).data
    spacing = Math.max(3, Math.round(width / 165))
    radius = Math.min(180, width * 0.27)
    dots = []
    for (let y=1; y<width; y+=spacing) {
      for (let x=1; x<width; x+=spacing) {
        if (pixels[4*(y*width+x)+3] > 126) {
          dots.push({homeX:x,homeY:y,x,y,vx:0,vy:0})
        }
      }
    }
    art.classList.add('interactive')
    schedule()
  }
  function move(event) {
    const bounds = art.getBoundingClientRect()
    pointer.x = (event.clientX - bounds.left) * width / bounds.width
    pointer.y = (event.clientY - bounds.top) * width / bounds.width
    schedule()
  }
  function reset() {
    pointer.x = pointer.y = Infinity
    schedule()
  }
  image.onload = () => {
    if (stopped) return
    canvas.setAttribute('aria-hidden','true')
    art.append(canvas)
    window.addEventListener('ape-theme',build)
    resize = new ResizeObserver(build)
    resize.observe(art)
    hero.onpointermove = hero.onpointerdown = move
    hero.onpointerleave = hero.onpointercancel = reset
    hero.onpointerup = event => { if (event.pointerType !== 'mouse') reset() }
    window.addEventListener('scroll',reset,{passive:true})
  }
  image.crossOrigin = 'anonymous'
  image.src = source
  return () => {
    stopped = true
    cancelAnimationFrame(frame)
    window.removeEventListener('ape-theme',build)
    resize?.disconnect()
    window.removeEventListener('scroll',reset)
  }
}

let disposeMark
function studioMotion(logo,preview) {
  disposeMark?.()
  const root = document.documentElement
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  if (preview) root.style.scrollBehavior = 'auto'
  if (reduced) return
  if (!document.documentElement.matches('.solid,.noMark')) disposeMark = animateMark(document.querySelector('.art'),logo)
  if (preview) return
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.remove('pending')
        observer.unobserve(entry.target)
      }
    }
  }, {rootMargin:'0px 0px -4% 0px'})
  document.querySelectorAll('.grid > div, .project, footer > h2').forEach(element => {
    element.classList.add('reveal','pending')
    observer.observe(element)
  })
  let last = scrollY
  let rest
  function scroll() {
    const speed = Math.abs(scrollY - last)
    last = scrollY
    root.classList.toggle('scrolled',last > 24)
    root.style.setProperty('--motion-blur',Math.min(2.4, speed * 0.06)+'px')
    clearTimeout(rest)
    rest = setTimeout(() => root.style.setProperty('--motion-blur','0px'),80)
  }
  window.addEventListener('scroll',scroll,{passive:true})
  scroll()
}
