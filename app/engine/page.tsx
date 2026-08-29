"use client";

/* eslint-disable react-hooks/immutability, react-hooks/purity */

import { useRef, useState, useCallback, useMemo, Suspense } from "react";
import type { ComponentProps } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  PerspectiveCamera,
  Billboard,
  Text,
  OrbitControls,
} from "@react-three/drei";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import * as THREE from "three";

// --- Types ---

interface ModuleConfig {
  id: number;
  name: string;
  shortName: string;
  subtitle: string;
  desc: string;
  angle: number;
  orbitRadius: number;
  color: string;
  colorHex: number;
  emissiveHex: number;
  cardIcon: string;
  cardDesc: string;
}

interface NodeProps {
  config: ModuleConfig;
  isHovered: boolean;
  onHover: (id: number | null) => void;
  orbitAngle: number;
  orbitRadius: number;
}

interface TooltipProps {
  module: ModuleConfig | null;
}

interface InfoCardsProps {
  hoveredId: number | null;
}

// --- Constants ---

const DEFAULT_ORBIT_RADIUS = 3.25;
const ORBIT_SPEED = 0.0008;
const FONT_URL =
  "https://fonts.gstatic.com/s/spacegrotesk/v15/V8mQoQDjQSkFtoMM3T6r8E7mF71Q-gozuFaPOMjozpy3.woff2";

type TextProps = ComponentProps<typeof Text>;

function SafeText({ font, ...props }: TextProps) {
  return (
    <Suspense fallback={null}>
      <Text font={font ?? FONT_URL} {...props} />
    </Suspense>
  );
}

const MODULES: ModuleConfig[] = [
  {
    id: 0,
    name: "THE PAYBACK PULSE",
    shortName: "F.S SCORE",
    subtitle: "Solar feasibility and payback analysis",
    desc: "Uses your location, NASA POWER solar data, and electricity bill to estimate system size, costs, savings, payback, lifetime profit, and overall solar feasibility.",
    angle: Math.PI * 1.92,
    orbitRadius: 3.1,
    color: "#ff6e00",
    colorHex: 0xff6e00,
    emissiveHex: 0xff3300,
    cardIcon: "layers",
    cardDesc: `1. The user enters a monthly electricity bill amount or uploads a bill image for AI-assisted amount extraction.
2. If a bill image is uploaded, Gemini attempts to extract the monthly payable amount; otherwise the entered bill value is used directly.
3. Zenith uses the user's location and NASA POWER solar and climate data to estimate local solar production conditions.
4. The system estimates a recommended solar system size, panel count, installation cost, annual savings, and payback period.
5. A feasibility score and long-term profit estimate are generated from the modeled results.
6. When Gemini is configured, it provides a plain-language explanation of the calculated payback and investment attractiveness.`,
  },
  {
    id: 1,
    name: "THE SUBSIDY SCOUT",
    shortName: "GOV. SUBSIDY",
    subtitle: "Subsidy and policy-benefit estimates",
    desc: "Estimates applicable central and configured state incentives, models policy-related benefits, and shows how they affect projected solar costs and returns.",
    angle: Math.PI * 0.18,
    orbitRadius: 3.55,
    color: "#3b8fff",
    colorHex: 0x3b8fff,
    emissiveHex: 0x0044cc,
    cardIcon: "document",
    cardDesc: `1. The system estimates residential subsidy applicability from project type, system size, and selected jurisdiction.
2. It calculates central subsidy estimates and configured state incentive estimates for supported jurisdictions.
3. Residential and commercial projects are handled differently, with commercial projects modeling applicable tax-policy benefits separately.
4. The projected installation cost and modeled incentives are combined to estimate the financial impact.
5. The user is shown an estimated net system cost after modeled incentives are applied.
6. When Gemini is configured, it explains the modeled subsidy or policy-benefit result and includes eligibility limitations.`,
  },
  {
    id: 2,
    name: "THE 20 YEAR VISION",
    shortName: "FUTURE POTENTIAL",
    subtitle: "Long-term solar investment forecasting",
    desc: "Models a 20-year solar scenario using tariff escalation, system degradation, storage assumptions, financial metrics, and environmental impact estimates.",
    angle: Math.PI * 0.92,
    orbitRadius: 3.05,
    color: "#00d4aa",
    colorHex: 0x00d4aa,
    emissiveHex: 0x009977,
    cardIcon: "chart",
    cardDesc: `1. The system takes the modeled solar investment scenario as input.
2. It projects financial performance over a 20-year period.
3. The model applies configurable tariff escalation, O&M inflation, storage assumptions, and annual solar capacity degradation.
4. Financial metrics such as NPV, IRR, and payback period are calculated.
5. Environmental impact estimates, including carbon offset, are modeled alongside the financial results.
6. When the user clicks Ask AI and Gemini is configured, Zenith generates a short explanation of the modeled financial results.`,
  },
  {
    id: 3,
    name: "THE PHOTON HUNTER",
    shortName: "ROOFTOP ANALYSIS",
    subtitle: "OpenCV-assisted rooftop solar analysis",
    desc: "Uses rooftop video analysis and user calibration to estimate roof area, then models panel capacity, solar generation, coverage, and installation feasibility.",
    angle: Math.PI * 0.65,
    orbitRadius: 3.25,
    color: "#a855f7",
    colorHex: 0xa855f7,
    emissiveHex: 0x7020cc,
    cardIcon: "roof",
    cardDesc: `1. The user uploads a rooftop video for OpenCV-assisted analysis.
2. The system analyzes sampled video frames using computer vision to identify a candidate roof boundary.
3. The user calibrates the detected roof area using a known real-world measurement, allowing the system to estimate the roof's physical area.
4. Zenith applies a usable-area assumption and estimates the number of solar panels and system capacity the rooftop can support.
5. Panel placement, solar exposure, and energy generation are simulated using latitude-based orientation, solar-position calculations, selected panel hardware, and model-based loss assumptions.
6. Zenith presents a model-based rooftop feasibility summary, including estimated roof area, panel capacity, annual generation, coverage, and analysis limitations.`,
  },
  {
    id: 4,
    name: "THE GRID GUARDIAN",
    shortName: "GRID GUARDIAN",
    subtitle: "Simulated neighborhood energy optimization",
    desc: "Uses Lumen Logic, Zenith's linear-programming optimization engine, to simulate cost-optimized energy sharing across a fixed five-home neighborhood network.",
    angle: Math.PI * 1.34,
    orbitRadius: 3.42,
    color: "#facc15",
    colorHex: 0xfacc15,
    emissiveHex: 0xf59e0b,
    cardIcon: "grid",
    cardDesc: `1. The user configures a simulated five-home neighborhood energy network.
2. Household solar generation, electricity demand, and battery contribution values are defined, allowing surplus or deficit to be inferred.
3. Grid electricity pricing and peer-to-peer energy-sharing prices are set for the simulation.
4. Lumen Logic, Zenith's linear-programming optimization engine, uses PuLP to minimize simulated energy costs across the fixed five-home network.
5. The simulation visualizes optimized energy flows between homes and shows metrics such as shared energy, savings, efficiency, and grid imports.
6. The results provide a demonstration of how coordinated energy sharing could improve energy use and costs in a simulated neighborhood microgrid.`,
  },
];

const DECISION_LAYER_CARDS = [
  {
    id: 0,
    title: "THE PAYBACK PULSE",
    color: MODULES[0].color,
    cardDesc: MODULES[0].cardDesc,
  },
  {
    id: 1,
    title: "THE SUBSIDY SCOUT",
    color: MODULES[1].color,
    cardDesc: MODULES[1].cardDesc,
  },
  {
    id: 2,
    title: "THE 20 YEAR VISION",
    color: MODULES[2].color,
    cardDesc: MODULES[2].cardDesc,
  },
  {
    id: 3,
    title: "THE PHOTON HUNTER",
    color: MODULES[3].color,
    cardDesc: MODULES[3].cardDesc,
  },
  {
    id: 4,
    title: "THE GRID GUARDIAN",
    color: MODULES[4].color,
    cardDesc: MODULES[4].cardDesc,
  },
];

const NODE_HEIGHTS: Record<number, number> = {
  0: 0.18,
  1: 0.06,
  2: -0.52,
  3: 0.26,
  4: -0.08,
};

const LABEL_CONFIG: Record<
  number,
  { offset: [number, number, number]; align: "left" | "right" | "center" }
> = {
  0: { offset: [0.92, 0.2, 0], align: "left" },
  1: { offset: [1.05, -0.05, 0], align: "left" },
  2: { offset: [0, -1.05, 0], align: "center" },
  3: { offset: [-1.1, 0.25, 0], align: "right" },
  4: { offset: [-1.04, -0.08, 0], align: "right" },
};

// --- Utilities ---

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function nodePosition(angle: number, radius: number, time: number, id: number): THREE.Vector3 {
  const x = Math.cos(angle) * radius;
  const z = Math.sin(angle) * radius;
  const bob = Math.sin(angle * 1.6) * 0.18 + Math.sin(time * 0.6 + id * 1.1) * 0.05;
  const y = bob + (NODE_HEIGHTS[id] ?? 0);
  return new THREE.Vector3(x, y, z);
}

// --- Tooltip Overlay ---

function Tooltip({ module }: TooltipProps) {
  if (!module) return null;

  return (
    <div
      style={{
        position: "absolute",
        top: "24px",
        right: "24px",
        width: "260px",
        background: "linear-gradient(140deg, rgba(8,8,12,0.92), rgba(12,12,18,0.92))",
        border: `1px solid ${module.color}`,
        borderRadius: "14px",
        padding: "16px 16px 18px",
        boxShadow: "0 12px 30px rgba(0,0,0,0.45)",
        pointerEvents: "none",
        backdropFilter: "blur(6px)",
      }}
    >
      <div
        style={{
          fontSize: "10px",
          letterSpacing: "3px",
          textTransform: "uppercase",
          color: module.color,
          marginBottom: "10px",
          fontWeight: 700,
        }}
      >
        Active Module
      </div>
      <div
        style={{
          fontSize: "16px",
          fontWeight: 800,
          letterSpacing: "0.08em",
          color: "#ffffff",
          textTransform: "uppercase",
          marginBottom: "8px",
        }}
      >
        {module.name}
      </div>
      <div
        style={{
          fontSize: "12px",
          lineHeight: 1.5,
          color: module.color,
          marginBottom: "10px",
          fontWeight: 700,
        }}
      >
        {module.subtitle}
      </div>
      <div
        style={{
          fontSize: "12px",
          lineHeight: 1.6,
          color: "rgba(255,255,255,0.62)",
          marginBottom: "12px",
        }}
      >
        {module.desc}
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          fontSize: "10px",
          whiteSpace: "pre-line",
          textTransform: "uppercase",
          letterSpacing: "2px",
          color: "rgba(255,255,255,0.4)",
        }}
      >
        <span
          style={{
            width: "8px",
            height: "8px",
            borderRadius: "999px",
            background: module.color,
            boxShadow: `0 0 8px ${module.color}`,
            display: "inline-block",
          }}
        />
        Service overview
      </div>
    </div>
  );
}

// --- Solar Sphere (center) ---

function SolarSphere({ isAnyHovered }: { isAnyHovered: boolean }) {
  const meshRef = useRef<THREE.Mesh>(null!);
  const halo1 = useRef<THREE.Mesh>(null!);
  const halo2 = useRef<THREE.Mesh>(null!);
  const ring1 = useRef<THREE.Mesh>(null!);
  const ring2 = useRef<THREE.Mesh>(null!);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const pulse = 0.6 + 0.4 * Math.sin(t * Math.PI);
    if (meshRef.current) {
      const mat = meshRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = lerp(mat.emissiveIntensity, isAnyHovered ? 0.5 : pulse, 0.05);
      meshRef.current.rotation.y = t * 0.14;
    }
    if (halo1.current) halo1.current.scale.setScalar(1 + 0.07 * Math.sin(t * 1.5));
    if (halo2.current) halo2.current.scale.setScalar(1 + 0.05 * Math.sin(t * 1.5 + 1));
    if (ring1.current) ring1.current.rotation.y = t * 0.08;
    if (ring2.current) {
      ring2.current.rotation.z += 0.0009;
      ring2.current.rotation.y += 0.0004;
    }
  });

  return (
    <group>
      {/* Core */}
      <mesh ref={meshRef}>
        <sphereGeometry args={[0.95, 48, 48]} />
        <meshStandardMaterial
          color="#ff7a00"
          emissive="#ff4a00"
          emissiveIntensity={0.95}
          roughness={0.15}
          metalness={0.1}
        />
      </mesh>

      {/* Outer halo layers */}
      <mesh ref={halo1}>
        <sphereGeometry args={[1.25, 16, 16]} />
        <meshBasicMaterial
          color="#ff5500"
          transparent
          opacity={0.04}
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <mesh ref={halo2}>
        <sphereGeometry args={[1.65, 16, 16]} />
        <meshBasicMaterial
          color="#ff4400"
          transparent
          opacity={0.025}
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Orbit ring 1 */}
      <mesh ref={ring1} rotation={[Math.PI / 2.6, 0, 0]}>
        <torusGeometry args={[1.9, 0.024, 10, 100]} />
        <meshBasicMaterial
          color="#ff7700"
          transparent
          opacity={0.45}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Orbit ring 2 */}
      <mesh ref={ring2} rotation={[Math.PI / 2, 0, Math.PI / 4.5]}>
        <torusGeometry args={[2.5, 0.015, 10, 100]} />
        <meshBasicMaterial
          color="#ffaa00"
          transparent
          opacity={0.2}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Center label */}
      <Billboard position={[0, -1.25, 0]}>
        <SafeText
          fontSize={0.11}
          color="#ff9940"
          anchorX="center"
          anchorY="middle"
          letterSpacing={0.12}
        >
          SOLAR DECISION ENGINE
        </SafeText>
      </Billboard>
    </group>
  );
}

// --- Connection Lines ---

function ConnectionLine({
  start,
  color,
  isHovered,
  idx,
  orbitAngle,
  orbitRadius,
  moduleId,
}: {
  start: THREE.Vector3;
  color: number;
  isHovered: boolean;
  idx: number;
  orbitAngle: number;
  orbitRadius: number;
  moduleId: number;
}) {
  const lineRef = useRef<THREE.Line>(null!);
  const angleRef = useRef(orbitAngle);

  const points = useMemo(
    () => [start, nodePosition(orbitAngle, orbitRadius, 0, moduleId)],
    [start, orbitAngle, orbitRadius, moduleId]
  );
  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry().setFromPoints(points);
    return geo;
  }, [points]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    angleRef.current += ORBIT_SPEED;

    const end = nodePosition(angleRef.current, orbitRadius, t, moduleId);
    const position = geometry.getAttribute("position") as THREE.BufferAttribute;
    position.setXYZ(0, start.x, start.y, start.z);
    position.setXYZ(1, end.x, end.y, end.z);
    position.needsUpdate = true;

    if (lineRef.current) {
      const mat = lineRef.current.material as THREE.LineBasicMaterial;
      const baseOpacity = 0.12 + 0.18 * (0.5 + 0.5 * Math.sin(t * 1.7 + idx * 1.15));
      mat.opacity = lerp(mat.opacity, isHovered ? 1.0 : baseOpacity, 0.08);
    }
  });

  return (
    <primitive object={new THREE.Line(geometry, new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }))} ref={lineRef} />
  );
}

// --- FS Score Node ---

function FSScoreNode({ isHovered, color, emissive }: { isHovered: boolean; color: number; emissive: number }) {
  const groupRef = useRef<THREE.Group>(null!);
  const heights = [0.11, 0.1, 0.09, 0.09, 0.08];
  const widths = [0.76, 0.65, 0.54, 0.43, 0.32];

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (groupRef.current) {
      groupRef.current.position.y = Math.sin(t * 1.1) * 0.1;
    }
  });

  let y = -0.32;
  return (
    <group ref={groupRef}>
      {heights.map((h, j) => {
        const posY = y + h / 2;
        y += h + 0.055;
        return (
          <mesh key={j} position={[0, posY, 0]}>
            <boxGeometry args={[widths[j], h, widths[j] * 0.62]} />
            <meshStandardMaterial
              color={color}
              emissive={emissive}
              emissiveIntensity={isHovered ? 0.7 + j * 0.1 : 0.15 + j * 0.07}
              roughness={0.3}
              metalness={0.7}
            />
          </mesh>
        );
      })}
    </group>
  );
}

// --- Future Potential Node ---

function FuturePotentialNode({ isHovered, color, emissive }: { isHovered: boolean; color: number; emissive: number }) {
  const barRefs = useRef<THREE.Mesh[]>([]);
  const barHeights = [0.25, 0.44, 0.68, 0.94, 1.24];

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    barRefs.current.forEach((bar, j) => {
      if (!bar) return;
      const f = 1 + 0.14 * Math.sin(t * 1.6 + j * 0.55);
      bar.scale.y = f;
      bar.position.y = (barHeights[j] * f) / 2 - 0.48;
    });
  });

  return (
    <group>
      {barHeights.map((h, j) => (
        <mesh
          key={j}
          ref={(el) => { if (el) barRefs.current[j] = el; }}
          position={[-0.36 + j * 0.18, h / 2 - 0.48, 0]}
        >
          <boxGeometry args={[0.13, h, 0.13]} />
          <meshStandardMaterial
            color={color}
            emissive={emissive}
            emissiveIntensity={isHovered ? 0.8 + j * 0.06 : 0.2 + j * 0.055}
            roughness={0.2}
            metalness={0.8}
          />
        </mesh>
      ))}
      {/* Base platform */}
      <mesh position={[0, -0.52, 0]}>
        <boxGeometry args={[0.96, 0.045, 0.3]} />
        <meshStandardMaterial color={color} emissive={emissive} emissiveIntensity={0.1} roughness={0.5} metalness={0.6} />
      </mesh>
    </group>
  );
}

// --- Gov Subsidy Node ---

function GovSubsidyNode({ isHovered, color, emissive }: { isHovered: boolean; color: number; emissive: number }) {
  const stampRef = useRef<THREE.Mesh>(null!);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (stampRef.current) {
      stampRef.current.position.y = 0.5 + Math.abs(Math.sin(t * 1.9)) * 0.35;
      stampRef.current.rotation.y = t * 0.9;
      const mat = stampRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = isHovered ? 1.4 : 0.9 + 0.4 * Math.sin(t * 3.5);
    }
  });

  const slabWidths = [0.88, 0.84, 0.80, 0.92];
  const slabDepths = [0.64, 0.60, 0.56, 0.68];

  return (
    <group>
      {slabWidths.map((w, j) => (
        <mesh
          key={j}
          position={[0, j * 0.11 - 0.33, 0]}
          rotation={[0, j % 2 === 0 ? 0.06 : -0.06, 0]}
        >
          <boxGeometry args={[w, 0.065, slabDepths[j]]} />
          <meshStandardMaterial
            color={color}
            emissive={emissive}
            emissiveIntensity={isHovered ? 0.45 : 0.07 + j * 0.04}
            roughness={0.4}
            metalness={0.6}
          />
        </mesh>
      ))}
      {/* Stamp */}
      <mesh ref={stampRef} position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.12, 0.12, 0.05, 20]} />
        <meshStandardMaterial
          color={color}
          emissive={emissive}
          emissiveIntensity={1.0}
          roughness={0.1}
          metalness={0.9}
        />
      </mesh>
    </group>
  );
}

// --- Rooftop Node ---

function RooftopNode({ isHovered, color, emissive }: { isHovered: boolean; color: number; emissive: number }) {
  const panelRefs = useRef<THREE.Mesh[]>([]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    panelRefs.current.forEach((p, i) => {
      if (!p) return;
      const mat = p.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = isHovered
        ? 0.9 + 0.3 * Math.sin(t * 2.5 + i * 0.4)
        : 0.4 + 0.25 * Math.sin(t * 2.2 + i * 0.6);
    });
  });

  const panels: Array<{ x: number; y: number; z: number; rx: number }> = [];
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      panels.push({ x: -0.2 + c * 0.22, y: 0.32 - r * 0.15, z: -0.14 + r * 0.2, rx: -0.45 });
    }
  }

  return (
    <group>
      {/* Roof base */}
      <mesh position={[0, 0.06, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[0.72, 0.72, 4, 1]} />
        <meshStandardMaterial
          color={color}
          emissive={emissive}
          emissiveIntensity={isHovered ? 0.25 : 0.08}
          roughness={0.72}
          metalness={0.2}
        />
      </mesh>
      {/* Solar panels */}
      {panels.map((p, i) => (
        <mesh
          key={i}
          ref={(el) => { if (el) panelRefs.current[i] = el; }}
          position={[p.x, p.y, p.z]}
          rotation={[p.rx, 0, 0]}
        >
          <boxGeometry args={[0.19, 0.02, 0.12]} />
          <meshStandardMaterial
            color={0x040a16}
            emissive={emissive}
            emissiveIntensity={0.5}
            roughness={0.1}
            metalness={0.95}
          />
        </mesh>
      ))}
    </group>
  );
}

// --- Grid Guardian Node ---

const GRID_GUARDIAN_POINTS = [
  new THREE.Vector3(0, 0.08, 0),
  new THREE.Vector3(-0.54, 0.34, -0.18),
  new THREE.Vector3(0.52, 0.28, -0.12),
  new THREE.Vector3(-0.42, -0.28, 0.18),
  new THREE.Vector3(0.48, -0.24, 0.14),
];

const GRID_GUARDIAN_EDGES = [
  [0, 1],
  [0, 2],
  [0, 3],
  [0, 4],
  [1, 2],
  [3, 4],
] as const;

function EnergyLink({
  start,
  end,
  color,
  isHovered,
}: {
  start: THREE.Vector3;
  end: THREE.Vector3;
  color: number;
  isHovered: boolean;
}) {
  const lineRef = useRef<THREE.Line>(null!);
  const geometry = useMemo(() => new THREE.BufferGeometry().setFromPoints([start, end]), [start, end]);

  useFrame(({ clock }) => {
    if (!lineRef.current) return;
    const mat = lineRef.current.material as THREE.LineBasicMaterial;
    const shimmer = 0.32 + 0.16 * Math.sin(clock.getElapsedTime() * 2.2 + start.x * 5);
    mat.opacity = lerp(mat.opacity, isHovered ? 0.78 : shimmer, 0.08);
  });

  return (
    <primitive
      object={new THREE.Line(
        geometry,
        new THREE.LineBasicMaterial({
          color,
          transparent: true,
          opacity: 0.36,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )}
      ref={lineRef}
    />
  );
}

function GridGuardianNode({ isHovered, color, emissive }: { isHovered: boolean; color: number; emissive: number }) {
  const groupRef = useRef<THREE.Group>(null!);
  const nodeRefs = useRef<THREE.Mesh[]>([]);
  const pulseRefs = useRef<THREE.Mesh[]>([]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();

    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(t * 0.45) * 0.18;
      groupRef.current.position.y = Math.sin(t * 1.05) * 0.04;
    }

    nodeRefs.current.forEach((node, i) => {
      if (!node) return;
      const pulse = 1 + 0.04 * Math.sin(t * 2.4 + i * 0.8) + (isHovered ? 0.06 : 0);
      node.scale.setScalar(pulse);
      const mat = node.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = isHovered ? 0.9 : 0.36 + 0.16 * Math.sin(t * 2 + i);
    });

    pulseRefs.current.forEach((pulse, i) => {
      if (!pulse) return;
      const [from, to] = GRID_GUARDIAN_EDGES[i % GRID_GUARDIAN_EDGES.length];
      const progress = (t * 0.34 + i * 0.19) % 1;
      pulse.position.lerpVectors(GRID_GUARDIAN_POINTS[from], GRID_GUARDIAN_POINTS[to], progress);
      const mat = pulse.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = isHovered ? 1.8 : 1.15;
    });
  });

  return (
    <group ref={groupRef}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.62, 0.018, 8, 64]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={isHovered ? 0.46 : 0.24}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {GRID_GUARDIAN_EDGES.map(([from, to]) => (
        <EnergyLink
          key={`${from}-${to}`}
          start={GRID_GUARDIAN_POINTS[from]}
          end={GRID_GUARDIAN_POINTS[to]}
          color={color}
          isHovered={isHovered}
        />
      ))}

      {GRID_GUARDIAN_POINTS.map((point, i) => (
        <group key={i} position={point}>
          <mesh
            ref={(el) => {
              if (el) nodeRefs.current[i] = el;
            }}
          >
            <sphereGeometry args={[i === 0 ? 0.15 : 0.095, 20, 20]} />
            <meshStandardMaterial
              color={color}
              emissive={emissive}
              emissiveIntensity={i === 0 ? 0.75 : 0.35}
              roughness={0.18}
              metalness={0.75}
            />
          </mesh>
          {i > 0 && (
            <mesh position={[0, -0.105, 0]} scale={[1, 0.7, 1]}>
              <coneGeometry args={[0.13, 0.16, 4, 1]} />
              <meshStandardMaterial
                color={0x17120a}
                emissive={emissive}
                emissiveIntensity={isHovered ? 0.28 : 0.12}
                roughness={0.45}
                metalness={0.55}
              />
            </mesh>
          )}
        </group>
      ))}

      {GRID_GUARDIAN_EDGES.slice(0, 5).map((_, i) => (
        <mesh
          key={i}
          ref={(el) => {
            if (el) pulseRefs.current[i] = el;
          }}
        >
          <sphereGeometry args={[0.04, 12, 12]} />
          <meshStandardMaterial
            color={color}
            emissive={emissive}
            emissiveIntensity={1.2}
            roughness={0.05}
            metalness={0.85}
          />
        </mesh>
      ))}
    </group>
  );
}

// --- Module Node (orbital wrapper) ---

function ModuleNode({ config, isHovered, onHover, orbitAngle, orbitRadius }: NodeProps) {
  const groupRef = useRef<THREE.Group>(null!);
  const ringRef = useRef<THREE.Mesh>(null!);
  const angleRef = useRef(orbitAngle);

  const initialPosition = useMemo(
    () => nodePosition(orbitAngle, orbitRadius, 0, config.id),
    [config.id, orbitAngle, orbitRadius]
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    angleRef.current += ORBIT_SPEED;
    const targetPos = nodePosition(angleRef.current, orbitRadius, t, config.id);

    if (groupRef.current) {
      groupRef.current.position.lerp(targetPos, 0.06);
      const targetScale = isHovered ? 1.15 : 1.0;
      groupRef.current.scale.lerp(
        new THREE.Vector3(targetScale, targetScale, targetScale),
        0.09
      );
      groupRef.current.lookAt(0, groupRef.current.position.y, 0);
    }
    if (ringRef.current) {
      const mat = ringRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = lerp(mat.opacity, isHovered ? 0.9 : 0.4, 0.06);
      ringRef.current.rotation.z = t * 0.6 + config.id;
    }
  });

  const nodeMap: Record<number,React.ReactNode> = {
    0: <FSScoreNode isHovered={isHovered} color={config.colorHex} emissive={config.emissiveHex} />,
    1: <GovSubsidyNode isHovered={isHovered} color={config.colorHex} emissive={config.emissiveHex} />,
    2: <FuturePotentialNode isHovered={isHovered} color={config.colorHex} emissive={config.emissiveHex} />,
    3: <RooftopNode isHovered={isHovered} color={config.colorHex} emissive={config.emissiveHex} />,
    4: <GridGuardianNode isHovered={isHovered} color={config.colorHex} emissive={config.emissiveHex} />,
  };

  const labelConfig = LABEL_CONFIG[config.id] ?? { offset: [0, 1.05, 0], align: "center" };
  const anchorX =
    labelConfig.align === "left"
      ? "left"
      : labelConfig.align === "right"
      ? "right"
      : "center";

  return (
    <group ref={groupRef} position={initialPosition}>
      {/* Glow ring beneath */}
      <mesh ref={ringRef} position={[0, -0.8, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.55, 0.035, 8, 52]} />
        <meshBasicMaterial
          color={config.colorHex}
          transparent
          opacity={0.5}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Module geometry */}
      {nodeMap[config.id]}

      {/* Hover hitbox (invisible) */}
      <mesh
        onPointerEnter={() => onHover(config.id)}
        onPointerLeave={() => onHover(null)}
      >
        <sphereGeometry args={[0.9, 8, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Billboard label */}
      <Billboard position={labelConfig.offset}>
        <SafeText
          fontSize={0.14}
          color="rgba(255,255,255,0.95)"
          anchorX={anchorX}
          anchorY="middle"
          letterSpacing={0.14}
          textAlign={anchorX}
          outlineWidth={0.002}
          outlineColor="rgba(0,0,0,0.6)"
        >
          {config.shortName}
        </SafeText>
        <SafeText
          fontSize={0.095}
          color="rgba(255,255,255,0.45)"
          anchorX={anchorX}
          anchorY="middle"
          position={[0, -0.2, 0]}
          letterSpacing={0.06}
          textAlign={anchorX}
        >
          {config.id === 0 ? "Benefit Analysis" :
           config.id === 1 ? "Eligibility Intel" :
           config.id === 2 ? "Forecast" :
           config.id === 3 ? "Technical Optimizer" : "Network Optimizer"}
        </SafeText>
      </Billboard>
    </group>
  );
}

// --- Orbital Angles Manager ---

function OrbitalSystem({ hoveredId, onHover }: { hoveredId: number | null; onHover: (id: number | null) => void }) {
  return (
    <>
      {MODULES.map((mod, i) => (
        <group key={mod.id}>
          <ModuleNode
            config={mod}
            isHovered={hoveredId === mod.id}
            onHover={onHover}
            orbitAngle={mod.angle}
            orbitRadius={mod.orbitRadius ?? DEFAULT_ORBIT_RADIUS}
          />
          <ConnectionLine
            start={new THREE.Vector3(0, 0, 0)}
            color={mod.colorHex}
            isHovered={hoveredId === mod.id}
            idx={i}
            orbitAngle={mod.angle}
            orbitRadius={mod.orbitRadius ?? DEFAULT_ORBIT_RADIUS}
            moduleId={mod.id}
          />
        </group>
      ))}
    </>
  );
}

// --- Camera Controller ---

function CameraController({ hoveredId, isUserControlled }: { hoveredId: number | null; isUserControlled: boolean }) {
  const { camera } = useThree();
  useFrame(({ clock }) => {
    if (isUserControlled) return;

    const t = clock.getElapsedTime();
    const targetZ = hoveredId !== null ? 7.1 : 8.4;
    const driftX = Math.sin(t * 0.12) * 0.35;
    const driftY = Math.sin(t * 0.1 + 1.2) * 0.08;
    const targetX = -1.4 + driftX;
    const targetY = 3.15 + driftY;
    camera.position.x = lerp(camera.position.x, targetX, 0.02);
    camera.position.z = lerp(camera.position.z, targetZ, 0.02);
    camera.position.y = lerp(camera.position.y, targetY, 0.02);
    camera.lookAt(0, 0.1, 0);
  });

  return null;
}

// --- Scene Environment ---

function SceneEnvironment() {
  const particlePos = useMemo(() => {
    const count = 1200;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 36;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 24;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 24;
    }
    return arr;
  }, []);

  const particleGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(particlePos, 3));
    return geo;
  }, [particlePos]);

  const grid = useMemo(() => {
    const helper = new THREE.GridHelper(26, 30, 0x1a0a00, 0x0a0e1a);
    const mat = helper.material as THREE.LineBasicMaterial;
    mat.transparent = true;
    mat.opacity = 0.22;
    return helper;
  }, []);

  return (
    <>
      {/* Lights */}
      <ambientLight intensity={0.95} color="#0a0a16" />
      <directionalLight position={[4, 7, 4]} intensity={1.1} color="#ffffff" />
      <pointLight position={[-5, 1, -5]} intensity={3.2} color="#ff6e00" distance={18} decay={2} />
      <pointLight position={[5, -2, 5]} intensity={1.05} color="#1e40af" distance={14} decay={2} />

      {/* Starfield */}
      <primitive
        object={new THREE.Points(particleGeo, new THREE.PointsMaterial({
          color: 0xffffff,
          size: 0.018,
          transparent: true,
          opacity: 0.22,
          sizeAttenuation: true,
        }))}
      />

      {/* Grid floor */}
      <primitive object={grid} position={[0, -3.05, 0]} />
    </>
  );
}

// --- Info Cards ---

function InfoCards({ hoveredId }: InfoCardsProps) {
  return (
    <div
      style={{
        padding: "42px 24px 80px",
        background: "#050505",
      }}
    >
      <div
        style={{
          maxWidth: "1120px",
          margin: "0 auto 24px",
        }}
      >
        <div
          style={{
            fontSize: "11px",
            letterSpacing: "4px",
            textTransform: "uppercase",
            color: "rgba(255,255,255,0.35)",
          }}
        >
          Module Intelligence
        </div>
        <div
          style={{
            fontSize: "22px",
            fontWeight: 800,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            marginTop: "10px",
          }}
        >
          Decision Layer Highlights
        </div>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "16px",
          maxWidth: "1120px",
          margin: "0 auto",
        }}
      >
        {DECISION_LAYER_CARDS.map((card) => {
          const isActive = hoveredId === card.id;
          return (
            <div
              key={card.id}
              style={{
                borderRadius: "16px",
                padding: "20px 24px",
                background: "rgba(255,255,255,0.03)",
                border: `1px solid ${isActive ? card.color : "rgba(255,255,255,0.08)"}`,
                boxShadow: isActive ? `0 12px 24px rgba(0,0,0,0.45), 0 0 18px ${card.color}22` : "0 10px 20px rgba(0,0,0,0.35)",
                transform: isActive ? "translateY(-4px)" : "translateY(0)",
                transition: "transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: "10px",
                }}
              >
                <div
                  style={{
                    fontSize: "16px",
                    letterSpacing: "3px",
                    textTransform: "uppercase",
                    color: card.color,
                    fontWeight: 700,
                  }}
                >
                  {card.title}
                </div>
                <div
                  style={{
                    width: "10px",
                    height: "10px",
                    borderRadius: "999px",
                    background: card.color,
                    boxShadow: `0 0 8px ${card.color}`,
                  }}
                />
              </div>
              <div
                style={{
                  fontSize: "15px",
                  color: "rgba(255,255,255,0.6)",
                  lineHeight: 1.85,
                  whiteSpace: "pre-line",
                }}
              >
                {card.cardDesc}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// --- Main Export ---

export default function SolarDecisionOverview() {
  const [hoveredId, setHoveredId] = useState<number | null>(null);
  const [isUserControlled, setIsUserControlled] = useState(false);

  const handleHover = useCallback((id: number | null) => {
    setHoveredId(id);
  }, []);

  const hoveredModule = hoveredId !== null ? MODULES.find((mod) => mod.id === hoveredId) ?? null : null;

  return (
    <div
      style={{
        background: "#050505",
        color: "#ffffff",
        fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif",
        width: "100%",
        minHeight: "100vh",
        overflowX: "hidden",
      }}
    >
      {/* -- Hero -- */}
      <div
        style={{
          padding: "112px 24px 52px",
          textAlign: "center",
        }}
      >
        <div
          style={{
            fontSize: "10px",
            letterSpacing: "5px",
            textTransform: "uppercase",
            color: "#ff6e00",
            marginBottom: "16px",
            fontWeight: 600,
            opacity: 0.85,
          }}
        >
          3D Architecture Visualization
        </div>
        <h1
          style={{
            fontSize: "clamp(32px, 5.5vw, 68px)",
            fontWeight: 900,
            letterSpacing: "0.07em",
            textTransform: "uppercase",
            lineHeight: 0.95,
            color: "#ffffff",
            marginBottom: "20px",
          }}
        >
          How Zenith Works?
        </h1>
        <p
          style={{
            fontSize: "13px",
            color: "rgba(255,255,255,0.4)",
            maxWidth: "480px",
            margin: "0 auto",
            lineHeight: 1.75,
          }}
        >
          From feasibility scoring to subsidy optimization - everything required
          to deploy rooftop solar intelligently.
        </p>
        <div
          style={{
            width: "48px",
            height: "2px",
            background: "#ff6e00",
            margin: "28px auto 0",
            opacity: 0.55,
          }}
        />
      </div>

      {/* -- 3D Canvas -- */}
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "520px",
          background: "#050505",
        }}
      >
        <Canvas
          style={{ display: "block", width: "100%", height: "100%" }}
          gl={{ antialias: true, alpha: false }}
          onCreated={({ gl }) => gl.setClearColor("#050505", 1)}
        >
          <PerspectiveCamera makeDefault position={[0, 3.4, 8.6]} fov={48} near={0.1} far={120} />
          <CameraController hoveredId={hoveredId} isUserControlled={isUserControlled} />
          <OrbitControls
            enablePan={false}
            enableZoom={false}
            enableDamping
            dampingFactor={0.08}
            rotateSpeed={0.55}
            minPolarAngle={Math.PI * 0.2}
            maxPolarAngle={Math.PI * 0.62}
            target={[0, 0.1, 0]}
            onStart={() => setIsUserControlled(true)}
          />

          <SceneEnvironment />
          <SolarSphere isAnyHovered={hoveredId !== null} />
          <OrbitalSystem hoveredId={hoveredId} onHover={handleHover} />

          <EffectComposer>
            <Bloom
              intensity={0.55}
              luminanceThreshold={0.18}
              luminanceSmoothing={0.8}
              mipmapBlur
            />
            <Vignette eskil={false} offset={0.15} darkness={0.7} />
          </EffectComposer>
        </Canvas>

        {/* Tooltip overlay */}
        <Tooltip module={hoveredModule} />

        {/* Hover hint */}
        <div
          style={{
            position: "absolute",
            bottom: "16px",
            left: "50%",
            transform: "translateX(-50%)",
            fontSize: "9px",
            letterSpacing: "2px",
            color: "rgba(255,255,255,0.2)",
            textTransform: "uppercase",
            pointerEvents: "none",
          }}
        >
          Hover a module node to inspect
        </div>
      </div>

      {/* -- Info Cards -- */}
      <InfoCards hoveredId={hoveredId} />
    </div>
  );
}
