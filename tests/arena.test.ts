import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dist, duration, type Book } from '../src/model.ts'
import { afterBasket, arcHeight, best, court, lineDistance, options, sample, trialFor, trialLength, releaseTime, pathSamples, rim } from '../src/arena/play.ts'
import { action } from '../src/arena/motion.ts'
import { grip } from '../src/arena/players.ts'

const book:Book=JSON.parse(readFileSync('example.json','utf8'))
const {frames}=book.plays[0]

test('koordinat, bola dan urutan di arena mengikuti setiap tahap papan',()=>{
  for (const play of book.plays) {
    play.frames.forEach((frame,i)=>{
      const moment=sample(play.frames,duration(play.frames,i),'zone')
      assert.deepEqual(moment.attack,frame.positions.map(court))
      assert.deepEqual(moment.ball,moment.attack[frame.ball])
      assert.equal(moment.holder,frame.ball)
      assert.equal(moment.step,i)
      assert.equal(moment.guard.length,5)
      assert.equal(options(moment).length,4)
    })
  }
})

test('bek sementara memengaruhi ruang tanpa mengubah skema asli',()=>{
  const starting=JSON.stringify(frames)
  const initial=sample(frames,0,'zone')
  const before=best(options(initial))
  const adjustment=sample(frames,0,'zone',{1:[1.4,7.98]})
  assert.equal(before.status,'Terbuka')
  assert.equal(options(adjustment).find(r=>r.id===before.id)?.status,'Terhalang')
  assert.equal(JSON.stringify(frames),starting)
  assert.deepEqual(sample(frames,0,'zone'),initial)
  assert.deepEqual(sample(frames,0,'off').guard,[])
  assert.ok(options(sample(frames,0,'off')).every(r=>r.status==='Terbuka'))
  assert.notDeepEqual(sample(frames,0,'man').guard,initial.guard)
})

test('penghalang di luar segmen dan segmen nol tetap memiliki jarak yang benar',()=>{
  assert.equal(lineDistance([0,0],[3,0],[5,0]),2)
  assert.equal(lineDistance([0,0],[3,0],[1,2]),2)
  assert.equal(lineDistance([0,0],[0,0],[3,4]),5)
})

test('pertahanan tetap di lapangan dan stabil saat waktu ditelusuri mundur',()=>{
  for (const {frames} of book.plays) for(const defense of ['man','zone'] as const) {
    for(let k=0;k<61;k++){
      const time=duration(frames)*k/60
      const sampled=sample(frames,time,defense)
      for(const [x,z] of sampled.guard) {
        assert.ok(x>=-7.5 && x<=7.5 && z>=0 && z<=11.8)
      }
      sample(frames,time+1,defense)
      assert.deepEqual(sample(frames,time,defense),sampled)
      if(sampled.pass===0 || sampled.pass===1) assert.ok(dist(sampled.ball,sampled.attack[sampled.holder])<1e-9)
    }
  }
})

test('tembakan melampaui ring, turun di titik akhir, dan memantul di atas lantai',()=>{
  const shot=trialFor(sample(frames,0,'zone'),4,true)
  assert.ok(trialLength(shot)>shot.flight)
  assert.equal(arcHeight(2.56,3.05,0,shot.flight),2.56)
  assert.equal(arcHeight(2.56,3.05,1,shot.flight),3.05)
  assert.ok(arcHeight(2.56,3.05,.5,shot.flight)>3.05)
  assert.equal(afterBasket(shot.flight,0,2.56),3.05)
  const heights=Array.from({length:126},(_,i)=>afterBasket(shot.flight,i/100,2.56))
  assert.ok(Math.min(...heights)>=.122)
  assert.ok(heights.some((value,i)=>i>0 && value>heights[i-1]))
})

test('lintasan akhir mencapai tangan penerima atau pusat ring, tanpa mengubah formasi',()=>{
  const start=sample(frames,0,'zone')
  for (const shoot of [true,false]) {
    const trial=trialFor(start,4,shoot)
    trial.elapsed=releaseTime+trial.flight
    const scene=action(frames,start,'zone',0,trial,{})
    assert.equal(scene.poses.length,10)
    assert.equal(scene.trace.length,pathSamples)
    if (shoot) {
      assert.ok(Math.abs(scene.ball.y-3.05)<1e-8)
      assert.ok(dist([scene.ball.x,scene.ball.z],rim)<1e-8)
    } else assert.ok(scene.ball.distanceTo(grip(scene.poses[4]))<1e-8)
  }
})
