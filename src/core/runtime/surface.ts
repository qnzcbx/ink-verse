import type {View} from '../types'
export function surface(root:HTMLElement|null, view?:Pick<View,'W'|'H'|'dpr'>){
  const c=document.createElement('canvas')
  Object.assign(c.style,{position:'absolute',inset:'0',width:'100%',height:'100%'})
  if(view){
    c.width=Math.max(1,Math.round(view.W*view.dpr))
    c.height=Math.max(1,Math.round(view.H*view.dpr))
    c.getContext('2d')!.scale(view.dpr,view.dpr)
  }
  root?.append(c)
  return c
}
