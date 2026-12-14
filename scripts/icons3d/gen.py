# Draws the app's own 3D menu icons as SVG (glossy green/amber, matching
# Mahmoud's recolored chat and notes artwork). Run: python3 gen.py && node render.cjs (in the folder holding icons.json),
# then crop/resize to src/assets/icons3d/<name>-{24,48,72,96}.webp.
import math
PAL = {
 'blue': ('#7FD9B0','#2A8A66','#1E6B52','#123F31'),   # app green: light, mid, dark, depth
 'pink': ('#FFE2A3','#F0B045','#C2821A','#8A5A0B'),   # amber accent
 'white':('#FFFFFF','#EEF1F8','#C9D0E2','#A9B1C8'),
}
def defs():
    s=''
    for k,(l,m,d,_) in PAL.items():
        s+=f'<linearGradient id="g-{k}" x1="0.15" y1="0.05" x2="0.85" y2="1"><stop offset="0" stop-color="{l}"/><stop offset="0.5" stop-color="{m}"/><stop offset="1" stop-color="{d}"/></linearGradient>'
    s+='<radialGradient id="gloss" cx="0.32" cy="0.22" r="0.6"><stop offset="0" stop-color="#fff" stop-opacity="0.65"/><stop offset="0.45" stop-color="#fff" stop-opacity="0.12"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>'
    s+='<filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="10"/></filter>'
    return s
def part(shape, color, depth=(8,12), gloss=True, sw=0):
    st = f' stroke-width="{sw}" stroke-linejoin="round" stroke-linecap="round"' if sw else ''
    dc = PAL[color][3]
    out = f'<g transform="translate({depth[0]},{depth[1]})" fill="{dc}"' + (f' stroke="{dc}"'+st if sw else '') + f'>{shape}</g>'
    out += f'<g fill="url(#g-{color})"' + (f' stroke="url(#g-{color})"'+st if sw else '') + f'>{shape}</g>'
    if gloss:
        out += f'<g fill="url(#gloss)"' + (' stroke="url(#gloss)"'+st if sw else '') + f'>{shape}</g>'
    return out
def svg(body):
    shadow = '<ellipse cx="266" cy="470" rx="150" ry="16" fill="#123F31" opacity="0.16" filter="url(#soft)"/>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><defs>{defs()}</defs>{shadow}{body}</svg>'

def gear_path(cx,cy,ro,ri,teeth):
    pts=[]
    for i in range(teeth*4):
        a = 2*math.pi*i/(teeth*4) - math.pi/2
        r = ro if (i%4 in (1,2)) else ri
        pts.append((cx+r*math.cos(a), cy+r*math.sin(a)))
    return 'M'+' L'.join(f'{x:.1f},{y:.1f}' for x,y in pts)+'Z'

I = {}
I['home'] = svg(
  part('<rect x="128" y="226" width="256" height="210" rx="26"/>','blue')
  + part('<path d="M256 82 L96 236 L416 236 Z"/>','pink',sw=40)
  + part('<rect x="218" y="318" width="76" height="118" rx="18"/>','white',depth=(5,7)))
I['users'] = svg(
  part('<circle cx="330" cy="150" r="64"/><path d="M220 360 C220 270 270 236 330 236 C390 236 440 270 440 360 Q440 384 416 384 L244 384 Q220 384 220 360Z"/>','pink')
  + part('<circle cx="200" cy="196" r="76"/><path d="M68 420 C68 316 128 284 200 284 C272 284 332 316 332 420 Q332 446 306 446 L94 446 Q68 446 68 420Z"/>','blue'))
I['clients'] = svg(
  part('<circle cx="216" cy="150" r="84"/>','blue')
  + part('<path d="M64 420 C64 304 132 262 216 262 C300 262 368 304 368 420 Q368 446 342 446 L90 446 Q64 446 64 420Z"/>','blue')
  + part('<path d="M372 262 C330 236 282 262 282 322 C282 386 330 440 372 440 C414 440 462 386 462 322 C462 262 414 236 372 262Z"/>','pink',depth=(6,9))
  + part('<path d="M376 250 C380 214 404 196 436 194 C432 226 410 246 376 250Z"/>','blue',depth=(3,5)))
I['user'] = svg(
  part('<circle cx="256" cy="160" r="92"/>','pink')
  + part('<path d="M100 420 C100 300 170 270 256 270 C342 270 412 300 412 420 Q412 448 384 448 L128 448 Q100 448 100 420Z"/>','blue'))
I['clipboard'] = svg(
  part('<rect x="104" y="92" width="304" height="360" rx="36"/>','blue')
  + part('<rect x="140" y="138" width="232" height="282" rx="18"/>','white',depth=(4,6),gloss=False)
  + part('<rect x="186" y="66" width="140" height="62" rx="24"/>','pink',depth=(5,8))
  + ''.join(part(f'<rect x="174" y="{y}" width="{w}" height="20" rx="10"/>','blue',depth=(2,3),gloss=False) for y,w in ((200,164),(256,164),(312,110)))
  + part('<circle cx="330" cy="370" r="26"/>','pink',depth=(3,4)))
I['gear'] = svg(
  part(f'<path d="{gear_path(256,256,190,150,8)}"/>','blue',sw=34)
  + part('<circle cx="256" cy="256" r="72"/>','pink',depth=(5,8))
  + part('<circle cx="256" cy="256" r="30"/>','white',depth=(3,4),gloss=False))
I['bell'] = svg(
  part('<circle cx="256" cy="402" r="44"/>','pink')
  + part('<path d="M256 76 C170 76 128 140 128 222 L128 300 L92 352 Q84 376 110 376 L402 376 Q428 376 420 352 L384 300 L384 222 C384 140 342 76 256 76Z"/>','blue')
  + part('<circle cx="256" cy="72" r="26"/>','pink',depth=(4,6)))
I['shield'] = svg(
  part('<path d="M256 56 L412 112 Q424 116 424 130 L424 238 C424 344 350 418 256 456 C162 418 88 344 88 238 L88 130 Q88 116 100 112 Z"/>','blue')
  + part('<path d="M178 256 L236 314 L340 200"/>','white',depth=(5,7),gloss=False,sw=44).replace('fill="#A9B1C8"','fill="none"').replace('fill="url(#g-white)"','fill="none"'))
I['card'] = svg(
  part('<rect x="64" y="112" width="384" height="288" rx="40"/>','blue')
  + part('<circle cx="172" cy="226" r="46"/><path d="M104 344 C104 296 132 280 172 280 C212 280 240 296 240 344 Q240 356 228 356 L116 356 Q104 356 104 344Z"/>','pink',depth=(4,6))
  + ''.join(part(f'<rect x="276" y="{y}" width="{w}" height="22" rx="11"/>','white',depth=(3,4),gloss=False) for y,w in ((206,128),(256,128),(306,84))))
I['sliders'] = svg(
  part('<rect x="72" y="72" width="368" height="368" rx="72"/>','blue')
  + ''.join(part(f'<rect x="{x-11}" y="130" width="22" height="252" rx="11"/>','white',depth=(2,3),gloss=False) for x in (168,256,344))
  + ''.join(part(f'<circle cx="{x}" cy="{y}" r="34"/>','pink',depth=(4,6)) for x,y in ((168,300),(256,190),(344,270))))
I['meal'] = svg(
  part('<circle cx="256" cy="262" r="168"/>','white',depth=(6,10))
  + part('<circle cx="256" cy="262" r="112"/>','white',depth=(-3,-4),gloss=False)
  + part('<path d="M92 92 L92 182 Q92 212 112 222 L112 432 Q112 452 128 452 Q144 452 144 432 L144 222 Q164 212 164 182 L164 92 Q164 80 154 80 Q146 80 146 92 L146 170 L136 170 L136 92 Q136 80 128 80 Q120 80 120 92 L120 170 L110 170 L110 92 Q110 80 101 80 Q92 80 92 92Z"/>','blue')
  + part('<path d="M372 80 C420 100 432 180 404 250 L404 432 Q404 452 388 452 Q372 452 372 432 Z"/>','pink'))
I['clock'] = svg(
  part('<circle cx="256" cy="256" r="196"/>','blue')
  + part('<circle cx="256" cy="256" r="150"/>','white',depth=(-4,-6),gloss=False)
  + part('<path d="M256 160 L256 262 L326 306"/>','pink',depth=(4,6),gloss=False,sw=34).replace('fill="#8A5A0B"','fill="none"').replace('fill="url(#g-pink)"','fill="none"')
  + part('<circle cx="256" cy="262" r="20"/>','blue',depth=(2,3)))
import json; json.dump(I, open('/tmp/icons/icons.json','w'))
print(list(I))
