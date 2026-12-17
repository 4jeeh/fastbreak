import { test } from 'node:test'
import assert from 'node:assert/strict'
import { newPlay, insertFrame, position, duration, locate, closestLine, route, clock, type Point } from '../src/model.ts'

test('durasi tidak menghitung tahap akhir dan perpindahan tahap tepat waktu', () => {
  const p = newPlay('Latihan')
  assert.equal(duration(p.frames),0)
  insertFrame(p,0)
  insertFrame(p,1)
  p.frames[1].duration = 1.5
  assert.equal(duration(p.frames),3.5)
  assert.deepEqual(locate(p.frames,1),{index:0,progress:.5})
  assert.deepEqual(locate(p.frames,2),{index:1,progress:0})
  assert.deepEqual(locate(p.frames,9),{index:2,progress:0})
  assert.deepEqual(locate(p.frames,-1),{index:0,progress:0})
  assert.equal(clock(62.9),'01:02')
})

test('tahap baru mewarisi posisi, tanpa menautkan atau membawa anotasi',()=>{
  const play = newPlay('Tim tamu')
  const first = play.frames[0]
  first.marks.push({from:[0,0],to:[100,100],kind:'pass'})
  first.note='Catatan'
  first.ball=3
  insertFrame(play,0)
  assert.equal(play.frames[1].ball,3)
  assert.equal(play.frames[1].note,'')
  assert.deepEqual(play.frames[1].marks,[])
  play.frames[1].positions[0][0]=90
  assert.equal(first.positions[0][0],500)
})

test('kurva animasi selalu kembali ke koordinat sunting dan tetap di lapangan',()=>{
  const a:Point=[36,36], b:Point=[964,584]
  assert.deepEqual(position(a,b,2,0),a)
  assert.deepEqual(position(a,b,2,1),b)
  for (let i=0;i<=50;i++) {
    const [x,y]=position(a,b,2,i/50)
    assert.ok(x>=36 && x<=964 && y>=36 && y<=584)
  }
  assert.equal(route(a,a,1),'')
  assert.match(route(a,b,1),/^M.*Q/)
})

test('penghapus membatasi jarak ke ruas garis',()=>{
  const marks=[{from:[40,40] as Point,to:[120,40] as Point,kind:'arrow' as const}]
  assert.equal(closestLine([50,46],marks),0)
  assert.equal(closestLine([160,40],marks),-1)
  assert.equal(closestLine([50,88],marks),-1)
})
