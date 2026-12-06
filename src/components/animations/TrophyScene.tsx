"use client";

import React, { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Sparkles } from "@react-three/drei";
import * as THREE from "three";

function TrophyMesh() {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.48;
    }
  });

  // Custom lathe points for championship cup silhouette
  const cupPoints = [
    new THREE.Vector2(0.0, -1.2),
    new THREE.Vector2(0.56, -1.2),
    new THREE.Vector2(0.52, -1.02),
    new THREE.Vector2(0.24, -0.92),
    new THREE.Vector2(0.16, -0.35),
    new THREE.Vector2(0.22, -0.15),
    new THREE.Vector2(0.68, 0.45),
    new THREE.Vector2(0.76, 1.05),
    new THREE.Vector2(0.66, 1.05),
    new THREE.Vector2(0.56, 0.48),
    new THREE.Vector2(0.18, 0.05),
    new THREE.Vector2(0.0, 0.05),
  ];

  return (
    <Float speed={1.6} rotationIntensity={0.22} floatIntensity={0.35}>
      <group ref={groupRef} scale={1.08}>
        <mesh castShadow>
          <latheGeometry args={[cupPoints, 48]} />
          <meshStandardMaterial
            color="#F5C451"
            metalness={0.92}
            roughness={0.18}
            emissive="#4B3200"
            emissiveIntensity={0.25}
          />
        </mesh>

        {/* Left & Right Handles */}
        <mesh position={[-0.64, 0.56, 0]} rotation={[0, 0, Math.PI * 0.14]}>
          <torusGeometry args={[0.26, 0.045, 16, 36, Math.PI]} />
          <meshStandardMaterial color="#F5C451" metalness={0.94} roughness={0.16} />
        </mesh>
        <mesh position={[0.64, 0.56, 0]} rotation={[0, Math.PI, Math.PI * 0.14]}>
          <torusGeometry args={[0.26, 0.045, 16, 36, Math.PI]} />
          <meshStandardMaterial color="#F5C451" metalness={0.94} roughness={0.16} />
        </mesh>

        {/* Championship Pedestal Base */}
        <mesh position={[0, -1.32, 0]}>
          <cylinderGeometry args={[0.62, 0.72, 0.24, 36]} />
          <meshStandardMaterial color="#101E38" metalness={0.6} roughness={0.35} />
        </mesh>

        {/* Electric Blue Broadcast Orbit Ring */}
        <mesh rotation={[Math.PI * 0.36, 0.2, 0]} position={[0, 0.1, 0]}>
          <torusGeometry args={[1.15, 0.02, 16, 80]} />
          <meshStandardMaterial
            color="#3B82F6"
            emissive="#2563EB"
            emissiveIntensity={1.6}
          />
        </mesh>
      </group>
    </Float>
  );
}

export function TrophyScene({ className }: { className?: string }) {
  return (
    <div className={className} aria-label="3D Virtual IPL Championship Trophy">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0.35, 4.1], fov: 38 }}
        gl={{ antialias: true, alpha: true }}
      >
        <ambientLight intensity={0.85} />
        <directionalLight position={[4, 6, 4]} intensity={2.2} color="#FFF3C4" />
        <directionalLight position={[-4, 3, -2]} intensity={1.6} color="#3B82F6" />
        <pointLight position={[0, -2, 2]} intensity={1.2} color="#F5C451" />
        <TrophyMesh />
        <Sparkles
          count={26}
          scale={3.4}
          size={1.8}
          speed={0.35}
          color="#F5C451"
        />
      </Canvas>
    </div>
  );
}
