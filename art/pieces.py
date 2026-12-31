"""TrapLine piece set, modelled from scratch. Units: one square = 1.0"""
import bpy, math, numpy as np
from scipy import ndimage as ndi
from skimage import measure, draw

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(name, col, rough, metal=0, coat=0, sss=0, noise=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']; i = b.inputs
    i['Base Color'].default_value = (*col, 1); i['Roughness'].default_value = rough; i['Metallic'].default_value = metal
    i['Coat Weight'].default_value = coat; i['Coat Roughness'].default_value = .12
    i['Subsurface Weight'].default_value = sss; i['Subsurface Radius'].default_value = (.06, .035, .02)
    if noise:
        t = m.node_tree; n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = noise[0]; n.inputs['Detail'].default_value = 8; n.inputs['Distortion'].default_value = 1.6
        r = t.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .42; r.color_ramp.elements[1].position = .62
        r.color_ramp.elements[0].color = (*noise[1], 1); r.color_ramp.elements[1].color = (*col, 1)
        c = t.nodes.new('ShaderNodeTexCoord'); t.links.new(c.outputs['Object'], n.inputs['Vector'])
        t.links.new(n.outputs['Fac'], r.inputs['Fac']); t.links.new(r.outputs['Color'], i['Base Color'])
    return m

def mats():
    return dict(w=mat('ivory', (.90, .82, .68), .30, coat=.35, sss=.12), b=mat('obsidian', (.011, .013, .017), .33, coat=.35),
                brass=mat('brass', (.86, .58, .24), .20, metal=1))

def mesh(name, v, f, m, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(map(float, p)) for p in v], [], [tuple(map(int, q)) for q in f]); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); me.materials.append(m)
    if smooth: me.shade_smooth()
    return o

def curve(pts, n=10):
    """Catmull-Rom through (x, z[, sharp]) points. A sharp point stays a corner."""
    segs, cur = [], [pts[0]]
    for p in pts[1:]:
        cur.append(p)
        if len(p) > 2 and p[2]: segs.append(cur); cur = [p]
    if len(cur) > 1: segs.append(cur)
    out = []
    for s in segs:
        q = np.array([p[:2] for p in s], float); e = np.vstack([2*q[0]-q[1], q, 2*q[-1]-q[-2]])
        for i in range(1, len(e)-2):
            a, b, c, d = e[i-1:i+3]
            for t in np.linspace(0, 1, n, endpoint=False):
                out.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
        out.append(q[-1])
    return np.array(out)

def lathe(name, pts, m, seg=128, mod=None):
    c = curve(pts); c = c[np.r_[True, np.linalg.norm(np.diff(c, axis=0), axis=1) > 1e-5]]
    c[:, 0] = np.maximum(c[:, 0], 1e-4); th = np.linspace(0, 2*math.pi, seg, endpoint=False); v = []
    for r, z in c:
        for t in th:
            rr, zz = (r, z) if mod is None else mod(r, z, t)
            v.append((rr*math.cos(t), rr*math.sin(t), zz))
    f = [(i*seg+j, i*seg+(j+1) % seg, (i+1)*seg+(j+1) % seg, (i+1)*seg+j) for i in range(len(c)-1) for j in range(seg)]
    o = mesh(name, v, f, m); return o

def ball(r, z, m, x=0, y=0, sq=1):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=r, location=(x, y, z)); o = bpy.context.object
    o.scale[2] = sq; o.data.materials.append(m); o.data.shade_smooth(); return o

def torus(R, r, z, m):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=128, minor_segments=20, location=(0, 0, z)); o = bpy.context.object
    o.data.materials.append(m); o.data.shade_smooth(); return o

def box(size, loc, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot); o = bpy.context.object; o.scale = size; return o

def cut(o, cutters, bevel=.008):
    for c in cutters:
        b = o.modifiers.new('b', 'BOOLEAN'); b.object = c; b.operation = 'DIFFERENCE'; b.solver = 'EXACT'; c.hide_render = True; c.hide_viewport = True
    if bevel:
        v = o.modifiers.new('v', 'BEVEL'); v.width = bevel; v.segments = 3; v.limit_method = 'ANGLE'; v.angle_limit = math.radians(50)
    return o

def base(R, top_r, top_z):
    """Shared foot: a wide low disc with a soft step, so the set reads as one family."""
    return [(0, 0, 1), (R*.97, 0, 1), (R, .03), (R, .085), (R*.955, .125, 1), (R*.86, .135, 1), (R*.80, .165), (R*.66, .215), (top_r*1.12, top_z*.62), (top_r, top_z)]

def pawn(m, br):
    body = base(.315, .118, .43) + [(.112, .485, 1), (.185, .497, 1), (.196, .513), (.182, .53, 1), (.09, .545, 1), (.0, .55, 1)]
    return [lathe('p', body, m), ball(.166, .672, m), torus(.150, .013, .536, br)]

def rook(m, br):
    body = base(.345, .186, .52) + [(.186, .62), (.205, .68), (.262, .735, 1), (.268, .75), (.268, .945), (.262, .955, 1), (.196, .955, 1), (.19, .945, 1), (.19, .85, 1), (0, .85, 1)]
    o = lathe('r', body, m)
    cs = [box((.6, .082, .2), (.3*math.cos(a), .3*math.sin(a), .965), (0, 0, a)) for a in [math.pi*(i/3)+math.pi/6 for i in range(6)]]
    return [cut(o, cs), torus(.216, .015, .695, br)]

def bishop(m, br):
    body = base(.330, .116, .56) + [(.108, .64, 1), (.196, .655, 1), (.206, .672), (.19, .69, 1), (.115, .702, 1), (.112, .715), (.165, .79), (.172, .86), (.135, .965), (.072, 1.05), (.028, 1.082), (0, 1.086, 1)]
    o = lathe('b', body, m)
    s = box((.30, .8, .050), (-.135, 0, .995), (0, math.radians(52), 0))
    return [cut(o, [s], .006), ball(.046, 1.112, br), torus(.150, .013, .697, br)]

def queen(m, br):
    n = 9
    def mod(r, z, t):
        if z > 1.0 and r > .1:
            k = min(1, (z-1.0)/.13); w = abs(math.cos(n*t/2))**.7; return r*(1+.05*k*w), z-.075*k*(1-w)
        return r, z
    body = base(.355, .126, .68) + [(.118, .77, 1), (.212, .785, 1), (.224, .803), (.21, .822, 1), (.13, .836, 1), (.128, .85), (.150, .95), (.205, 1.06), (.252, 1.135, 1), (.226, 1.135, 1), (.18, 1.065), (.15, 1.045, 1), (.13, 1.09), (.08, 1.135), (0, 1.15, 1)]
    return [lathe('q', body, m, 288, mod), ball(.062, 1.195, br), torus(.166, .014, .829, br)]

def king(m, br):
    body = base(.365, .134, .72) + [(.126, .82, 1), (.222, .836, 1), (.234, .855), (.22, .875, 1), (.138, .89, 1), (.136, .905), (.158, 1.0), (.208, 1.115), (.222, 1.165), (.212, 1.185, 1), (.17, 1.21), (.09, 1.243), (0, 1.25, 1)]
    a, b, h = .024, .052, .088  # cross pattee
    p = [(a, a), (b, h), (-b, h), (-a, a)]; ring = []
    for k in range(4):
        c, s = math.cos(-k*math.pi/2), math.sin(-k*math.pi/2); ring += [(x*c-y*s, x*s+y*c) for x, y in reversed(p[:])]
    z0 = 1.352; T = .026; v = [(x, -T, z0+y) for x, y in ring]+[(x, T, z0+y) for x, y in ring]; N = len(ring)
    f = [tuple(range(N)), tuple(range(2*N-1, N-1, -1))]+[(i, i+N, (i+1) % N+N, (i+1) % N) for i in range(N)]
    c = mesh('cross', v, f, br, False)
    bm = c.modifiers.new('v', 'BEVEL'); bm.width = .008; bm.segments = 3
    return [lathe('k', body, m), c, ball(.034, 1.255, br, sq=.7), torus(.174, .014, .882, br)]

def knight(m, br, yaw=0):
    out = curve([(-.235, .20, 1), (-.275, .30), (-.268, .42), (-.205, .53), (-.115, .625), (-.085, .70, 1), (-.150, .705), (-.235, .660), (-.320, .600), (-.385, .588), (-.432, .625), (-.440, .695), (-.405, .775), (-.330, .875),
                 (-.262, .975), (-.205, 1.045), (-.165, 1.085, 1), (-.150, 1.225, 1), (-.070, 1.130, 1), (.030, 1.105), (.150, 1.020), (.240, .880), (.285, .710), (.292, .520), (.265, .340), (.235, .20, 1)], 14)
    P = 220; ox, oz = -.52, .12; W, H = int(1.0*P), int(1.2*P)
    X, Z = np.meshgrid(ox+np.arange(W)/P, oz+np.arange(H)/P)
    k = draw.polygon2mask((H, W), np.c_[(out[:, 1]-oz)*P, (out[:, 0]-ox)*P])
    d = (ndi.distance_transform_edt(k)-ndi.distance_transform_edt(~k))/P
    T = .165+.055*np.clip((.75-Z)/.4, 0, 1)-.05*np.clip((-X-.18)/.25, 0, 1)    # half-thickness: broad chest, slim muzzle
    T = T-.06*np.clip((Z-1.02)/.18, 0, 1); R = .145
    u = np.clip(d/R, 0, 1); h = T*np.sqrt(np.clip(1-(1-u)**2.2, 0, 1))
    g = lambda x, z, s: np.exp(-((X-x)**2+(Z-z)**2)/(2*s*s))
    def stroke(pts, w):
        c = curve(pts, 30); dd = np.min(np.hypot(X[..., None]-c[:, 0], Z[..., None]-c[:, 1]), axis=2); return np.exp(-(dd/w)**2)
    h += .030*g(-.115, .800, .070)                                                 # cheek
    h -= .034*stroke([(-.118, .690), (-.030, .730), (.010, .820), (-.020, .915)], .020)  # jaw line
    h -= .026*stroke([(-.436, .662), (-.375, .678), (-.325, .700)], .010)           # mouth
    h -= .034*g(-.398, .725, .017)                                                 # nostril
    h -= .030*g(-.215, .945, .034)                                                 # eye socket
    h -= .030*stroke([(-.128, 1.180), (-.122, 1.110), (-.105, 1.075)], .015)        # ear
    # mane: seven locks sweeping off the crest
    crest = curve([(-.050, 1.085), (.055, 1.000), (.125, .880), (.150, .740), (.140, .590), (.105, .440)], 30)
    h -= .040*stroke([(-.050, 1.085), (.055, 1.000), (.125, .880), (.150, .740), (.140, .590), (.105, .440)], .013)
    for q in np.linspace(.07, .97, 7):
        x, z = crest[int(q*(len(crest)-1))]; a = math.radians(38-q*62)
        h -= .034*stroke([(x, z), (x+.09*math.cos(a), z+.09*math.sin(a)-.012), (x+.21*math.cos(a), z+.21*math.sin(a)-.055)], .012)
    h = np.where(d > 0, np.maximum(h, .004), d*1.2); h = ndi.gaussian_filter(h, 1.3)
    ny = int(.52*P*.6); Y = np.linspace(-.27, .27, ny); vol = (h[None]-np.abs(Y)[:, None, None])
    vol[:, 0, :] = -1
    v, f, _, _ = measure.marching_cubes(vol.astype(np.float32), 0)
    v = np.c_[ox+v[:, 2]/P, Y[0]+v[:, 0]*(Y[1]-Y[0]), oz+v[:, 1]/P]
    o = mesh('n', v, f[:, ::-1], m)
    s = o.modifiers.new('s', 'SMOOTH'); s.factor = .5; s.iterations = 5
    foot = lathe('nf', [(0, 0, 1), (.335, 0, 1), (.345, .03), (.345, .085), (.33, .125, 1), (.30, .135, 1), (.29, .165), (.275, .205), (.24, .222, 1), (0, .222, 1)], m)
    ey = [ball(.0215, .945, br, -.215, s_*(float(h[int((.945-oz)*P), int((-.215-ox)*P)])-.002)) for s_ in (-1, 1)]
    return [o, foot, torus(.262, .014, .212, br)]+ey

MAKE = dict(P=pawn, N=knight, B=bishop, R=rook, Q=queen, K=king)
def piece(kind, side, M, loc=(0, 0, 0), yaw=0):
    parts = MAKE[kind](M[side], M['brass']); e = bpy.data.objects.new(side+kind, None); bpy.context.collection.objects.link(e)
    for p in parts:
        p.parent = e
        for md in p.modifiers:
            if md.type == 'BOOLEAN': md.object.parent = e
    e.location = loc; e.rotation_euler = (0, 0, yaw); return e

def area(loc, aim, size, power, col=(1, 1, 1), sy=None):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = power; l.color = col; l.size = size
    if sy: l.shape = 'RECTANGLE'; l.size_y = sy
    o = bpy.data.objects.new('a', l); bpy.context.collection.objects.link(o); o.location = loc
    from mathutils import Vector
    o.rotation_euler = (Vector(aim)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o

def world(col, s=1):
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True
    b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (*col, 1); b.inputs[1].default_value = s

def setup(w, h, samples, transparent=False, view='AgX', look='AgX - Medium High Contrast', exposure=0):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = samples; s.cycles.use_denoising = True; s.cycles.denoiser = 'OPENIMAGEDENOISE'
    s.cycles.use_adaptive_sampling = True; s.cycles.max_bounces = 6; s.render.threads_mode = 'AUTO'
    s.render.resolution_x = w; s.render.resolution_y = h; s.render.film_transparent = transparent; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA' if transparent else 'RGB'
    s.view_settings.view_transform = view
    try: s.view_settings.look = look
    except Exception: pass
    s.view_settings.exposure = exposure; return s

def camera(loc, aim, lens=None, ortho=None, focus=None, fstop=None):
    from mathutils import Vector
    c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(aim)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    if ortho: c.type = 'ORTHO'; c.ortho_scale = ortho
    else: c.lens = lens
    if fstop: c.dof.use_dof = True; c.dof.aperture_fstop = fstop; c.dof.focus_distance = (Vector(focus)-Vector(loc)).length
    bpy.context.scene.camera = o; return o
