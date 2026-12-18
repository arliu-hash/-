import * as T from 'three'
import assert from 'node:assert/strict'
import {decorate} from './detail.js'
const events=[]
const scene=new T.Scene(),game={job:-1,parked:false,sealed:false}
const audio=new Proxy({},{get:(_,k)=>()=>events.push(k)})
const uniforms={leftSmith:{value:0},rightSmith:{value:0},carving:{value:0},carry:{value:0}}
const env=decorate(scene,audio,uniforms)
function run(x,y,n,hit=false){
 for(let i=0;i<n;i++)env.update(1/60,[x,y,4],hit&&i===0,false,game)
 scene.updateMatrixWorld()
 scene.traverse(o=>assert(o.matrixWorld.elements.every(Number.isFinite)))
}
run(0,-37.7,10);run(0,-32,295);run(0,-32.1,34)
assert.deepEqual(events.splice(0),['breeze'])
run(0,-24,14);run(0,-32,14)
assert.deepEqual(events.splice(0),['breeze'])
run(0,-12,80);assert.equal(events.length,0)
run(0,-12,80,true);assert.deepEqual(events.splice(0),['clink','clink'])
assert(Math.abs(uniforms.leftSmith.value-uniforms.rightSmith.value-.4)<.03)
run(0,20,80,true);assert.equal(events.length,0)
game.job=3;run(2.8,25,260);game.job=4;game.sealed=true;run(2.8,25,260)
assert.equal(events.length,0)
game.job=-1;run(2.8,25,640);assert.deepEqual(events.splice(0),['drip'])
run(2.8,20,30);run(2.8,25,320);assert.deepEqual(events.splice(0),['drip'])
game.job=0;run(34,-20,45);assert.equal(events.length,0)
game.parked=true;run(34,-20,45);assert.deepEqual(events.splice(0),['fibre'])
console.log('Passed: bidirectional gate, strike, staggered workers, near/far audio, basin and load.')
