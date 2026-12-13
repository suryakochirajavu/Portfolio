const $=s=>document.querySelector(s),on=(id,fn)=>$('#'+id).onclick=fn,frame=$('iframe'),pick=$('#section'),fields=$('#fields'),modal=$('dialog')
let site,defaults,historyStack=[],dirty=false,token='',head='',base='',paths=new Set(),busy=false
const labels={identity:'Brand & SEO',home:'Homepage',studio:'Studio',process:'How it works',work:'Projects',services:'Services',faq:'FAQ',contact:'Contact & social links'}
function status(s){$('#status').textContent=s}
function preview(){
 if(!site)return
 frame.contentWindow.postMessage({site,section:['identity','home'].includes(pick.value)?'top':pick.value==='work' && selected>=0?'project-'+selected:pick.value},location.origin)
}
frame.onload=preview
function remember(){
 historyStack.push(structuredClone(site));if(historyStack.length>15)historyStack.shift()
 dirty=true;status('Unpublished changes · Export a draft before closing this tab.')
}
function el(tag,parent,txt){const n=document.createElement(tag);if(txt)n.textContent=txt;parent.append(n);return n}
function button(parent,name,fn){let b=el('button',parent,name);b.onclick=()=>{remember();fn();render()};return b}
function swap(a,i,j){[a[i],a[j]]=[a[j],a[i]]}
function arrows(bar,arr,i,done=()=>{}){
 if(i>0)button(bar,'↑',()=>{swap(arr,i,i-1);done()})
 if(i<arr.length-1)button(bar,'↓',()=>{swap(arr,i,i+1);done()})
}
let selected = -1
const newPiece = {image:'',video:'',caption:''}
const newLink = {label:'',url:''}
const newProject = {title:'New project',type:'',body:'',image:'',video:'',gallery:[],hidden:false,website:'',credit:''}
const choices = {typeface:['Articulat','Arial','Georgia'],theme:['System','Light','Dark'],logoStyle:['Interactive dots','Solid','Hidden'],layout:['Feature','Grid']}
const captions = {
  showAvailability:'Show availability',showLocation:'Show location',scrollBlur:'Blur on scroll',
  rounding:'Project corner radius (px)',headingSize:'Headline size (%)',visit:'Website button label',
  backgroundLogo:'Homepage background logo',logo:'Header, intro & favicon',displayName:'Large wordmark',
  logoScale:'Logo size (%)',dotSize:'Dot size (%)',showClock:'Show local time',showGrid:'Show dotted background',
  introEnabled:'Show opening animation',theme:'Default appearance',blue:'Accent',ink:'Text',paper:'Background',
  darkBlue:'Dark accent',darkInk:'Dark text',darkPaper:'Dark background',workColor:'Projects background',
  footerColor:'Contact background',image:'Image / video poster',video:'Video',hidden:'Hide project',
  subject:'Email subject',brief:'Project brief template',copied:'Copy confirmation',url:'URL',close:'Close menu'
}
function editField(parent,obj,k) {
  const value=obj[k]
  const label=el('label',parent,captions[k] || k[0].toUpperCase()+k.slice(1))
  if(['image','logo','video','backgroundLogo'].includes(k)){
    if(value){
      const media=el(k==='video'?'video':'img',label)
      media.src=value.startsWith('data:')?value:value.startsWith('media/')?rawAsset(value,head||publishing.branch):'preview/'+value
      media.controls=true
    }
    const input=el('input',label)
    input.type='file'
    input.accept=k==='video'?'video/mp4,video/webm':'image/png,image/jpeg,image/webp'
    input.onchange=async()=>{
      const file=input.files[0]
      if(!file)return
      try{
        const uri=await readMedia(file,input.accept)
        remember()
        obj[k]=uri
        render()
      } catch(error){status(error.message)}
    }
    if(k==='backgroundLogo')el('p',parent,'Use a transparent PNG or WebP for the dotted silhouette.')
    const original={logo:'logo.svg',backgroundLogo:'mark.svg'}[k] || ''
    if(value && value!==original)button(parent,original?'Restore APE logo':'Remove '+k,()=>obj[k]=original)
    return
  }
  const multiline=['body','description','intro','prompt','brief','caption'].includes(k)
  const input=el(choices[k]?'select':multiline?'textarea':'input',label)
  if(choices[k])for(const option of choices[k])input.add(new Option(option,option))
  if(multiline)input.rows=4
  if(['paper','ink','blue','darkBlue','darkPaper','darkInk','workColor','footerColor'].includes(k))input.type='color'
  if(['logoScale','dotSize','headingSize','rounding'].includes(k)){
    input.type='range'
    input.min=({dotSize:50,logoScale:40,headingSize:70,rounding:0})[k]
    input.max=({dotSize:170,logoScale:140,headingSize:135,rounding:60})[k]
  }
  if(typeof value==='boolean'){
    input.type='checkbox'
    input.checked=value
  }else input.value=value
  input.oninput=()=>{
    remember()
    obj[k]=input.type==='checkbox'?input.checked:input.value
    preview()
  }
}
async function readMedia(file,accept) {
  if(file.size>25*1024*1024 || !accept.split(',').includes(file.type))throw Error('Choose PNG, JPEG, WebP, MP4 or WebM files up to 25 MB each.')
  return 'data:'+file.type+';base64,'+await asBase64(file)
}
function openProject(index){
  selected=index
  render('work')
  $('aside').scrollTop=0
}
function projectEditor(project) {
  const back=el('button',fields,'← All projects')
  back.onclick=()=>openProject(-1)
  el('h2',fields,project.title)
  for(const key of Object.keys(project))if(key!=='gallery')editField(fields,project,key)
  el('h2',fields,'More work')
  const upload=el('label',fields,'Add images or videos')
  const input=el('input',upload)
  input.type='file'
  input.multiple=true
  input.accept='image/png,image/jpeg,image/webp,video/mp4,video/webm'
  input.onchange=async()=>{
    try{
      const additions=[]
      for(const file of input.files){
        const uri=await readMedia(file,input.accept)
        additions.push({...newPiece,[file.type.startsWith('video/')?'video':'image']:uri})
      }
      if(additions.length){
        remember()
        project.gallery.push(...additions)
        render()
      }
    }catch(error){status(error.message)}
  }
  listEditor(project.gallery,'Design')
}
function listEditor(items,label){
  items.forEach((item,i)=>{
    const card=el('article',fields)
    const bar=el('div',card)
    bar.className='bar'
    el('b',bar,label+' '+(i+1))
    arrows(bar,items,i)
    button(bar,'Delete',()=>items.splice(i,1))
    for(const key of Object.keys(item))editField(card,item,key)
    if(label==='Design' && item.image){
      button(card,'Use as cover',()=>{
        const project=site.work.items[selected]
        if(project.image && !project.video && !items.some(other=>other.image===project.image)){
          items.unshift({...newPiece,image:project.image})
        }
        project.image=item.image
      })
    }
  })
}
function projects(items){
  const add=el('button',fields,'+ Add project')
  add.className='blue'
  add.onclick=()=>{
    remember()
    items.push(structuredClone(newProject))
    openProject(items.length-1)
  }
  items.forEach((item,i)=>{
    const card=el('article',fields)
    el('h3',card,item.title+(item.hidden?' (hidden)':''))
    if(item.image){
      const thumb=el('img',card)
      thumb.src=item.image.startsWith('media/')?rawAsset(item.image):item.image.startsWith('data:')?item.image:'preview/'+item.image
    }
    const bar=el('div',card)
    bar.className='bar'
    const edit=el('button',bar,'Edit project')
    edit.className='blue'
    edit.onclick=()=>openProject(i)
    arrows(bar,items,i)
    button(bar,'Delete',()=>items.splice(i,1))
    button(card,'Duplicate project',()=>items.splice(i+1,0,{...structuredClone(item),title:item.title+' copy'}))
  })
}
function render(key=pick.value||'home'){
  pick.replaceChildren()
  for(const name of Object.keys(site))pick.add(new Option(labels[name],name))
  pick.value=key
  fields.replaceChildren()
  const section=site[key]
  const order=Object.keys(site).filter(name=>!['identity','home','contact'].includes(name))
  if(key==='work' && section.items[selected]){
    projectEditor(section.items[selected])
    preview()
    return
  }
  selected=-1
  if(order.includes(key)){
    const bar=el('div',fields)
    bar.className='bar'
    el('b',bar,'Section order')
    arrows(bar,order,order.indexOf(key),()=>site=Object.fromEntries(['identity','home',...order,'contact'].map(name=>[name,site[name]])))
    button(bar,section.hidden?'Show':'Hide',()=>section.hidden=!section.hidden)
  }
  if(key==='work')projects(section.items)
  for(const name of Object.keys(section)){
    if(name==='links'){
      el('h2',fields,'Other platforms')
      listEditor(section.links,'Link')
      button(fields,'+ Add link',()=>section.links.push({...newLink}))
    }else if(!['items','hidden'].includes(name))editField(fields,section,name)
  }
  if(section.items && key!=='work'){
    listEditor(section.items,'Item')
    button(fields,'+ Add item',()=>section.items.push({title:'New item',body:''}))
  }
  preview()
}
pick.onchange=()=>{render();$('aside').scrollTop=0}
document.querySelectorAll('nav button').forEach((b,i,a)=>b.onclick=()=>{frame.classList.toggle('phone',i===1);a.forEach(x=>x.setAttribute('aria-pressed',x===b))})
on('undo',()=>{if(historyStack.length){site=historyStack.pop();dirty=true;render();status('Change undone · Unpublished changes')}})
on('export',()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(site,null,2)],{type:'application/json'}));a.download='ape-draft.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)})
function validate(d,t=defaults){
  if(Array.isArray(t)){
    if(!Array.isArray(d))throw Error('Invalid list')
    return d.forEach(item=>validate(item,t[0]))
  }
  if(typeof t!=='object'){
    if(typeof d!==typeof t)throw Error('Invalid field')
    return
  }
  if(!d||typeof d!=='object'||Object.keys(d).some(k=>!Object.hasOwn(t,k)&&k!=='hidden'))throw Error('Unexpected fields')
  for(const k in t){
    if(!Object.hasOwn(d,k))d[k]=structuredClone(t[k])
    if(k==='links')validate(d[k],[newLink])
    else if(k==='gallery')validate(d[k],[newPiece])
    else validate(d[k],t[k])
  }
}
function checkLinks(content){
  for(const link of content.contact.links){
    if(!link.label.trim() || !/^https?:\/\//i.test(link.url))throw Error('Each social link needs a name and a full https:// address.')
    new URL(link.url)
  }
}
on('import',()=>$('#file').click())
$('#file').onchange=async e=>{try{let d=JSON.parse(await e.target.files[0].text());validate(d);remember();site=d;render()}catch{status('Import failed. Select an APE draft JSON file.')}e.target.value=''}
window.onbeforeunload=e=>{if(dirty){e.preventDefault();e.returnValue=true}}
const branchRef = encodeURIComponent(publishing.branch)
const targetDescription = publishing.repository + ' · ' + publishing.branch +
  (publishing.directory ? ' / ' + publishing.directory : '')
$('#destination').textContent = targetDescription

async function api(path, method = 'GET', data) {
  const response = await fetch('https://api.github.com/repos/' + publishing.repository + '/' + path, {
    method,
    headers: {
      Authorization: 'Bearer ' + token,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json'
    },
    body: data === undefined ? undefined : JSON.stringify(data),
    cache: 'no-store'
  })
  if (response.ok) return response.json()
  if (response.status === 401) throw new Error('Your token is invalid or expired.')
  if (response.status === 404) throw new Error('Check the repository, publishing branch and token permissions.')
  const error = await response.json()
  throw new Error(error.message || 'GitHub returned HTTP ' + response.status)
}

async function loadRepositoryTree(rootSha) {
  let tree = await api('git/trees/' + rootSha)
  for (const name of publishing.directory.split('/').filter(Boolean)) {
    const directory = tree.tree.find(entry => entry.path === name)
    if (!directory) return new Set()
    if (directory.type !== 'tree') throw new Error('The APE publishing folder is occupied by a file.')
    tree = await api('git/trees/' + directory.sha)
  }
  return new Set(tree.tree.map(entry => entry.path))
}

function clearConnection() {
  token = ''
  head = ''
  base = ''
  paths = new Set()
  $('#connect').textContent = 'Connect GitHub'
}

on('connect', () => {
  if (!head) return modal.showModal()
  clearConnection()
  status('Disconnected from GitHub.')
})
on('cancel', () => modal.close())
modal.onclose = () => { $('#token').value = '' }
on('load', async () => {
  $('#load').disabled = true
  $('#error').textContent = 'Connecting…'
  token = $('#token').value.trim()
  try {
    const commit = await api('commits/' + branchRef)
    const filenames = await loadRepositoryTree(commit.commit.tree.sha)
    if (filenames.has('content.json')) {
      const file = await api('contents/' + repositoryPath('content.json') + '?ref=' + commit.sha)
      const bytes = Uint8Array.from(atob(file.content), character => character.charCodeAt(0))
      const content = JSON.parse(new TextDecoder().decode(bytes))
      validate(content)
      if (!dirty || confirm('Replace your unsaved draft with the latest GitHub version?')) {
        site = content
        dirty = false
        historyStack = []
        render()
      }
    } else if ([...filenames].some(name => !['README.md','.gitignore','.nojekyll','LICENSE'].includes(name))) {
      throw new Error('This destination contains a different project. Choose a dedicated APE location.')
    }
    head = commit.sha
    base = commit.commit.tree.sha
    paths = filenames
    modal.close()
    $('#connect').textContent = 'Disconnect'
    status('Connected · ' + targetDescription + ' · ' + head.slice(0,7))
  } catch (error) {
    clearConnection()
    $('#error').textContent = error.message
  } finally {
    $('#load').disabled = false
  }
})

async function uploadBlob(content) {
  const result = await api('git/blobs','POST',{content,encoding:'base64'})
  return result.sha
}

async function asBase64(file) {
  return new Promise((resolve,reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result.split(',')[1])
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

async function collectFiles(content) {
  const files = new Map()
  const template = ['index.html','site.js','motion.js','Regular.woff','Medium.woff','DemiBold.woff','style.css','publishing.js','logo.svg','mark.svg','velor.png']
  for (const filename of template) {
    if (paths.has(filename)) continue
    const response = await fetch('preview/' + filename)
    if (!response.ok) throw new Error('Missing template file ' + filename)
    files.set(filename, await uploadBlob(await asBase64(await response.blob())))
  }
  for (const item of [content.identity, content.home, ...content.work.items.flatMap(project=>[project,...project.gallery])]) {
    for (const field of ['logo','backgroundLogo','image','video']) {
      if (!item[field]?.startsWith('data:')) continue
      status('Uploading ' + field + ' to GitHub…')
      const type = item[field].match(/^data:(?:image|video)\/(png|jpeg|webp|mp4|webm);base64,/)
      if (!type) throw new Error('Unsupported file type.')
      const sha = await uploadBlob(item[field].split(',')[1])
      item[field] = 'media/' + sha + '.' + type[1]
      files.set(item[field],sha)
    }
  }
  return files
}

on('publish', async () => {
  if (busy) return
  if (!head) return modal.showModal()
  if (!confirm('Publish these changes to ' + targetDescription + '?')) return
  busy = true
  document.querySelectorAll('header,aside').forEach(element => { element.inert = true })
  try {
    status('Checking the latest GitHub revision…')
    if ((await api('commits/' + branchRef)).sha !== head) {
      throw new Error('A newer commit exists. Export your draft and reconnect to review it.')
    }
    const content = structuredClone(site)
    checkLinks(content)
    const files = await collectFiles(content)
    const tree = [...files].map(([filename,sha]) => ({
      path: repositoryPath(filename), sha, mode: '100644', type: 'blob'
    }))
    tree.push({
      path: repositoryPath('content.json'), content: JSON.stringify(content,null,2) + '\n',
      mode: '100644', type: 'blob'
    })
    const result = await api('git/trees','POST',{base_tree:base,tree})
    if (result.sha === base) {
      dirty = false
      status('The published version already matches this draft.')
      return
    }
    const commit = await api('git/commits','POST',{
      message:'Update APE Studio', tree:result.sha, parents:[head]
    })
    await api('git/refs/heads/' + branchRef,'PATCH',{sha:commit.sha, force:false})
    head = commit.sha
    base = result.sha
    site = content
    files.forEach((_,name) => paths.add(name))
    dirty = false
    render()
    status('Saved to GitHub · ' + head.slice(0,7) + ' · Allow time for the public site to rebuild.')
  } catch (error) {
    status('Publish failed · ' + error.message)
  } finally {
    busy = false
    document.querySelectorAll('header,aside').forEach(element => { element.inert = false })
  }
})

async function loadEditor() {
  const response = await fetch('preview/content.json', {cache:'no-cache'})
  defaults = await response.json()
  site = structuredClone(defaults)
  render('home')
  try {
    const revision=await fetch('https://api.github.com/repos/'+publishing.repository+'/commits/'+branchRef,{
      cache:'no-store',signal:AbortSignal.timeout(4000)
    })
    if(!revision.ok)throw new Error()
    const {sha}=await revision.json()
    const latest = await fetch(rawAsset('content.json',sha), {cache:'no-cache', signal:AbortSignal.timeout(4500)})
    if (!latest.ok) throw new Error()
    const content = await latest.json()
    validate(content)
    if (!dirty && !head && selected<0) {
      site = content
      render()
      status('Loaded from GitHub · Connect to publish changes.')
    }
  } catch {
    if (!dirty && !head) status('Showing the bundled preview · Connect to load the latest GitHub version.')
  }
}
loadEditor().catch(() => status('The editor could not load. Refresh to try again.'))
