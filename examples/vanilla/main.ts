import {motifs,InkVerse,type Motif} from '../../src/main'
let current:Motif='boat'
const scene=new InkVerse({container:document.querySelector('main')!,motif:current})
const status=document.querySelector('output')!
function fail(e:Error){if(e.name!=='AbortError')status.textContent=e.message}
scene.ready.catch(fail)
const picker=document.querySelector('select')!
for(const {id,name} of motifs) picker.add(new Option(name,id))
picker.value=current
picker.onchange=async()=>{
  const next=picker.value as Motif
  try{
    await scene.setMotif(next)
    current=next
    status.textContent=''
  }catch(e){
    if((e as Error).name!=='AbortError') picker.value=current
    fail(e as Error)
  }
}
function toggle(id:string,apply:(on:boolean)=>void){
  const button=document.getElementById(id)!
  button.onclick=()=>{
    const on=button.getAttribute('aria-pressed')!=='true'
    button.setAttribute('aria-pressed',String(on))
    apply(on)
  }
}
toggle('night',on=>{document.body.classList.toggle('night',on);scene.setTheme(on?'dark':'light')})
toggle('motion',animated=>scene.configure({animated}))
toggle('touch',interactive=>scene.configure({interactive}))
toggle('glass',on=>scene.configure({background:on?'transparent':'paper'}))
document.getElementById('hide')!.onclick=()=>document.body.classList.add('quiet')
document.querySelector('main')!.onclick=()=>document.body.classList.remove('quiet')
window.addEventListener('keydown',e=>{if(e.key==='Escape')document.body.classList.toggle('quiet')})
