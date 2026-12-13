import {Stage} from './runtime/Stage'
import type {Contact,Options} from './types'

export class InkVerse extends Stage {
  private raf=0
  private previous=0
  private abort=new AbortController()
  private observer=new ResizeObserver(()=>this.resize())
  private motion=matchMedia('(prefers-reduced-motion: reduce)')
  private density?:MediaQueryList
  constructor(options:Options){
    super(options)
    const {signal}=this.abort
    this.reduced=this.motion.matches
    this.motion.addEventListener('change',()=>{
      this.reduced=this.motion.matches
      this.draw(true)
      this.sync()
    },{signal})
    document.addEventListener('visibilitychange',()=>this.sync(),{signal})
    this.observer.observe(this.host)
    this.watchDpr()
    this.resize()
    const points=new Map<number,[number,number]>()
    for(const phase of ['down','move','up','cancel','leave'] as const){
      this.host.addEventListener('pointer'+phase,event=>{
        const e=event as PointerEvent
        if(!this.settings.interactive)return
        const rect=this.host.getBoundingClientRect()
        if(!rect.width||!rect.height)return
        const x=(e.clientX-rect.left)*this.host.offsetWidth/rect.width-this.host.clientLeft
        const y=(e.clientY-rect.top)*this.host.offsetHeight/rect.height-this.host.clientTop
        const [px,py]=points.get(e.pointerId)??[x,y]
        if(phase==='down'||phase==='move')points.set(e.pointerId,[x,y])
        else points.delete(e.pointerId)
        this.input({phase,x,y,dx:x-px,dy:y-py} satisfies Contact)
      },{signal,passive:true})
    }
  }
  private watchDpr=()=>{
    this.density=matchMedia('(resolution: '+devicePixelRatio+'dppx)')
    this.density.addEventListener('change',this.watchDpr,{once:true,signal:this.abort.signal})
    this.resize()
  }
  resize(){this.size(this.host.clientWidth,this.host.clientHeight,devicePixelRatio||1)}
  private tick=(now:number)=>{
    this.raf=0
    if(!this.runnable||document.hidden)return
    this.age+=Math.max(0,now-this.previous)
    this.previous=now
    this.draw()
    this.raf=requestAnimationFrame(this.tick)
  }
  protected sync(){
    if(!this.runnable||document.hidden){
      cancelAnimationFrame(this.raf)
      this.raf=0
    }else if(!this.raf){
      this.previous=performance.now()
      this.raf=requestAnimationFrame(this.tick)
    }
  }
  destroy(){
    this.abort.abort()
    this.observer.disconnect()
    super.destroy()
  }
}
