"""Draws the flat piece set used on the board, straight to SVG. Usage: python3 art/flat.py [folder]"""
import os, sys
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '../src/assets/pieces')
FOOT = lambda a, b, top=77: f'M{a+3} 92 C{a+1} 92 {a} 91 {a} 89 C{a} 82.500 {a+4} 79 {a+9} {top} H{b-9} C{b-4} 79 {b} 82.500 {b} 89 C{b} 91 {b-1} 92 {b-3} 92 Z'
ball = lambda x, y, r: f'M{x-r} {y} a{r} {r} 0 1 0 {2*r} 0 a{r} {r} 0 1 0 {-2*r} 0 Z'
bar = lambda x, y, w, h, r: f'M{x+r} {y} h{w-2*r} a{r} {r} 0 0 1 {r} {r} v{h-2*r} a{r} {r} 0 0 1 {-r} {r} h{-(w-2*r)} a{r} {r} 0 0 1 {-r} {-r} v{-(h-2*r)} a{r} {r} 0 0 1 {r} {-r} Z'
SHAPES = {
    'P': [ 'M43.500 47 C43.500 60 36 65.500 29.500 71.500 C24.500 76.500 22.500 82 22.500 89 C22.500 91 23.500 92 25.500 92 H74.500 C76.500 92 77.500 91 77.500 89 C77.500 82 75.500 76.500 70.500 71.500 C64 65.500 56.500 60 56.500 47 Z',
           bar(35, 42.5, 30, 8, 4), ball(50, 30.5, 13) ],
    'R': [ 'M34 38 L31 80 H69 L66 38 Z', FOOT(19, 81, 78),
           'M25 16.500 C25 15 26 14 27.500 14 H35 C36.500 14 37.500 15 37.500 16.500 V21.500 H44.500 V16.500 C44.500 15 45.500 14 47 14 H53 C54.500 14 55.500 15 55.500 16.500 V21.500 H62.500 V16.500 C62.500 15 63.500 14 65 14 H72.500 C74 14 75 15 75 16.500 V31 C75 33 74.500 34 73 35.200 L67.500 40 H32.500 L27 35.200 C25.500 34 25 33 25 31 Z' ],
    'B': [ 'M50 17.500 C38.500 25.500 29.500 38 29.500 51 C29.500 60 33.500 66 39 70.500 H61 C66.500 66 70.500 60 70.500 51 C70.500 45 68.700 39.300 65.800 34.200 L54.500 48.500 L49.800 44.800 L60.600 27 C57.500 23.300 54 20.200 50 17.500 Z',
           FOOT(21, 79, 76), bar(34.5, 69, 31, 8.5, 4), ball(50, 13.5, 5.6) ],
    'Q': [ 'M12.500 34 C12.500 32.500 14 32 15 33 L29.500 47 L31.200 25.500 C31.400 24 33 23.700 33.800 25 L43.300 43.500 L48.600 21 C49 19.500 51 19.500 51.400 21 L56.700 43.500 L66.200 25 C67 23.700 68.600 24 68.800 25.500 L70.500 47 L85 33 C86 32 87.500 32.500 87.500 34 L73.500 79 H26.500 Z',
           FOOT(20, 80, 78), ball(12.5, 30.5, 5), ball(31.5, 20.5, 5), ball(50, 15.5, 5.4), ball(68.5, 20.5, 5), ball(87.5, 30.5, 5) ],
    'K': [ 'M46.200 7.500 C46.200 6.500 47 5.800 48 5.800 H52 C53 5.800 53.800 6.500 53.800 7.500 V11.200 H58.500 C59.500 11.200 60.200 12 60.200 13 V16.600 C60.200 17.600 59.500 18.400 58.500 18.400 H53.800 V34 H46.200 V18.400 H41.500 C40.500 18.400 39.800 17.600 39.800 16.600 V13 C39.800 12 40.500 11.200 41.500 11.200 H46.200 Z',
           'M28.500 79 L16.300 50.500 C10.500 39 19 28.500 31 28.500 C40 28.500 46.500 32.500 50 39.500 C53.500 32.500 60 28.500 69 28.500 C81 28.500 89.500 39 83.700 50.500 L71.500 79 Z', FOOT(20, 80, 78) ],
    'N': [ 'M30.500 80 C30.500 66 38 58 43.500 53 C46.800 50 48 46.500 47.300 43 C41 47.500 35.500 46.800 31.500 50.300 C29 52.600 27.800 55 24.800 55 C20.500 55 15 50.800 14.300 46.300 C13.800 43 16.200 40.500 18.200 37.200 C20.500 33.300 21.300 28.500 25.300 23.700 C28 20.500 31.500 18.600 35 17.300 L38.300 8.800 C38.800 7.400 40.600 7.200 41.500 8.400 L47.200 15.700 C66 17.500 79.500 33 79.500 56 C79.500 66 78 73 76 80 Z', FOOT(20, 84, 79) ],
}
INNER = {
    'N': '<ellipse cx="33.2" cy="30.5" rx="2.700" ry="3.300" fill="{line}" transform="rotate(28 33.2 30.5)"/><path d="M21.500 46.300 q.6-1.700 2.200-2.300" fill="none" stroke="{line}" stroke-width="2.200" stroke-linecap="round"/><path d="M55 23.500 C65.500 29 71 40 70.800 55" fill="none" stroke="{fold}" stroke-width="3" stroke-linecap="round"/>',
    'K': '<path d="M50 40 V64.500" stroke="{fold}" stroke-width="3" stroke-linecap="round"/><path d="M29 68.500 C42 64.800 58 64.800 71 68.500" fill="none" stroke="{fold}" stroke-width="3" stroke-linecap="round"/>',
    'Q': '<path d="M28 68.500 C41 64.800 59 64.800 72 68.500" fill="none" stroke="{fold}" stroke-width="3" stroke-linecap="round"/>',
}
TONE = { 'w': dict(line='#262421', body='#f4f3f0', shade='#d5d3ce', fold='#c3c0ba'), 'b': dict(line='#1b1a19', body='#5c5753', shade='#454140', fold='#3b3836') }

for side, t in TONE.items():
    for k, parts in SHAPES.items():
        s = ''
        for i, d in enumerate(parts):
            # The shade is the part of the shape its own copy, shifted up and left, does not cover.
            s += (f'<clipPath id="c{i}"><path d="{d}"/></clipPath><g clip-path="url(#c{i})"><path d="{d}" fill="{t["shade"]}"/><path d="{d}" fill="{t["body"]}" transform="translate(-5.500 -1.500)"/></g>'
                  f'<path d="{d}" fill="none" stroke="{t["line"]}" stroke-width="3.300" stroke-linejoin="round"/>')
            if i == {'N': 0, 'K': 1, 'Q': 0}.get(k): s += INNER[k].format(**t)
        open(f'{OUT}/{side}{k}.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">{s}</svg>\n')
