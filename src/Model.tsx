import { useEffect, useRef, useState } from "react";
import * as T from "three";
import { ShieldCheck } from "lucide-react";
export default function Model({
  color,
  level,
}: {
  color: string;
  level: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    [failed, fail] = useState(false);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let renderer: T.WebGLRenderer;
    try {
      renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch {
      fail(true);
      return;
    }
    const scene = new T.Scene(),
      camera = new T.OrthographicCamera(-2, 2, 3.8, -3.8, 0.1, 50);
    camera.position.set(0, 3.42, 14);
    const suit = new T.Group();
    scene.add(suit);
    const metal = (c: string, rough = 0.45, metal = 0.28) =>
      new T.MeshStandardMaterial({
        color: c,
        metalness: metal,
        roughness: rough,
      });
    const black = metal("#171923"),
      grey = metal("#4a505c"),
      lime = new T.MeshBasicMaterial({ color: "#c8ff00" });
    const sphere = new T.SphereGeometry(1, 48, 32);
    function mesh(
      geo: T.BufferGeometry,
      material: T.Material,
      x: number,
      y: number,
      z: number,
      sx = 1,
      sy = 1,
      sz = 1,
      angle = 0,
    ) {
      const m = new T.Mesh(geo, material);
      m.position.set(x, y, z);
      m.scale.set(sx, sy, sz);
      m.rotation.z = angle;
      suit.add(m);
      return m;
    }
    function oval(
      mat: T.Material,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      angle = 0,
    ) {
      return mesh(sphere, mat, x, y, z, w, h, d, angle);
    }
    function band(
      mat: T.Material,
      x: number,
      y: number,
      z: number,
      top: number,
      bottom: number,
      h: number,
      d = 1,
      a = 0,
    ) {
      return mesh(
        new T.CylinderGeometry(top, bottom, h, 40),
        mat,
        x,
        y,
        z,
        1,
        1,
        d,
        a,
      );
    }
    const charcoal = metal("#363941", 0.61, 0.12),
      fabric = metal("#252831", 0.65, 0.13);
    const accents = metal(color, 0.47, 0.1);
    const relief = 1 + 0.44 * (1 - Math.exp(-level / 3));
    type Ring = [number, number, number, number?, number?];
    // Cross-sections from bottom to top. Sculpt the fabric along surface normals.
    function shape(
      mat: T.Material,
      rows: Ring[],
      side = 1,
      depth?: (x: number, y: number, front: number) => number,
    ) {
      const curve = new T.CatmullRomCurve3(
        rows.map(([y, w, d]) => new T.Vector3(w, y, d)),
      );
      const axis = new T.CatmullRomCurve3(
        rows.map(([y, , , x = 0, z = 0]) => new T.Vector3(x, y, z)),
      );
      const pts: number[] = [],
        indices: number[] = [];
      const n = 96,
        m = rows.length * 6;
      for (let i = 0; i <= m; i++) {
        const { x: w, y, z: d } = curve.getPoint(i / m),
          center = axis.getPoint(i / m);
        for (let j = 0; j < n; j++) {
          const a = (j * Math.PI * 2) / n,
            x = Math.sin(a) * w,
            front = Math.cos(a);
          pts.push(
            x + side * center.x,
            y,
            center.z + d * front + (depth?.(x, y, front) ?? 0),
          );
          if (i) {
            const b = i * n + j,
              c = i * n + ((j + 1) % n);
            indices.push(b - n, c - n, b, b, c - n, c);
          }
        }
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return mesh(geo, mat, 0, 0, 0);
    }
    function seam(path: number[][], mat: T.Material = lime, r = 0.012) {
      mesh(
        new T.TubeGeometry(
          new T.CatmullRomCurve3(
            path.map(([x, y, z]) => new T.Vector3(x, y, z)),
          ),
          32,
          r,
          6,
          false,
        ),
        mat,
        0,
        0,
        0,
      );
    }
    const bump = (x: number, y: number, w: number, h: number) =>
      Math.exp(-((x / w) ** 2 + (y / h) ** 2));
    shape(charcoal, [
      [5.45, 0.27, 0.22],
      [5.76, 0.19, 0.19],
      [6.16, 0.2, 0.21],
    ]);
    shape(
      grey,
      [
        [5.95, 0.06, 0.09, 0, 0.17],
        [6, 0.17, 0.19, 0, 0.12],
        [6.12, 0.26, 0.3, 0, 0.04],
        [6.35, 0.325, 0.355],
        [6.57, 0.32, 0.35],
        [6.74, 0.24, 0.29],
        [6.82, 0.01, 0.01],
      ],
      1,
      (x, y, f) =>
        Math.max(0, f) *
        (0.064 * bump(x, y - 6.25, 0.064, 0.11) -
          0.025 * bump(Math.abs(x) - 0.13, y - 6.36, 0.09, 0.045)),
    );
    shape(black, [
      [6.43, 0.32, 0.35, 0, -0.075],
      [6.6, 0.345, 0.38, 0, -0.02],
      [6.78, 0.29, 0.32],
      [6.87, 0.1, 0.19, 0, 0.04],
      [6.88, 0.001, 0.001, 0, 0.04],
    ]);
    shape(
      charcoal,
      [
        [3.35, 0.5, 0.31],
        [3.74, 0.49, 0.315],
        [4.03, 0.46, 0.3],
        [4.34, 0.51, 0.325],
        [4.65, 0.625, 0.36],
        [5, 0.73, 0.405],
        [5.29, 0.77, 0.38],
        [5.46, 0.73, 0.31],
        [5.56, 0.52, 0.275],
        [5.72, 0.2, 0.185],
      ],
      1,
      (x, y, f) => {
        const a = Math.abs(x);
        if (f < 0)
          return (
            -f *
            f *
            (0.11 * bump(a - 0.31, y - 5.1, 0.26, 0.4) +
              0.055 * bump(a - 0.13, y - 4.25, 0.09, 0.62))
          );
        let z =
          0.16 *
          bump(a - 0.32, y - 5.09, 0.32, 0.25) *
          (1 - Math.exp(-((x / 0.044) ** 2)));
        for (const cy of [4.74, 4.45, 4.16, 3.89])
          z += 0.084 * bump(a - 0.138, y - cy, 0.119, 0.133);
        z += 0.05 * bump(a - 0.37, y - 4.3, 0.1, 0.36);
        return z * relief * f;
      },
    );
    band(black, 0, 5.69, 0, 0.216, 0.276, 0.07, 0.99);
    band(lime, 0, 5.715, 0, 0.224, 0.24, 0.018, 0.97);
    shape(black, [
      [3.17, 0.49, 0.36],
      [3.37, 0.584, 0.403],
      [3.62, 0.532, 0.354],
    ]);
    band(fabric, 0, 3.6, 0, 0.531, 0.557, 0.14, 0.7);
    band(lime, 0, 3.64, 0, 0.538, 0.54, 0.021, 0.719);
    for (const s of [-1, 1]) {
      oval(grey, s * 0.312, 6.29, -0.025, 0.052, 0.094, 0.056);
      oval(black, s * 0.141, 6.36, 0.309, 0.068, 0.012, 0.011, s * 0.09);
      seam([
        [0.19 * s, 5.67, 0.135],
        [0.44 * s, 5.55, 0.19],
        [0.71 * s, 5.46, 0.193],
        [0.93 * s, 5.36, 0.19],
      ]);
      seam(
        [
          [0.668 * s, 5.13, 0.197],
          [0.55 * s, 4.77, 0.204],
          [0.408 * s, 4.36, 0.21],
          [0.374 * s, 4.04, 0.19],
          [0.45 * s, 3.68, 0.17],
        ],
        accents,
        0.016,
      );
      shape(
        charcoal,
        [
          [3.26, 0.109, 0.124, 1.255, 0.104],
          [3.52, 0.124, 0.14, 1.24, 0.084],
          [3.89, 0.19, 0.196, 1.18, 0.032],
          [4.09, 0.187, 0.21, 1.125, 0.006],
          [4.27, 0.155, 0.185, 1.076, -0.013],
          [4.59, 0.209, 0.244, 0.988, 0.02],
          [4.83, 0.206, 0.226, 0.939, 0.015],
          [5.1, 0.271, 0.309, 0.844, 0.012],
          [5.34, 0.233, 0.267, 0.784],
          [5.47, 0.121, 0.143, 0.724],
          [5.485, 0.003, 0.003, 0.718],
        ],
        s,
        (x, y, f) =>
          f > 0 ? relief * f * 0.069 * bump(x, y - 4.62, 0.165, 0.245) : 0,
      );
      band(lime, s * 0.943, 4.868, 0, 0.227, 0.223, 0.028, 1.13, s * 0.24);
      band(black, s * 1.245, 3.49, 0.086, 0.142, 0.136, 0.12, 1.125, s * 0.14);
      shape(
        grey,
        [
          [2.875, 0.02, 0.03, 1.24, 0.155],
          [2.931, 0.114, 0.135, 1.257, 0.151],
          [3.09, 0.125, 0.16, 1.268, 0.141],
          [3.235, 0.112, 0.13, 1.258, 0.105],
          [3.32, 0.1, 0.105, 1.25, 0.1],
        ],
        s,
      );
      oval(charcoal, s * 1.168, 3.091, 0.227, 0.069, 0.137, 0.065, -s * 0.26);
      shape(
        charcoal,
        [
          [0.32, 0.112, 0.126, 0.595],
          [0.57, 0.12, 0.139, 0.578],
          [0.95, 0.167, 0.178, 0.55, -0.022],
          [1.36, 0.223, 0.226, 0.53, -0.059],
          [1.6, 0.193, 0.213, 0.49, -0.044],
          [1.82, 0.19, 0.221, 0.474, 0.016],
          [1.99, 0.205, 0.235, 0.449, 0.032],
          [2.45, 0.308, 0.33, 0.38],
          [2.96, 0.335, 0.34, 0.328],
          [3.35, 0.27, 0.27, 0.27],
        ],
        s,
      );
      shape(
        black,
        [
          [2.398, 0.346, 0.35, 0.393],
          [2.438, 0.35, 0.36, 0.385],
          [2.87, 0.335, 0.394, 0.344],
          [3.19, 0.338, 0.392, 0.288],
          [3.46, 0.298, 0.364, 0.255],
          [3.57, 0.261, 0.341, 0.244],
        ],
        s,
      );
      seam(
        [
          [0.542 * s, 3.51, 0.104],
          [0.62 * s, 3.15, 0.123],
          [0.662 * s, 2.87, 0.143],
          [0.708 * s, 2.465, 0.155],
          [0.55 * s, 2.442, 0.32],
        ],
        lime,
        0.013,
      );
      band(black, s * 0.587, 0.555, 0, 0.136, 0.13, 0.29, 1.19);
      band(lime, s * 0.58, 0.664, 0, 0.14, 0.14, 0.035, 1.19);
      oval(black, s * 0.632, 0.23, 0.102, 0.194, 0.185, 0.405).rotation.y =
        s * 0.215;
      oval(grey, s * 0.646, 0.124, 0.127, 0.207, 0.088, 0.427).rotation.y =
        s * 0.215;
      oval(fabric, s * 0.59, 0.335, 0, 0.173, 0.156, 0.232);
      seam(
        [
          [s * 0.48, 0.326, 0.213],
          [s * 0.65, 0.34, 0.288],
          [s * 0.79, 0.284, 0.31],
        ],
        lime,
        0.014,
      );
    }
    const hemi = new T.HemisphereLight(0xffffff, 0x807899, 1.65);
    scene.add(hemi);
    for (const [x, y, z, c, power] of [
      [3, 9, 5, 0xffffff, 2.3],
      [-5, 5, 1, 0xbacbff, 2.8],
      [-1, 6, -4, 0xc8ff00, 7],
    ]) {
      const lamp = new T.DirectionalLight(c, power);
      lamp.position.set(x, y, z);
      scene.add(lamp);
    }
    renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    let angle = -0.23;
    function draw() {
      suit.rotation.y = angle;
      renderer.render(scene, camera);
    }
    const resize = new ResizeObserver(() => {
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.right = (3.8 * w) / h;
      camera.left = -camera.right;
      camera.updateProjectionMatrix();
      draw();
    });
    resize.observe(canvas);
    let last = 0;
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId);
      last = e.clientX;
    };
    canvas.onpointermove = (e) => {
      if (canvas.hasPointerCapture(e.pointerId)) {
        angle += (e.clientX - last) * 0.019;
        last = e.clientX;
        draw();
      }
    };
    canvas.onclick = (e) => {
      if (!e.detail) {
        angle += Math.PI / 3;
        draw();
      }
    };
    return () => {
      resize.disconnect();
      canvas.onpointerdown = canvas.onpointermove = canvas.onclick = null;
      suit.children.forEach((m) => {
        if (m instanceof T.Mesh) {
          m.geometry.dispose();
          m.material.dispose();
        }
      });
      renderer.dispose();
    };
  }, [color, level]);
  return failed ? (
    <div className="fallback">
      <ShieldCheck color={color} size={100} />
      <p>3D недоступно на устройстве</p>
    </div>
  ) : (
    <canvas
      ref={ref}
      aria-label="Повернуть персонажа"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter") ref.current?.click();
      }}
    />
  );
}
