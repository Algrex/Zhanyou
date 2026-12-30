import * as T from 'three'
export function surface(w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  paint(canvas.getContext('2d')!)
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}
export function tiles(color: string, rows: number, cols: number, seam: string, grain: number, brick = false) {
  return surface(512, 512, (c) => {
    c.fillStyle = seam
    c.fillRect(0, 0, 512, 512)
    const w = 512 / cols,
      h = 512 / rows
    for (let j = 0; j < rows; j++)
      for (let i = -1; i < cols; i++) {
        const x = (i + (brick ? (j % 2) * 0.5 : 0)) * w
        c.fillStyle = color
        c.fillRect(x, j * h, w - 1, h - 1)
        c.fillStyle = 'rgba(23,21,19,' + Math.random() * 0.09 + ')'
        c.fillRect(x, j * h, w - 1, h - 1)
        c.fillStyle = '#ffffff32'
        c.fillRect(x, j * h, w - 1, 1)
      }
    const img = c.getImageData(0, 0, 512, 512)
    for (let i = 0; i < img.data.length; i += 4) {
      const d = (Math.random() - 0.5) * grain
      for (let a = 0; a < 3; a++) img.data[i + a] += d
    }
    c.putImageData(img, 0, 0)
  })
}
export function glass(inside = false) {
  return surface(512, 384, (c) => {
    const g = c.createLinearGradient(0, 0, 115, 384)
    const sky = inside
      ? ['#78bdea', '#fffbd9', '#bdd2b1', '#638069']
      : ['#122538', '#214365', '#648795', '#213445']
    sky.forEach((color, i) => g.addColorStop([0, 0.45, 0.75, 1][i], color))
    c.fillStyle = g
    c.fillRect(0, 0, 512, 384)
    for (let i = 0; i < 55; i++) {
      c.fillStyle = inside ? '#5d784934' : '#13243644'
      c.beginPath()
      c.arc(Math.random() * 512, 320 + Math.random() * 100, Math.random() * 80, 0, 7)
      c.fill()
    }
    for (let i = 0; i < 4; i++) {
      c.fillStyle = i % 2 ? '#fde2b511' : '#07192817'
      c.fillRect(i * 128, 0, 128, 384)
      const stop = inside ? 50 + i * 8 : [70, 130, 16, 18][i]
      for (let y = 0; y < stop; y += 5) {
        c.fillStyle = inside ? '#f2f1dbd9' : '#94a5af54'
        c.fillRect(i * 128, y, 128, 4)
      }
    }
    c.fillStyle = '#ffffff16'
    c.beginPath()
    c.moveTo(0, 300)
    c.lineTo(512, 20)
    c.lineTo(512, 110)
    c.lineTo(0, 390)
    c.fill()
    c.fillStyle = '#162731'
    for (let i = 0; i <= 4; i++) c.fillRect(i * 128 - 5, 0, 10, 384)
    for (const y of [0, 92, 380]) c.fillRect(0, y - 5, 512, 10)
    c.strokeStyle = '#080f1c88'
    c.lineWidth = 20
    c.strokeRect(0, 0, 512, 384)
  })
}
export function plaque(title: string, subtitle: string, bg: string, fg: string) {
  return surface(512, 160, (c) => {
    c.fillStyle = bg
    c.fillRect(0, 0, 512, 160)
    c.fillStyle = fg
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold ' + (subtitle ? 74 : 66) + 'px "Microsoft YaHei",sans-serif'
    c.fillText(title, 256, subtitle ? 54 : 82, 476)
    if (subtitle) {
      c.font = 'bold 34px "Microsoft YaHei",sans-serif'
      c.fillText(subtitle, 256, 123, 490)
    }
  })
}
export function sky(scene: T.Scene) {
  const dome = new T.Mesh(
    new T.SphereGeometry(310, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 v;
    float noise(vec2 p){
      vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
      vec4 n=fract(sin(dot(i,vec2(41.,289.))+vec4(0.,41.,289.,330.))*43758.5);
      return mix(mix(n.x,n.y,f.x),mix(n.z,n.w,f.x),f.y);
    }
    void main(){
      vec3 d=normalize(v);
      float u=max(0.,d.y);
      vec3 col=mix(vec3(1.,.87,.66),vec3(.11,.41,.75),smoothstep(.0,.58,u));
      vec2 p=d.xz/(u+.08)*2.2;
      float n=noise(p)*.55+noise(p*2.4)*.25+noise(p*5.)*.13+noise(p*11.)*.07;
      col=mix(col,vec3(1.,.96,.9),smoothstep(.51,.81,n)*.85);
      float s=max(dot(d,normalize(vec3(-.8,.55,-.46))),.0);
      gl_FragColor=vec4(col+vec3(1.,.7,.36)*(.6*pow(s,12.)+2.*pow(s,320.)),1.);
    }`,
    }),
  )
  dome.renderOrder = -5
  scene.add(dome)
}
