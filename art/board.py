import sys, os, math; sys.path.insert(0, os.path.dirname(__file__)); from pieces import *
def stone(name, a, b, vein, scale, rough):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; N, L = t.nodes.new, t.links.new; p = t.nodes['Principled BSDF']
    p.inputs['Roughness'].default_value = rough; p.inputs['Coat Weight'].default_value = .25; p.inputs['Coat Roughness'].default_value = .15
    c = N('ShaderNodeTexCoord'); oi = N('ShaderNodeObjectInfo'); mp = N('ShaderNodeMapping'); L(c.outputs['Object'], mp.inputs['Vector'])
    comb = N('ShaderNodeCombineXYZ'); 
    for i, k in enumerate((37, 91, 53)):
        mu = N('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = k; L(oi.outputs['Random'], mu.inputs[0]); L(mu.outputs[0], comb.inputs[i])
    L(comb.outputs[0], mp.inputs['Location'])
    n = N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 10; n.inputs['Roughness'].default_value = .6; n.inputs['Distortion'].default_value = .8; L(mp.outputs[0], n.inputs['Vector'])
    r = N('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .3; r.color_ramp.elements[1].position = .7; r.color_ramp.elements[0].color = (*a, 1); r.color_ramp.elements[1].color = (*b, 1); L(n.outputs['Fac'], r.inputs['Fac'])
    v = N('ShaderNodeTexNoise'); v.inputs['Scale'].default_value = scale*.75; v.inputs['Detail'].default_value = 6; v.inputs['Distortion'].default_value = 2.2; L(mp.outputs[0], v.inputs['Vector'])
    vr = N('ShaderNodeValToRGB'); e = vr.color_ramp.elements; e[0].position = .485; e[0].color = (0, 0, 0, 1); e[1].position = .515; e[1].color = (0, 0, 0, 1); q = e.new(.5); q.color = (1, 1, 1, 1); L(v.outputs['Fac'], vr.inputs['Fac'])
    mx = N('ShaderNodeMix'); mx.data_type = 'RGBA'; mf = N('ShaderNodeMath'); mf.operation = 'MULTIPLY'; mf.inputs[1].default_value = vein[3]; L(vr.outputs['Color'], mf.inputs[0]); L(mf.outputs[0], mx.inputs['Factor'])
    L(r.outputs['Color'], mx.inputs[6]); mx.inputs[7].default_value = (*vein[:3], 1); L(mx.outputs[2], p.inputs['Base Color']); return m
def board(M, frame=True):
    lt = stone('bone', (.67, .64, .54), (.75, .72, .61), (.50, .52, .47, .22), 1.3, .32); dk = stone('teal', (.030, .108, .114), (.052, .150, .154), (.12, .26, .26, .30), 1.5, .30)
    for f in range(8):
        for r in range(8):
            o = box((.98, .98, .1), (f-3.5, r-3.5, -.05)); o.data = o.data.copy(); o.scale = (1, 1, 1)
            for v in o.data.vertices: v.co = (v.co.x*.984, v.co.y*.984, v.co.z*.1)
            b = o.modifiers.new('v', 'BEVEL'); b.width = .012; b.segments = 3; o.data.materials.append(lt if (f+r) % 2 else dk)
    box((8.06, 8.06, .06), (0, 0, -.062)).data.materials.append(M['brass'])   # brass shows in the joints
    if frame:
        fr = mat('frame', (.014, .017, .020), .38, coat=.3)
        for s in (-1, 1):
            for w in ((9.3, .62, .3), (.62, 8.06, .3)):
                o = box((1, 1, 1), (0, s*4.34, -.13) if w[0] > 5 else (s*4.34, 0, -.13)); o.scale = (1, 1, 1)
                for v in o.data.vertices: v.co = (v.co.x*w[0], v.co.y*w[1], v.co.z*w[2])
                b = o.modifiers.new('v', 'BEVEL'); b.width = .05; b.segments = 5; o.data.materials.append(fr)
if __name__ == '__main__':
    px, spp, out = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]; reset(); M = mats(); board(M, False)
    camera((0, 0, 20), (0, 0, 0), ortho=8.0).rotation_euler = (0, 0, 0); world((.90, .88, .84), .75); area((-7, 8, 9), (0, 0, 0), 7, 1500, (1, .97, .93))
    s = setup(px, px, spp, False, 'AgX', 'AgX - Medium High Contrast', .35); s.render.filepath = out; bpy.ops.render.render(write_still=True)
