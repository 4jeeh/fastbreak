import { clamp, type Point } from './model'

export function courtPoint(element: SVGSVGElement, e: PointerEvent, player = false): Point {
  const box = element.getBoundingClientRect()
  const gap = player ? 36 : 0
  return [
    clamp(Math.round((e.clientX - box.x)*1000/box.width),gap,1000-gap),
    clamp(Math.round((e.clientY - box.y)*620/box.height),gap,620-gap)
  ]
}

// Repeatable floor geometry keeps the board and its PNG export identical.
export function hardwood() {
  let seed = 39
  function sample() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  let pattern = ''
  for (let y=0; y<620; y+=16) {
    let x = -Math.round(sample()*200)
    while (x<1000) {
      const w = 140+Math.round(sample()*210)
      const tint = sample()
      pattern += '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="16" fill="'+
        (tint>.5?'#fff4cd':'#b16a34')+'" fill-opacity="'+(Math.abs(tint-.5)*.31).toFixed(2)+
        '" stroke="#ad673b" stroke-opacity=".24" stroke-width=".7"/>'
      for (let i=0;i<6;i++) {
        const left = Math.round(x+sample()*w*.6)
        const top = (y+1+sample()*14).toFixed(1)
        const length = Math.floor(sample()*w*.38)
        pattern += '<path d="M'+left+' '+top+'q'+Math.ceil(length/2)+' -1 '+length+' 0" stroke="'+
          (sample()>.4?'#a8602f':'#fff6df')+'" stroke-opacity=".13" stroke-width=".65" fill="none"/>'
      }
      x += w
    }
  }
  return pattern
}

export async function exportBoard(svg: SVGSVGElement, filename: string) {
  const copy = svg.cloneNode(true) as SVGSVGElement
  copy.setAttribute('width','2000')
  copy.setAttribute('height','1240')
  const source = new XMLSerializer().serializeToString(copy)
  const url = URL.createObjectURL(new Blob([source],{type:'image/svg+xml'}))
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = 2000
    canvas.height = 1240
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Kanvas tidak tersedia')
    context.drawImage(image,0,0)
    const link = document.createElement('a')
    link.download = filename + '.png'
    link.href = canvas.toDataURL('image/png')
    link.click()
  } finally {
    URL.revokeObjectURL(url)
  }
}
