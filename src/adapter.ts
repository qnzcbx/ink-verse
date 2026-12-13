import {Stage} from './core/runtime/Stage'
import type {Contact} from './core/types'
export type {Contact,Layers} from './core/types'
export class ControlledVerse extends Stage {
  resize(width:number,height:number,dpr=1){this.size(width,height,dpr)}
  frame(elapsedMs:number,reduced=false){
    if(this.paused||this.disposed)return
    const changed=this.reduced!==reduced
    this.reduced=reduced
    this.age=Math.max(0,elapsedMs)
    this.draw(changed||!this.still)
  }
  pointer(event:Contact){return this.input(event)}
}
