import { Engine } from "@babylonjs/core/Engines/engine";
import { Scene } from "@babylonjs/core/scene";
import { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { PointLight } from "@babylonjs/core/Lights/pointLight";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3, Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreateIcoSphere } from "@babylonjs/core/Meshes/Builders/icoSphereBuilder";

/** Starts the turning shape and returns the function that stops it. Throws where 3D is not available. */
export function startScene(canvas: HTMLCanvasElement) {
  const engine = new Engine(canvas, true, { adaptToDeviceRatio: true, failIfMajorPerformanceCaveat: true });
  const scene = new Scene(engine);
  scene.clearColor = new Color4(0.02, 0.02, 0.04, 1);
  new ArcRotateCamera("camera", Math.PI / 2.5, Math.PI / 2.8, 7, Vector3.Zero(), scene);
  new HemisphericLight("sky", Vector3.Up(), scene).intensity = 0.9;
  new PointLight("accent", new Vector3(3, 3, -3), scene).intensity = 0.6;

  const shape = CreateIcoSphere("shape", { radius: 2, subdivisions: 3 }, scene);
  const paint = new StandardMaterial("paint", scene);
  paint.diffuseColor = new Color3(0.17, 0.44, 0.93);
  paint.specularColor = new Color3(0.6, 0.7, 1);
  shape.material = paint;
  const wire = CreateIcoSphere("wire", { radius: 2.35, subdivisions: 2 }, scene);
  const line = new StandardMaterial("line", scene);
  line.wireframe = true;
  line.emissiveColor = new Color3(0.83, 0.66, 0.26);
  line.alpha = 0.25;
  wire.material = line;

  engine.runRenderLoop(() => {
    const dt = engine.getDeltaTime() / 1000;
    shape.rotation.y += 0.3 * dt;
    wire.rotation.y -= 0.12 * dt;
    wire.rotation.x += 0.08 * dt;
    scene.render();
  });
  const fit = () => engine.resize();
  window.addEventListener("resize", fit);
  return () => {
    window.removeEventListener("resize", fit);
    engine.dispose();
  };
}
