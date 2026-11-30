"use client";

import React, { useRef, useState, useEffect } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Environment, ContactShadows, Text, RoundedBox } from "@react-three/drei";
import * as THREE from "three";

export interface LabState {
  volume: number; // ml (0 a 250)
  color: string;
  ph: number;
  temp: number;
  burnerOn: boolean;
  isBubbling: boolean;
  isSmoking: boolean;
  isExploding: boolean;
  shakeIntensity: number;
}

interface DropParticle {
  id: number;
  y: number;
  color: string;
}

// Componente da Pipeta e Gotas
function PipetteAndDrops({
  activeReagentColor,
  dropTrigger,
}: {
  activeReagentColor: string;
  dropTrigger: number;
}) {
  const [drops, setDrops] = useState<DropParticle[]>([]);
  const pipetteRef = useRef<THREE.Group>(null);

  useEffect(() => {
    if (dropTrigger === 0) return;
    const newDrop: DropParticle = {
      id: Date.now() + Math.random(),
      y: 1.55,
      color: activeReagentColor,
    };
    setDrops((prev) => [...prev, newDrop]);

    // Pequena animação de apertar o bulbo da pipeta
    if (pipetteRef.current) {
      pipetteRef.current.position.y = 2.05;
      setTimeout(() => {
        if (pipetteRef.current) pipetteRef.current.position.y = 2.15;
      }, 120);
    }
  }, [dropTrigger, activeReagentColor]);

  useFrame((_, delta) => {
    setDrops((prev) =>
      prev
        .map((d) => ({ ...d, y: d.y - delta * 3.8 }))
        .filter((d) => d.y > 0.2)
    );
  });

  return (
    <group>
      {/* Pipeta suspensa acima do Béquer */}
      <group ref={pipetteRef} position={[0, 2.15, 0]}>
        {/* Tubo de vidro */}
        <mesh position={[0, 0, 0]}>
          <cylinderGeometry args={[0.04, 0.015, 1.1, 16]} />
          <meshPhysicalMaterial
            color="#ffffff"
            transparent
            opacity={0.45}
            roughness={0.1}
            transmission={0.9}
          />
        </mesh>
        {/* Líquido dentro da pipeta */}
        <mesh position={[0, -0.15, 0]}>
          <cylinderGeometry args={[0.032, 0.012, 0.65, 16]} />
          <meshStandardMaterial color={activeReagentColor} />
        </mesh>
        {/* Bulbo de borracha superior */}
        <mesh position={[0, 0.68, 0]}>
          <sphereGeometry args={[0.11, 16, 16]} />
          <meshStandardMaterial color="#0284c7" roughness={0.4} />
        </mesh>
      </group>

      {/* Gotas caindo */}
      {drops.map((drop) => (
        <mesh key={drop.id} position={[0, drop.y, 0]}>
          <sphereGeometry args={[0.045, 12, 12]} />
          <meshStandardMaterial color={drop.color} emissive={drop.color} emissiveIntensity={0.2} />
        </mesh>
      ))}
    </group>
  );
}

// Componente de Bolhas e Fumaça
function ReactionParticles({
  isBubbling,
  isSmoking,
  isExploding,
  liquidHeight,
}: {
  isBubbling: boolean;
  isSmoking: boolean;
  isExploding: boolean;
  liquidHeight: number;
}) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.getElapsedTime();
    groupRef.current.children.forEach((child, idx) => {
      if (isSmoking || isExploding) {
        child.position.y = ((t * 1.8 + idx * 0.4) % 2.4) + liquidHeight;
        child.position.x = Math.sin(t * 2 + idx) * (isExploding ? 0.55 : 0.22);
        child.position.z = Math.cos(t * 2 + idx) * (isExploding ? 0.55 : 0.22);
        const s = isExploding ? 0.28 : 0.14;
        child.scale.set(s, s, s);
      } else if (isBubbling) {
        child.position.y = ((t * 1.2 + idx * 0.3) % Math.max(0.2, liquidHeight));
        child.position.x = Math.sin(idx * 5) * 0.32;
        child.position.z = Math.cos(idx * 5) * 0.32;
        child.scale.set(0.04, 0.04, 0.04);
      } else {
        child.scale.set(0, 0, 0);
      }
    });
  });

  return (
    <group ref={groupRef}>
      {Array.from({ length: 14 }).map((_, i) => (
        <mesh key={i}>
          <sphereGeometry args={[1, 10, 10]} />
          <meshStandardMaterial
            color={isExploding ? "#f97316" : isSmoking ? "#cbd5e1" : "#ffffff"}
            transparent
            opacity={isExploding ? 0.85 : 0.55}
          />
        </mesh>
      ))}
    </group>
  );
}

// Cena Principal do Laboratório
function SceneContent({
  lab,
  activeReagentColor,
  dropTrigger,
  isShaking,
}: {
  lab: LabState;
  activeReagentColor: string;
  dropTrigger: number;
  isShaking: boolean;
}) {
  const beakerGroupRef = useRef<THREE.Group>(null);
  const flameRef = useRef<THREE.Mesh>(null);

  // Calcula altura visual do líquido no béquer (0 a 1.25)
  const liquidHeight = Math.min(1.25, Math.max(0.02, (lab.volume / 250) * 1.25));

  useFrame((state) => {
    const t = state.clock.getElapsedTime();

    // Animação de agitação do béquer ou tremor de explosão
    if (beakerGroupRef.current) {
      if (lab.isExploding) {
        beakerGroupRef.current.position.x = Math.sin(t * 50) * 0.08;
        beakerGroupRef.current.position.z = Math.cos(t * 45) * 0.08;
      } else if (isShaking) {
        beakerGroupRef.current.position.x = Math.sin(t * 22) * 0.14;
        beakerGroupRef.current.rotation.z = Math.sin(t * 22) * 0.12;
      } else {
        beakerGroupRef.current.position.x = THREE.MathUtils.lerp(beakerGroupRef.current.position.x, 0, 0.15);
        beakerGroupRef.current.position.z = THREE.MathUtils.lerp(beakerGroupRef.current.position.z, 0, 0.15);
        beakerGroupRef.current.rotation.z = THREE.MathUtils.lerp(beakerGroupRef.current.rotation.z, 0, 0.15);
      }
    }

    // Oscilação da chama do Bico de Bunsen
    if (flameRef.current && lab.burnerOn) {
      const flicker = 1 + Math.sin(t * 25) * 0.12;
      flameRef.current.scale.set(1, flicker, 1);
    }
  });

  return (
    <>
      <color attach="background" args={["#0b1120"]} />
      <ambientLight intensity={0.7} />
      <directionalLight position={[5, 8, 5]} intensity={1.5} castShadow />
      <pointLight position={[-3, 4, -2]} intensity={0.8} color="#38bdf8" />
      <Environment preset="studio" />

      {/* Bancada do Laboratório */}
      <mesh position={[0, -0.15, 0]} receiveShadow>
        <boxGeometry args={[8, 0.3, 4.5]} />
        <meshStandardMaterial color="#1e293b" roughness={0.6} metalness={0.1} />
      </mesh>
      {/* Tampo resistente químico */}
      <mesh position={[0, 0.01, 0]} receiveShadow>
        <boxGeometry args={[7.8, 0.04, 4.3]} />
        <meshStandardMaterial color="#334155" roughness={0.3} />
      </mesh>

      {/* Bico de Bunsen (à esquerda) */}
      <group position={[-1.45, 0.03, -0.2]}>
        {/* Base */}
        <mesh position={[0, 0.04, 0]}>
          <cylinderGeometry args={[0.3, 0.35, 0.08, 24]} />
          <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.2} />
        </mesh>
        {/* Tubo metálico */}
        <mesh position={[0, 0.35, 0]}>
          <cylinderGeometry args={[0.06, 0.06, 0.6, 16]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.2} />
        </mesh>
        {/* Chama Azul quando ligado */}
        {lab.burnerOn && (
          <mesh ref={flameRef} position={[0, 0.82, 0]}>
            <coneGeometry args={[0.09, 0.35, 16]} />
            <meshBasicMaterial color="#38bdf8" transparent opacity={0.85} />
          </mesh>
        )}
        <Text position={[0, 0.08, 0.42]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.12} color="#94a3b8">
          BICO DE BUNSEN
        </Text>
      </group>

      {/* Grupo Central: Béquer e Líquido */}
      <group ref={beakerGroupRef} position={[0, 0.03, 0]}>
        {/* Vidro do Béquer */}
        <mesh position={[0, 0.72, 0]}>
          <cylinderGeometry args={[0.56, 0.52, 1.4, 32, 1, true]} />
          <meshPhysicalMaterial
            color="#e2e8f0"
            transparent
            opacity={0.35}
            roughness={0.05}
            metalness={0.1}
            side={THREE.DoubleSide}
          />
        </mesh>
        {/* Fundo do Béquer */}
        <mesh position={[0, 0.02, 0]}>
          <cylinderGeometry args={[0.52, 0.52, 0.04, 32]} />
          <meshPhysicalMaterial color="#cbd5e1" transparent opacity={0.6} />
        </mesh>

        {/* Líquido dentro do Béquer */}
        {lab.volume > 0 && (
          <mesh position={[0, liquidHeight / 2 + 0.03, 0]}>
            <cylinderGeometry args={[0.51, 0.49, liquidHeight, 32]} />
            <meshPhysicalMaterial
              color={lab.color}
              transparent
              opacity={0.82}
              roughness={0.1}
              emissive={lab.isExploding ? "#ef4444" : lab.color}
              emissiveIntensity={lab.isExploding ? 0.6 : 0.12}
            />
          </mesh>
        )}

        {/* Partículas de Bolhas / Fumaça / Explosão */}
        <ReactionParticles
          isBubbling={lab.isBubbling}
          isSmoking={lab.isSmoking}
          isExploding={lab.isExploding}
          liquidHeight={liquidHeight}
        />
      </group>

      {/* Pipeta e Gotas */}
      <PipetteAndDrops activeReagentColor={activeReagentColor} dropTrigger={dropTrigger} />

      {/* Frascos Decorativos na Estante (Direita) */}
      <group position={[1.55, 0.03, -0.4]}>
        <RoundedBox args={[0.45, 0.7, 0.45]} radius={0.06} position={[0, 0.35, 0]}>
          <meshStandardMaterial color="#0284c7" roughness={0.3} />
        </RoundedBox>
        <Text position={[0, 0.35, 0.24]} fontSize={0.11} color="#ffffff">
          HCl
        </Text>

        <RoundedBox args={[0.45, 0.7, 0.45]} radius={0.06} position={[0.6, 0.35, 0.2]}>
          <meshStandardMaterial color="#db2777" roughness={0.3} />
        </RoundedBox>
        <Text position={[0.6, 0.35, 0.44]} fontSize={0.11} color="#ffffff">
          NaOH
        </Text>
      </group>

      <ContactShadows position={[0, 0.03, 0]} opacity={0.5} scale={10} blur={2} />
      <OrbitControls
        enablePan={false}
        minDistance={2.5}
        maxDistance={6.5}
        maxPolarAngle={Math.PI / 2 - 0.08}
        target={[0, 0.85, 0]}
      />
    </>
  );
}

export default function Lab3D(props: {
  lab: LabState;
  activeReagentColor: string;
  dropTrigger: number;
  isShaking: boolean;
}) {
  return (
    <div className="w-full h-full">
      <Canvas shadows camera={{ position: [0, 2.3, 4.2], fov: 45 }}>
        <SceneContent {...props} />
      </Canvas>
    </div>
  );
}