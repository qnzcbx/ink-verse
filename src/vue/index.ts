import {defineComponent,h,ref,onMounted,onBeforeUnmount,onActivated,onDeactivated,watch,type PropType} from 'vue'
import {InkVerse as Engine,type Motif,type Theme,type Settings} from '../main'
export const InkVerse=defineComponent({
  name:'InkVerse',
  props:{
    motif:{type:String as PropType<Motif>,required:true},
    theme:{type:String as PropType<Theme>,default:'light'},
    animated:{type:Boolean,default:true},interactive:Boolean,
    quality:{type:String as PropType<Settings['quality']>,default:'auto'},
    background:{type:String as PropType<Settings['background']>,default:'paper'}
  },
  emits:['ready','error'],
  setup(props,{emit,expose}){
    const host=ref<HTMLElement>()
    let engine:Engine|undefined
    const observe=(job:Promise<void>)=>job.then(()=>emit('ready',engine),e=>{if(e.name!=='AbortError')emit('error',e)})
    onMounted(()=>{
      engine=new Engine({...props,container:host.value!})
      observe(engine.ready)
    })
    watch(()=>({...props}),({motif,...options},old)=>{
      engine?.configure(options)
      if(engine&&motif!==old.motif)observe(engine.setMotif(motif))
    })
    onActivated(()=>engine?.resume())
    onDeactivated(()=>engine?.pause())
    onBeforeUnmount(()=>{engine?.destroy();engine=undefined})
    expose({resize:()=>engine?.resize(),pause:()=>engine?.pause(),resume:()=>engine?.resume()})
    return ()=>h('div',{ref:host,style:{position:'relative',width:'100%',height:'100%'}})
  }
})
