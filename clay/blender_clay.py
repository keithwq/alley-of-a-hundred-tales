"""18city reusable Blender materials. Import this module, or run with -- NEW_FOLDER."""
import json
import math
import sys
from pathlib import Path
import bpy

RECIPE = json.loads(Path(__file__).with_name("recipe.json").read_text(encoding="utf-8"))
SOURCE = RECIPE["source"]
SETTINGS = SOURCE["blender"]


def linear(rgb):
    def channel(s):
        x = int(s, 16) / 255
        return x / 12.92 if x <= 0.04045 else ((x+.055)/1.055)**2.4
    v = rgb.lstrip("#")
    return tuple(channel(v[i:i+2]) for i in range(0, 6, 2)) + (1.0,)


def make_clay(name, rgb):
    """Create a new matte pigment in metres. Existing materials are untouched."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.diffuse_color = linear(rgb)
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    shader = nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = mat.diffuse_color
    shader.inputs["Roughness"].default_value = SOURCE["web"]["roughness"]
    xyz = nodes.new("ShaderNodeTexCoord")
    noise = nodes.new("ShaderNodeTexNoise")
    bump = nodes.new("ShaderNodeBump")
    xyz.location = (-960, 0)
    noise.location = (-720, 0)
    bump.location = (-460, 0)
    for slot, key in (("Scale","noiseScale"), ("Detail","detail")):
        noise.inputs[slot].default_value = SETTINGS[key]
    bump.inputs["Strength"].default_value = SETTINGS["strength"]
    bump.inputs["Distance"].default_value = SETTINGS["distance"]
    links.new(xyz.outputs["Object"],noise.inputs["Vector"])
    links.new(noise.outputs["Fac"],bump.inputs["Height"])
    links.new(bump.outputs["Normal"],shader.inputs["Normal"])
    return mat


def soften(mesh, radius):
    """Call after applying scale. Radius is in model units."""
    bevel = mesh.modifiers.new("Clay edge", "BEVEL")
    bevel.width = min(radius, min(mesh.dimensions)*SETTINGS["bevelMaxFraction"])
    bevel.segments = SETTINGS["bevelSegments"]
    bevel.harden_normals = True
    mesh.modifiers.new("Clay normals", "WEIGHTED_NORMAL")


def sample(target):
    target.mkdir(parents=True, exist_ok=False)
    scene = bpy.data.scenes.new("18city · Clay samples")
    bpy.context.window.scene = scene
    scene.world = bpy.data.worlds.new("Morning")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = SETTINGS["background"]
    sun = bpy.data.lights.new("Morning sun", "SUN")
    sun.energy = SETTINGS["sunPower"]
    sun.color = SETTINGS["sunColor"]
    sun.angle = math.radians(SETTINGS["sunAngle"])
    source = bpy.data.objects.new("Sun", sun)
    scene.collection.objects.link(source)
    source.rotation_euler = tuple(map(math.radians, (-38,10,27)))
    palette = RECIPE["suzhou"]["palette"]
    for i, (key, rgb) in enumerate(palette.items()):
        bpy.ops.mesh.primitive_cube_add(size=1, location=((i%4-1.5)*1.25,(i//4-1.5)*1.25,.5))
        tile = bpy.context.object
        tile.name = key
        tile.data.materials.append(make_clay(key,rgb))
        soften(tile,.2)
        assert tile.active_material.node_tree.nodes.get("Bump").inputs["Height"].is_linked
    path = target / "pigments.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(path))
    bpy.ops.wm.open_mainfile(filepath=str(path))
    for name in palette:
        obj = bpy.data.objects[name]
        assert obj.active_material.node_tree.nodes.get("Principled BSDF").inputs["Normal"].is_linked
        assert obj.modifiers[0].segments == 3
    print("Material roundtrip OK",len(palette))


if __name__ == "__main__":
    if "--" not in sys.argv:
        raise SystemExit("Specify a new output directory after --")
    sample(Path(sys.argv[sys.argv.index("--")+1]).resolve())
