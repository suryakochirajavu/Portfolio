const $=s=>document.querySelector(s),on=(id,fn)=>$('#'+id).onclick=fn,frame=$('iframe'),pick=$('#section'),fields=$('#fields'),modal=$('dialog')
let site,defaults,historyStack=[],dirty=false,token='',head='',base='',paths=new Set(),busy=false
const labels={identity:'Brand & SEO',home:'Homepage',studio:'Studio',process:'How it works',work:'Projects',services:'Services',faq:'FAQ',contact:'Contact'}
function status(s){$('#status').textContent=s}
function preview(){
 if(!site)return
 frame.contentWindow.postMessage({site,section:['identity','home'].includes(pick.value)?'top':pick.value},location.origin)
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
function field(parent,obj,k){
 const label=el('label',parent,k[0].toUpperCase()+k.slice(1)),v=obj[k]
 if(['image','logo','video'].includes(k)){
 if(v){let media=el(k==='video'?'video':'img',label);media.style.display='block';media.src=v.startsWith('data:')?v:v.startsWith('media/')?rawAsset(v, head || publishing.branch):'preview/'+v;media.controls=true}
 let input=el('input',label);input.type='file';input.accept=k==='video'?'video/mp4,video/webm':'image/png,image/jpeg,image/webp'
 input.onchange=()=>{let f=input.files[0];if(!f)return
 if(f.size>25*1024*1024||!input.accept.split(',').includes(f.type)){status('Choose a supported file up to 25 MB.');return}
 let r=new FileReader();r.onload=()=>{remember();obj[k]=r.result;render()};r.readAsDataURL(f)}
 if(v)button(parent,k==='logo'?'Reset logo':'Remove '+k,()=>obj[k]=k==='logo'?'logo.svg':'')
 return
 }
 let input=el(['body','description','intro','prompt'].includes(k)?'textarea':'input',label)
 if(input.tagName==='TEXTAREA')input.rows=4
 if(['paper','ink','blue'].includes(k))input.type='color'
 input.value=v;input.oninput=()=>{remember();obj[k]=input.value;preview()}
}
function render(key=pick.value||'home'){
 pick.replaceChildren();for(let k of Object.keys(site))pick.add(new Option(labels[k],k));pick.value=key
 fields.replaceChildren();let obj=site[key],arr=Object.keys(site).filter(k=>!['identity','home','contact'].includes(k))
 if(arr.includes(key)){
 let bar=el('div',fields);bar.className='bar';el('b',bar,'Section order');arrows(bar,arr,arr.indexOf(key),()=>site=Object.fromEntries(['identity','home',...arr,'contact'].map(k=>[k,site[k]])))
 button(bar,obj.hidden?'Show':'Hide',()=>obj.hidden=!obj.hidden)
 }
 for(let k of Object.keys(obj))if(!['items','hidden'].includes(k))field(fields,obj,k)
 if(obj.items){
 obj.items.forEach((item,i)=>{let a=el('article',fields),bar=el('div',a);bar.className='bar';el('b',bar,'Item '+(i+1));arrows(bar,obj.items,i);button(bar,'Delete',()=>obj.items.splice(i,1))
 for(let k in item)field(a,item,k)})
 button(fields,key==='work'?'+ Add project':'+ Add item',()=>obj.items.push(Object.fromEntries(Object.keys(defaults[key].items[0]).map(k=>[k,k==='title'?'New item':'']))))
 }
 preview()
}
pick.onchange=()=>{render();$('aside').scrollTop=0}
document.querySelectorAll('nav button').forEach((b,i,a)=>b.onclick=()=>{frame.classList.toggle('phone',i===1);a.forEach(x=>x.setAttribute('aria-pressed',x===b))})
on('undo',()=>{if(historyStack.length){site=historyStack.pop();dirty=true;render();status('Change undone · Unpublished changes')}})
on('export',()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(site,null,2)],{type:'application/json'}));a.download='ape-draft.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)})
function validate(d,t=defaults){
 if(Array.isArray(t)){if(!Array.isArray(d))throw Error('Invalid list');return d.forEach(x=>validate(x,t[0]))}
 if(typeof t==='string'){if(typeof d!=='string')throw Error('Invalid field');return}
 if(!d||typeof d!=='object'||Object.keys(d).some(k=>!Object.hasOwn(t,k)&&k!=='hidden'))throw Error('Unexpected fields')
 for(let k in t)validate(d[k],t[k])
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
  for (const item of [content.identity, ...content.work.items]) {
    for (const field of ['logo','image','video']) {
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
    const latest = await fetch(rawAsset('content.json'), {cache:'no-cache', signal:AbortSignal.timeout(3500)})
    if (!latest.ok) throw new Error()
    const content = await latest.json()
    validate(content)
    if (!dirty && !head) {
      site = content
      render()
      status('Loaded from GitHub · Connect to publish changes.')
    }
  } catch {
    if (!dirty && !head) status('Showing the bundled preview · Connect to load the latest GitHub version.')
  }
}
loadEditor().catch(() => status('The editor could not load. Refresh to try again.'))
