import React, { useRef, useState, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Stars } from '@react-three/drei';
import * as THREE from 'three';
import './App.css';

interface PlanetProps {
  semiMajorAxis: number;
  semiMinorAxis: number;
  args: [number, number, number]; // radius, widthSegments, heightSegments
  color: string;
  speed: number;
}

const Sun: React.FC = () => {
  return (
    <>
      <mesh>
        <sphereGeometry args={[1, 64, 64]} /> {/* Increased segments for smoother Sun */}
        <meshBasicMaterial color="#FFD700" /> {/* Sun: Gold */}
      </mesh>
      <pointLight intensity={2} distance={100} />
    </>
  );
};

const Planet: React.FC<PlanetProps> = ({ semiMajorAxis, semiMinorAxis, args, color, speed }) => {
  const meshRef = useRef<THREE.Mesh>(null!);

  useFrame(({ clock }: { clock: THREE.Clock }) => {
    const angle = clock.getElapsedTime() * speed;
    const x = semiMajorAxis * Math.cos(angle);
    const z = semiMinorAxis * Math.sin(angle);
    meshRef.current.position.set(x, 0, z);
  });

  return (
    <mesh ref={meshRef}>
      <sphereGeometry args={[args[0], 64, 64]} /> {/* Increased segments for smoother planets */}
      <meshStandardMaterial color={color} roughness={0.5} metalness={0.1} /> {/* Adjusted material properties */}
    </mesh>
  );
};

interface MeteorProps {
  id: number; // Added id for stable keys
  initialPosition: [number, number, number];
  velocity: [number, number, number];
}

const Meteor: React.FC<MeteorProps> = ({ id, initialPosition, velocity }) => {
  const meshRef = useRef<THREE.Mesh>(null!);
  const currentVelocity = useRef(new THREE.Vector3(...(velocity || [0, 0, 0]))); 

  // Set initial position once
  useEffect(() => {
    if (meshRef.current) {
      meshRef.current.position.set(...initialPosition);
      // Orient the meteor along its velocity vector
      meshRef.current.lookAt(meshRef.current.position.clone().add(currentVelocity.current));
    }
  }, [initialPosition]);

  useFrame(() => {
    if (meshRef.current) {
      meshRef.current.position.add(currentVelocity.current);

      // Reset position if out of view
      const pos = meshRef.current.position;
      if (Math.abs(pos.x) > 60 || Math.abs(pos.y) > 60 || Math.abs(pos.z) > 60) {
        // Generate new random position and velocity
        const newPos: [number, number, number] = [
          (Math.random() - 0.5) * 100,
          (Math.random() - 0.5) * 100,
          (Math.random() - 0.5) * 100
        ];
        const newVel = new THREE.Vector3(
          (Math.random() - 0.5) * 0.2,
          (Math.random() - 0.5) * 0.2,
          (Math.random() - 0.5) * 0.2
        ).normalize().multiplyScalar(0.05 + Math.random() * 0.05); // Slower overall speed (0.05 to 0.1)

        // Set new position and velocity
        meshRef.current.position.set(...newPos);
        currentVelocity.current.copy(newVel);

        // Orient the meteor along its new velocity vector
        meshRef.current.lookAt(meshRef.current.position.clone().add(currentVelocity.current));

        // Ensure it starts outside the main view and moves inwards
        const startEdge = Math.floor(Math.random() * 6);
        switch (startEdge) {
          case 0: meshRef.current.position.x = -60 - Math.random() * 10; break; // Left
          case 1: meshRef.current.position.x = 60 + Math.random() * 10; break;  // Right
          case 2: meshRef.current.position.y = -60 - Math.random() * 10; break; // Bottom
          case 3: meshRef.current.position.y = 60 + Math.random() * 10; break;  // Top
          case 4: meshRef.current.position.z = -60 - Math.random() * 10; break; // Back
          case 5: meshRef.current.position.z = 60 + Math.random() * 10; break;  // Front
        }
      }
    }
  });

  return (
    <mesh ref={meshRef}>
      {/* Tapered Cylinder for meteor tail */}
      <cylinderGeometry args={[0.01, 0.1, 5, 8]} /> {/* radiusTop, radiusBottom, height, radialSegments */}
      <meshBasicMaterial color="#FFFFFF" transparent opacity={0.8} />
    </mesh>
  );
};

const Meteors: React.FC = () => {
  const [meteors, setMeteors] = useState<Array<React.ReactElement>>([]);
  const nextId = useRef(0);

  useEffect(() => {
    const interval = setInterval(() => {
      const currentId = nextId.current++;
      const newMeteor = (
        <Meteor
          key={currentId} // Use stable unique ID for key
          id={currentId} // Pass id as a prop
          initialPosition={[
            (Math.random() - 0.5) * 100,
            (Math.random() - 0.5) * 100,
            (Math.random() - 0.5) * 100
          ]}
          velocity={[
            (Math.random() - 0.5) * 0.2,
            (Math.random() - 0.5) * 0.2,
            (Math.random() - 0.5) * 0.2
          ]}
        />
      );
      setMeteors((prev) => [...prev, newMeteor]);

      if (meteors.length > 20) {
        setMeteors((prev) => prev.slice(1));
      }
    }, 1000 + Math.random() * 2000); // Appear every 1-3 seconds, more frequent

    return () => clearInterval(interval);
  }, [meteors.length]);

  return <>{meteors}</>;
};

const App: React.FC = () => {
  return (
    <Canvas camera={{ position: [0, 10, 20], fov: 60 }} gl={{ antialias: true }}>
      <ambientLight intensity={0.8} />
      <Stars radius={150} depth={60} count={10000} factor={6} saturation={0.5} fade />
      <Sun />
      <Meteors /> {/* Added Meteors component */}
      <Planet semiMajorAxis={5} semiMinorAxis={4.5} args={[0.3, 32, 32]} color="#8B4513" speed={0.8} />
      <Planet semiMajorAxis={7} semiMinorAxis={6.5} args={[0.5, 32, 32]} color="#F5DEB3" speed={0.6} />
      <Planet semiMajorAxis={10} semiMinorAxis={9.5} args={[0.6, 32, 32]} color="#4682B4" speed={0.4} />
      <Planet semiMajorAxis={13} semiMinorAxis={12.5} args={[0.4, 32, 32]} color="#CD5C5C" speed={0.3} />
      <Planet semiMajorAxis={18} semiMinorAxis={17} args={[1.2, 32, 32]} color="#D2B48C" speed={0.2} />
      <Planet semiMajorAxis={23} semiMinorAxis={21.5} args={[1, 32, 32]} color="#DAA520" speed={0.15} />
      <Planet semiMajorAxis={27} semiMinorAxis={25.5} args={[0.8, 32, 32]} color="#AFEEEE" speed={0.1} />
      <Planet semiMajorAxis={30} semiMinorAxis={28.5} args={[0.8, 32, 32]} color="#4169E1" speed={0.08} />
      <OrbitControls />
    </Canvas>
  );
};

export default App;