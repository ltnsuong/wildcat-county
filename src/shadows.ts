import * as T from 'three';
/** Some graphics chips, for example the iPhone simulator on a Mac, compare depths wrongly: then all the ground near the player lies in shadow.
 *  So the game looks once at a small lit floor with a block on it, before anything is shown, and takes the first way of drawing shadows that is right. */
export function pickShadows(r: T.WebGLRenderer, wrong?: (type: T.ShadowMapType) => boolean): 'soft' | 'plain' | 'none' {
  const n = 32, out = new T.WebGLRenderTarget(n, n), px = new Uint8Array(4), look = (x: number, y: number) => { r.readRenderTargetPixels(out, x, y, 1, 1, px); return px[0]; };
  const good = (type: T.ShadowMapType) => {
    const scene = new T.Scene(), cam = new T.OrthographicCamera(-4, 4, 4, -4, 1, 30), sun = new T.DirectionalLight('#ffffff', 3), floor = new T.Mesh(new T.PlaneGeometry(8, 8).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: '#ffffff' })), block = new T.Mesh(new T.BoxGeometry(3, 1, 3), floor.material);
    // Seen from above. The sun stands to the left, so the shadow of the block falls to the right of it
    cam.position.set(0, 10, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0); sun.position.set(-8, 8, 0); block.position.set(0, 1.5, 0); floor.receiveShadow = true; block.castShadow = true; sun.castShadow = true; sun.shadow.mapSize.set(256, 256); sun.shadow.bias = -0.0006; Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 }); scene.add(sun, floor, block);
    r.shadowMap.type = type; r.setRenderTarget(out); r.render(scene, cam); const lit = look(3, 16), shade = look(25, 16); r.setRenderTarget(null); sun.dispose(); floor.geometry.dispose(); block.geometry.dispose(); floor.material.dispose();
    return lit > 60 && shade < lit * 0.5 && !wrong?.(type);
  };
  try { for (const [type, name] of [[T.PCFShadowMap, 'soft'], [T.BasicShadowMap, 'plain']] as const) if (good(type)) return name; r.shadowMap.enabled = false; return 'none'; } catch { r.shadowMap.enabled = false; return 'none'; } finally { out.dispose(); }
}
