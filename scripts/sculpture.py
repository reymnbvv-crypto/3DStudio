"""從 Blender 4.3 匯出原創的《回聲》扭帶雕塑，不需外部素材。"""
from math import pi, sin, cos
from pathlib import Path
import bpy
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
path = Path(__file__).resolve().parents[1] / "src/works/atrium/echo.glb"

# 封閉三葉曲線，沿著它建立漸變的橢圓剖面，保留帶狀金屬的側邊。
def centre(t):
    return Vector((sin(t) + 2*sin(2*t), -1.15*sin(3*t), cos(t) - 2*cos(2*t))) * .59

def enamel(name, color, metal, rough):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs['Base Color'].default_value = (*color, 1)
    shader.inputs['Metallic'].default_value = metal
    shader.inputs['Roughness'].default_value = rough
    return material

verts, faces = [], []
rings, sides = 300, 32
for i in range(rings):
    t = i * 2*pi/rings
    p = centre(t)
    tangent = (centre(t + .001)-centre(t - .001)).normalized()
    axis = tangent.cross(Vector((0, 1, 0))).normalized()
    other = tangent.cross(axis)
    phi = .56*sin(3*t+.72)
    width = axis*cos(phi)+other*sin(phi)
    thick = other*cos(phi)-axis*sin(phi)
    for j in range(sides):
        a = j*2*pi/sides
        v = p+width*(.31+.048*sin(3*t))*cos(a)+thick*.215*sin(a)
        verts.append(v)
        b = (j+1) % sides
        k = (i+1) % rings
        faces.append((i*sides+j,i*sides+b,k*sides+b,k*sides+j))
z0 = min(v.z for v in verts)
for v in verts:
    v.z -= z0

mesh = bpy.data.meshes.new("Echo")
mesh.from_pydata(verts, [], faces)
mesh.update()
obj = bpy.data.objects.new("Echo", mesh)
bpy.context.collection.objects.link(obj)
obj.data.materials.append(enamel("Vermilion", (.76,.068,.018), .58, .225))
obj.data.materials.append(enamel("Brass", (.87,.49,.116), .9, .25))
for index, face in enumerate(mesh.polygons):
    face.use_smooth = True
    if index % sides in (0, 15):
        face.material_index = 1

bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB', export_yup=True)
