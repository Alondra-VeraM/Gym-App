import { Suspense, useEffect, useMemo, useState } from 'react';
import { Canvas, ThreeEvent } from '@react-three/fiber';
import { OrbitControls, useGLTF, Environment } from '@react-three/drei';
import * as THREE from 'three';
import { MuscleGroup } from '../types/workout';

interface AnatomyViewer3DProps {
  selectedMuscle: MuscleGroup | null;
  onSelectMuscle: (muscle: MuscleGroup) => void;
}

const MUSCLE_BITS: Record<MuscleGroup, number> = {
  Pecho: 1 << 0,
  Abdomen: 1 << 1,
  Hombros: 1 << 2,
  Bíceps: 1 << 3,
  Tríceps: 1 << 4,
  Antebrazos: 1 << 5,
  Dorsales: 1 << 6,
  Trapecio: 1 << 7,
  Espalda: (1 << 6) | (1 << 7),
  Glúteos: 1 << 8,
  Aductores: 1 << 9,
  Abductores: 1 << 10,
  Cuádriceps: 1 << 11,
  Femorales: 1 << 12,
  Pantorrillas: 1 << 13,
};

/** Distancia perpendicular a un segmento 2D (para músculos diagonales como brazos). */
function isNearSegment2D(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  radius: number,
  tMin = 0,
  tMax = 1,
): boolean {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  const t = ((px - ax) * dx + (py - ay) * dy) / lenSq;
  if (t < tMin || t > tMax) return false;
  const projX = ax + t * dx;
  const projY = ay + t * dy;
  return Math.hypot(px - projX, py - projY) <= radius;
}

/** Verifica si (px, py) cae dentro de una elipse anatómica centrada en (cx, cy). */
function isInsideEllipse2D(
  px: number,
  py: number,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
): boolean {
  const nx = (px - cx) / rx;
  const ny = (py - cy) / ry;
  return nx * nx + ny * ny <= 1;
}

/**
 * 1. CLASIFICACIÓN (para detectar el toque y filtrar rutinas).
 * Se conserva independiente de la máscara de iluminación.
 */
function classifyMuscleFromWorldPoint(
  x: number,
  y: number,
  z: number,
  minY: number,
  height: number,
): MuscleGroup | null {
  const ny = (y - minY) / (height || 1);
  const absX = Math.abs(x);
  const isFront = z >= 0;

  if (ny > 0.83) return null;

  if (ny >= 0.74 && ny <= 0.83 && absX > 0.21 && absX < 0.38) {
    return 'Hombros';
  }

  if (absX >= 0.36 && ny >= 0.47 && ny <= 0.64) {
    if (isNearSegment2D(absX, ny, 0.385, 0.625, 0.505, 0.485, 0.06, -0.05, 1.0)) {
      return 'Antebrazos';
    }
  }

  if (absX >= 0.255 && ny >= 0.59 && ny <= 0.75) {
    if (isNearSegment2D(absX, ny, 0.27, 0.725, 0.40, 0.615, 0.085, -0.05, 1.08)) {
      return isFront ? 'Bíceps' : 'Tríceps';
    }
  }

  if (ny >= 0.70 && ny <= 0.81 && absX <= 0.22) {
    if (isFront) return 'Pecho';
    if (ny >= 0.75 && absX <= 0.11) return 'Trapecio';
    if (absX >= 0.15) return 'Dorsales';
    return 'Espalda';
  }

  if (ny >= 0.56 && ny < 0.70 && absX <= 0.19) {
    if (isFront) return 'Abdomen';
    return absX >= 0.14 ? 'Dorsales' : 'Espalda';
  }

  if (ny >= 0.435 && ny < 0.56 && absX <= 0.20) {
    return isFront ? 'Abdomen' : 'Glúteos';
  }

  if (ny >= 0.36 && ny <= 0.455 && absX <= 0.065) {
    return 'Aductores';
  }

  if (ny >= 0.36 && ny <= 0.455 && absX >= 0.16 && absX <= 0.215) {
    return 'Abductores';
  }

  if (ny >= 0.25 && ny < 0.435 && absX <= 0.20) {
    return isFront ? 'Cuádriceps' : 'Femorales';
  }

  if (ny >= 0.06 && ny < 0.24 && absX <= 0.18) {
    return 'Pantorrillas';
  }

  return null;
}

/**
 * 2. MÁSCARA ANATÓMICA PRECISA (exclusiva para iluminación de superficie).
 * Usa límites anatómicos suaves (elipses y segmentos) por cada grupo muscular.
 */
function computeVertexHighlightMask(
  x: number,
  y: number,
  z: number,
  minY: number,
  height: number,
): number {
  const ny = (y - minY) / (height || 1);
  const absX = Math.abs(x);
  const isFront = z >= 0;
  let mask = 0;

  if (ny > 0.835 || ny < 0.05) return 0;

  // Pecho: dos placas pectorales redondeadas al frente
  if (isFront && isInsideEllipse2D(absX, ny, 0.115, 0.745, 0.115, 0.055)) {
    mask |= MUSCLE_BITS.Pecho;
  }

  // Abdomen: óvalo anatómico redondeado (recto abdominal + oblicuos)
  if (isFront && isInsideEllipse2D(absX, ny, 0.0, 0.595, 0.165, 0.095)) {
    mask |= MUSCLE_BITS.Abdomen;
  }

  // Hombros: casquetes deltoideos redondeados en diagonal (frente y espalda)
  if (
    ny >= 0.72 &&
    isNearSegment2D(absX, ny, 0.185, 0.795, 0.295, 0.745, 0.05, -0.1, 1.12)
  ) {
    mask |= MUSCLE_BITS.Hombros;
  }

  // Bíceps (frente) y Tríceps (espalda) sobre el segmento redondeado del brazo superior
  if (
    absX >= 0.255 &&
    isNearSegment2D(absX, ny, 0.27, 0.725, 0.39, 0.62, 0.08, -0.04, 1.04)
  ) {
    mask |= isFront ? MUSCLE_BITS.Bíceps : MUSCLE_BITS.Tríceps;
  }

  // Antebrazos: cápsula redondeada del codo a la muñeca (sin invadir manos)
  if (
    absX >= 0.355 &&
    ny >= 0.475 &&
    ny <= 0.645 &&
    isNearSegment2D(absX, ny, 0.385, 0.625, 0.505, 0.485, 0.058, -0.05, 1.0)
  ) {
    mask |= MUSCLE_BITS.Antebrazos;
  }

  // Trapecio: óvalos redondeados en la parte superior central de la espalda
  if (
    !isFront &&
    (isInsideEllipse2D(absX, ny, 0.0, 0.785, 0.135, 0.048) ||
      isInsideEllipse2D(absX, ny, 0.0, 0.73, 0.068, 0.068))
  ) {
    mask |= MUSCLE_BITS.Trapecio;
  }

  // Dorsales: cápsulas redondeadas únicamente en los costados externos de la espalda
  if (
    !isFront &&
    absX >= 0.105 &&
    isNearSegment2D(absX, ny, 0.175, 0.75, 0.135, 0.615, 0.052, 0, 1)
  ) {
    mask |= MUSCLE_BITS.Dorsales;
  }

  // Espalda completa: cubre zona media/central además de Trapecio y Dorsales
  if (!isFront && isInsideEllipse2D(absX, ny, 0.0, 0.685, 0.155, 0.11)) {
    mask |= MUSCLE_BITS.Espalda;
  }

  // Glúteos: dos elipses redondeadas en los glúteos (sin invadir femoral)
  if (!isFront && isInsideEllipse2D(absX, ny, 0.09, 0.515, 0.105, 0.052)) {
    mask |= MUSCLE_BITS.Glúteos;
  }

  // Aductores: óvalo interno superior del muslo
  if (isInsideEllipse2D(absX, ny, 0.032, 0.41, 0.036, 0.052)) {
    mask |= MUSCLE_BITS.Aductores;
  }

  // Abductores: óvalo lateral externo del muslo (bajo el glúteo)
  if (isInsideEllipse2D(absX, ny, 0.185, 0.41, 0.032, 0.052)) {
    mask |= MUSCLE_BITS.Abductores;
  }

  // Cuádriceps (frente) y Femorales (espalda): óvalos anatómicos redondeados
  if (isFront && isInsideEllipse2D(absX, ny, 0.108, 0.355, 0.082, 0.105)) {
    mask |= MUSCLE_BITS.Cuádriceps;
  }

  if (!isFront && isInsideEllipse2D(absX, ny, 0.115, 0.36, 0.078, 0.092)) {
    mask |= MUSCLE_BITS.Femorales;
  }

  // Pantorrillas: parte posterior de la pierna baja
  if (!isFront && isInsideEllipse2D(absX, ny, 0.105, 0.165, 0.075, 0.075)) {
    mask |= MUSCLE_BITS.Pantorrillas;
  }

  return mask;
}

interface PreparedMeshEntry {
  geometry: THREE.BufferGeometry;
  vertexMaskBits: Uint16Array;
}

function HumanModel({
  selectedMuscle,
  onSelectMuscle,
  onTapPoint,
}: {
  selectedMuscle: MuscleGroup | null;
  onSelectMuscle: (muscle: MuscleGroup) => void;
  onTapPoint: (point: THREE.Vector3) => void;
}) {
  const { scene } = useGLTF('/models/human-anatomy.glb');

  const { centeredScene, minY, height, preparedMeshes } = useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const targetHeight = 2.35;
    const scale = targetHeight / (size.y || 1);
    clone.scale.setScalar(scale);
    clone.position.set(-center.x * scale, -center.y * scale - 0.05, -center.z * scale);
    clone.updateMatrixWorld(true);

    const scaledBox = new THREE.Box3().setFromObject(clone);
    const computedMinY = scaledBox.min.y;
    const computedHeight = scaledBox.max.y - scaledBox.min.y;

    const entries: PreparedMeshEntry[] = [];
    const worldVertex = new THREE.Vector3();

    clone.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh) || !obj.geometry) return;

      const geo = obj.geometry.clone();
      obj.geometry = geo;

      const posAttr = geo.getAttribute('position');
      const count = posAttr.count;
      const vertexMaskBits = new Uint16Array(count);
      const colors = new Float32Array(count * 3);

      for (let i = 0; i < count; i++) {
        worldVertex.fromBufferAttribute(posAttr, i).applyMatrix4(obj.matrixWorld);
        vertexMaskBits[i] = computeVertexHighlightMask(
          worldVertex.x,
          worldVertex.y,
          worldVertex.z,
          computedMinY,
          computedHeight,
        );
        colors[i * 3] = 0.85;
        colors[i * 3 + 1] = 0.85;
        colors[i * 3 + 2] = 0.88;
      }

      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      const baseMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
      const mat =
        baseMat instanceof THREE.MeshStandardMaterial
          ? baseMat.clone()
          : new THREE.MeshStandardMaterial({ roughness: 0.65, metalness: 0.1 });

      mat.vertexColors = true;
      obj.material = mat;

      entries.push({ geometry: geo, vertexMaskBits });
    });

    return {
      centeredScene: clone,
      minY: computedMinY,
      height: computedHeight,
      preparedMeshes: entries,
    };
  }, [scene]);

  // Iluminación controlada exclusivamente por la máscara anatómica
  useEffect(() => {
    const targetBit = selectedMuscle ? MUSCLE_BITS[selectedMuscle] : 0;

    for (const { geometry, vertexMaskBits } of preparedMeshes) {
      const colorAttr = geometry.getAttribute('color') as THREE.BufferAttribute;
      const arr = colorAttr.array as Float32Array;

      for (let i = 0; i < vertexMaskBits.length; i++) {
        const isSelected = targetBit !== 0 && (vertexMaskBits[i] & targetBit) !== 0;
        if (isSelected) {
          arr[i * 3] = 0.98;
          arr[i * 3 + 1] = 0.80;
          arr[i * 3 + 2] = 0.08;
        } else {
          arr[i * 3] = 0.85;
          arr[i * 3 + 1] = 0.85;
          arr[i * 3 + 2] = 0.88;
        }
      }

      colorAttr.needsUpdate = true;
    }
  }, [selectedMuscle, preparedMeshes]);

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const muscle = classifyMuscleFromWorldPoint(
      e.point.x,
      e.point.y,
      e.point.z,
      minY,
      height,
    );
    if (muscle) {
      onTapPoint(e.point.clone());
      onSelectMuscle(muscle);
    }
  };

  return <primitive object={centeredScene} onClick={handleClick} />;
}

export function AnatomyViewer3D({ selectedMuscle, onSelectMuscle }: AnatomyViewer3DProps) {
  const [tapMarker, setTapMarker] = useState<THREE.Vector3 | null>(null);

  return (
    <div className="relative h-[390px] w-full overflow-hidden rounded-2xl border border-zinc-800 bg-gradient-to-b from-[#161820] to-[#0b0c10]">
      <div className="pointer-events-none absolute top-2.5 left-0 right-0 z-10 text-center">
        <span className="rounded-full bg-black/60 px-3 py-1 text-[11px] font-medium text-zinc-300 backdrop-blur">
          Gira 360° y toca un músculo
        </span>
      </div>

      {selectedMuscle && (
        <div className="pointer-events-none absolute bottom-3 left-3 z-10 rounded-xl border border-yellow-400/40 bg-black/75 px-3 py-1.5 backdrop-blur">
          <span className="text-xs text-zinc-400">Músculo: </span>
          <span className="text-sm font-bold text-yellow-400">{selectedMuscle}</span>
        </div>
      )}

      <Canvas camera={{ position: [0, 0.15, 3.65], fov: 42 }}>
        <ambientLight intensity={0.75} />
        <directionalLight position={[3, 5, 4]} intensity={1.35} />
        <directionalLight position={[-3, 2, -4]} intensity={0.7} />

        <Suspense fallback={null}>
          <HumanModel
            selectedMuscle={selectedMuscle}
            onSelectMuscle={onSelectMuscle}
            onTapPoint={setTapMarker}
          />
          <Environment preset="studio" />
        </Suspense>

        {tapMarker && (
          <mesh position={tapMarker}>
            <sphereGeometry args={[0.035, 16, 16]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        )}

        <gridHelper args={[6, 18, '#3f3f46', '#1f2937']} position={[0, -1.25, 0]} />
        <OrbitControls
          enablePan={false}
          minDistance={2.3}
          maxDistance={4.8}
          minPolarAngle={Math.PI / 4}
          maxPolarAngle={Math.PI / 1.75}
        />
      </Canvas>
    </div>
  );
}

useGLTF.preload('/models/human-anatomy.glb');
