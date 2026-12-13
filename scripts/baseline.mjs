import {build} from 'vite'
import {resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
const base='../ink-breath'
const git=(...args)=>execFileSync('git',['--no-optional-locks','-C',base,...args],{encoding:'utf8'}).trim()
if(git('rev-parse','HEAD')!=='7a18ca6af57c6481106f51e514285edbf755732f'||git('status','--porcelain'))throw Error('Baseline mismatch')
await build({configFile:false,build:{outDir:'test-results/reference',emptyOutDir:false,lib:{entry:resolve(base,'src/main.ts'),formats:['es'],fileName:()=> 'baseline.js'}}})
