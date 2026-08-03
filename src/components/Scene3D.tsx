import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGameStore, Point } from '../store';
import * as THREE from 'three';
import { ContactShadows } from '@react-three/drei';

const CELL_SIZE = 1;
const GRID_SIZE = 20;
const OFFSET = -GRID_SIZE / 2 + 0.5;

function getPos(p: Point) {
  return [p.x * CELL_SIZE + OFFSET, 0.5, p.y * CELL_SIZE + OFFSET] as [number, number, number];
}

function SnakeSegment({ targetPos, scale, isHead, color, isPlayer, isInvincible }: any) {
  const ref = useRef<THREE.Mesh>(null);
  
  useFrame((state, delta) => {
    if (ref.current) {
      // Smoothly interpolate position for real snake animation
      ref.current.position.lerp(new THREE.Vector3(...targetPos), delta * 15);
    }
  });
  
  return (
    <mesh ref={ref} position={targetPos} scale={scale}>
      {isHead ? <boxGeometry args={[0.9, 0.9, 0.9]} /> : <sphereGeometry args={[0.5, 16, 16]} />}
      <meshStandardMaterial 
        color={isInvincible && isPlayer ? '#ffffff' : (isHead ? color : new THREE.Color(color).lerp(new THREE.Color('black'), 0.2))} 
        roughness={0.2}
        metalness={0.1}
        emissive={isInvincible && isPlayer ? '#ffffff' : '#000000'}
        emissiveIntensity={isInvincible && isPlayer ? 0.5 : 0}
      />
    </mesh>
  );
}

function SnakeBody({ points, color, isPlayer, isInvincible }: { points: Point[], color: string, isPlayer: boolean, isInvincible?: boolean }) {
  // We use a group of spheres or rounded boxes to make it look like a real snake
  return (
    <group>
      {points.map((p, i) => {
        const isHead = i === 0;
        const scale = isHead ? 1 : Math.max(0.4, 1 - (i / points.length) * 0.5);
        const targetPos = getPos(p);
        
        return <SnakeSegment key={`${i}`} targetPos={targetPos} scale={scale} isHead={isHead} color={color} isPlayer={isPlayer} isInvincible={isInvincible} />
      })}
    </group>
  );
}

function Food() {
  const food = useGameStore(state => state.food);
  const ref = useRef<THREE.Mesh>(null);
  
  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.y += 0.05;
      ref.current.position.y = 0.5 + Math.sin(state.clock.elapsedTime * 5) * 0.2;
    }
  });

  return (
    <mesh ref={ref} position={getPos(food)}>
      <octahedronGeometry args={[0.4, 0]} />
      <meshStandardMaterial color="#bfab49" emissive="#bfab49" emissiveIntensity={0.5} roughness={0.1} metalness={0.8} />
    </mesh>
  );
}

function PowerUpItem() {
  const powerUp = useGameStore(state => state.powerUp);
  const ref = useRef<THREE.Mesh>(null);
  
  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.x += 0.02;
      ref.current.rotation.y += 0.03;
      ref.current.position.y = 0.5 + Math.sin(state.clock.elapsedTime * 3) * 0.2;
    }
  });

  if (!powerUp) return null;

  let color = '#f59e0b';
  if (powerUp.type === 'slow') color = '#3b82f6';
  if (powerUp.type === 'speed') color = '#d946ef';
  if (powerUp.type === 'invincible') color = '#14b8a6';

  return (
    <mesh ref={ref} position={getPos(powerUp)}>
      <torusKnotGeometry args={[0.25, 0.08, 64, 8]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.8} roughness={0.2} metalness={0.8} />
    </mesh>
  );
}

export default function Scene3D() {
  const playerSnake = useGameStore(state => state.playerSnake);
  const npcSnake = useGameStore(state => state.npcSnake);
  const isInvincible = useGameStore(state => state.isInvincible);

  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[10, 20, 10]} intensity={1.5} castShadow shadow-mapSize={[2048, 2048]} />
      {/* Self-contained lighting — no CDN/network assets so the scene always renders */}
      <hemisphereLight args={['#ffffff', '#cbd5e1', 0.6]} />

      {/* Grid Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.1, 0]} receiveShadow>
        <planeGeometry args={[GRID_SIZE, GRID_SIZE]} />
        <meshStandardMaterial color="#faf9fa" roughness={0.8} metalness={0.1} />
      </mesh>
      
      <gridHelper args={[GRID_SIZE, GRID_SIZE, '#094cb2', '#e2e8f0']} position={[0, 0.01, 0]} />

      <SnakeBody points={playerSnake} color="#094cb2" isPlayer={true} isInvincible={isInvincible} />
      <SnakeBody points={npcSnake} color="#10b981" isPlayer={false} />
      
      <Food />
      <PowerUpItem />
      
      <ContactShadows position={[0, 0, 0]} opacity={0.4} scale={30} blur={2} far={4} />
    </>
  );
}
