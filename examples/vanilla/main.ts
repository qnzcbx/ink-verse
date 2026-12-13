import {motifs,InkVerse,type Motif} from '../../src/main'
const scene=new InkVerse({container:document.querySelector('main')!,motif:'boat'})
const status=document.querySelector('output')!
function fail(e:Error){if(e.name!=='AbortError')status.textContent=e.message}
scene.ready.catch(fail)
for(const {id,name} of motifs){
  const button=document.createElement('button')
  button.dataset.id=id
  button.textContent=name
  button.setAttribute('aria-pressed',String(id==='boat'))
  document.querySelector('nav')!.append(button)
}
const choices=document.querySelectorAll<HTMLButtonElement>('nav button')
choices.forEach(button=>button.onclick=async()=>{
  try{
    await scene.setMotif(button.dataset.id as Motif)
    choices.forEach(b=>b.setAttribute('aria-pressed',String(b===button)))
    status.textContent=''
  }catch(e){fail(e as Error)}
})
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
