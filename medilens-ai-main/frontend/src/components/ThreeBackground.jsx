import React, { useRef, useEffect } from 'react';
import * as THREE from 'three';
import './ThreeBackground.css';

export default function ThreeBackground() {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    /* ─── Renderer ─── */
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    container.appendChild(renderer.domElement);

    /* ─── Scene & Camera ─── */
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 0, 30);

    /* ─── Mouse tracking ─── */
    const mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
    const handleMouseMove = (e) => {
      mouse.targetX = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.targetY = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener('mousemove', handleMouseMove);

    /* ─── Color palette ─── */
    const CYAN = new THREE.Color(0x00d4ff);
    const PURPLE = new THREE.Color(0x7b61ff);
    const MINT = new THREE.Color(0x00ffc8);
    const TEAL = new THREE.Color(0x00b4d8);

    /* ═══════════════════════════════════════════
       1. DNA DOUBLE HELIX
    ═══════════════════════════════════════════ */
    const dnaGroup = new THREE.Group();
    const helixCount = 60;
    const helixRadius = 2.5;
    const helixHeight = 28;
    const sphereGeo = new THREE.SphereGeometry(0.18, 12, 12);

    for (let strand = 0; strand < 2; strand++) {
      const strandMat = new THREE.MeshBasicMaterial({
        color: strand === 0 ? CYAN : PURPLE,
        transparent: true,
        opacity: 0.7,
      });

      for (let i = 0; i < helixCount; i++) {
        const t = i / helixCount;
        const angle = t * Math.PI * 6 + strand * Math.PI;
        const x = Math.cos(angle) * helixRadius;
        const z = Math.sin(angle) * helixRadius;
        const y = t * helixHeight - helixHeight / 2;

        const sphere = new THREE.Mesh(sphereGeo, strandMat);
        sphere.position.set(x, y, z);
        dnaGroup.add(sphere);
      }
    }

    // Cross-bars (base pairs)
    const barMat = new THREE.MeshBasicMaterial({
      color: 0x00ffc8,
      transparent: true,
      opacity: 0.25,
    });
    const barGeo = new THREE.CylinderGeometry(0.04, 0.04, 1, 6);

    for (let i = 0; i < helixCount; i += 3) {
      const t = i / helixCount;
      const angle = t * Math.PI * 6;
      const x1 = Math.cos(angle) * helixRadius;
      const z1 = Math.sin(angle) * helixRadius;
      const x2 = Math.cos(angle + Math.PI) * helixRadius;
      const z2 = Math.sin(angle + Math.PI) * helixRadius;
      const y = t * helixHeight - helixHeight / 2;

      const bar = new THREE.Mesh(barGeo, barMat);
      bar.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
      const len = Math.sqrt((x2 - x1) ** 2 + (z2 - z1) ** 2);
      bar.scale.y = len;
      bar.lookAt(new THREE.Vector3(x2, y, z2));
      bar.rotateX(Math.PI / 2);
      dnaGroup.add(bar);
    }

    dnaGroup.position.set(-14, 0, -5);
    scene.add(dnaGroup);

    /* ═══════════════════════════════════════════
       2. FLOATING CELLS (Icosahedrons)
    ═══════════════════════════════════════════ */
    const cells = [];
    const cellCount = 25;
    const icoGeo = new THREE.IcosahedronGeometry(1, 1);

    for (let i = 0; i < cellCount; i++) {
      const size = 0.3 + Math.random() * 0.8;
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color().lerpColors(CYAN, PURPLE, Math.random()),
        transparent: true,
        opacity: 0.12 + Math.random() * 0.18,
        wireframe: Math.random() > 0.5,
      });

      const mesh = new THREE.Mesh(icoGeo, mat);
      mesh.position.set(
        (Math.random() - 0.5) * 50,
        (Math.random() - 0.5) * 35,
        (Math.random() - 0.5) * 20 - 10
      );
      mesh.scale.setScalar(size);
      mesh.userData = {
        basePos: mesh.position.clone(),
        speed: 0.2 + Math.random() * 0.5,
        rotSpeed: (Math.random() - 0.5) * 0.02,
        phase: Math.random() * Math.PI * 2,
      };
      cells.push(mesh);
      scene.add(mesh);
    }

    /* ═══════════════════════════════════════════
       3. NEURAL NETWORK PARTICLE GRID
    ═══════════════════════════════════════════ */
    const particleCount = 90;
    const particlePositions = [];
    const particleVelocities = [];
    const particleBasePositions = [];

    const particleGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {
      const x = (Math.random() - 0.5) * 60;
      const y = (Math.random() - 0.5) * 40;
      const z = (Math.random() - 0.5) * 20 - 5;

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      particleBasePositions.push(new THREE.Vector3(x, y, z));
      particleVelocities.push(
        new THREE.Vector3(
          (Math.random() - 0.5) * 0.01,
          (Math.random() - 0.5) * 0.01,
          (Math.random() - 0.5) * 0.005
        )
      );

      const col = new THREE.Color().lerpColors(CYAN, MINT, Math.random());
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particleGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const particleMat = new THREE.PointsMaterial({
      size: 0.25,
      vertexColors: true,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const particleSystem = new THREE.Points(particleGeo, particleMat);
    scene.add(particleSystem);

    // Connection lines
    const lineMaxDist = 5;
    const lineMat = new THREE.LineBasicMaterial({
      color: CYAN,
      transparent: true,
      opacity: 0.08,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    let linesMesh = null;

    function updateLines() {
      if (linesMesh) scene.remove(linesMesh);
      const linePositions = [];
      const posArr = particleGeo.attributes.position.array;

      for (let i = 0; i < particleCount; i++) {
        for (let j = i + 1; j < particleCount; j++) {
          const dx = posArr[i * 3] - posArr[j * 3];
          const dy = posArr[i * 3 + 1] - posArr[j * 3 + 1];
          const dz = posArr[i * 3 + 2] - posArr[j * 3 + 2];
          const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

          if (dist < lineMaxDist) {
            linePositions.push(posArr[i * 3], posArr[i * 3 + 1], posArr[i * 3 + 2]);
            linePositions.push(posArr[j * 3], posArr[j * 3 + 1], posArr[j * 3 + 2]);
          }
        }
      }

      if (linePositions.length > 0) {
        const lineGeo = new THREE.BufferGeometry();
        lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
        linesMesh = new THREE.LineSegments(lineGeo, lineMat);
        scene.add(linesMesh);
      }
    }

    /* ═══════════════════════════════════════════
       4. HEARTBEAT PULSE RING
    ═══════════════════════════════════════════ */
    const ringGeo = new THREE.TorusGeometry(3, 0.08, 16, 100);
    const ringMat = new THREE.MeshBasicMaterial({
      color: TEAL,
      transparent: true,
      opacity: 0.3,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(12, -2, -8);
    scene.add(ring);

    // Second ring (offset phase)
    const ring2Geo = new THREE.TorusGeometry(2, 0.05, 16, 100);
    const ring2Mat = new THREE.MeshBasicMaterial({
      color: PURPLE,
      transparent: true,
      opacity: 0.2,
    });
    const ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
    ring2.position.set(12, -2, -8);
    scene.add(ring2);

    /* ═══════════════════════════════════════════
       5. AMBIENT GLOW SPHERES
    ═══════════════════════════════════════════ */
    const glowSpheres = [];
    for (let i = 0; i < 5; i++) {
      const geo = new THREE.SphereGeometry(1.5 + Math.random() * 2, 16, 16);
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color().lerpColors(CYAN, PURPLE, Math.random()),
        transparent: true,
        opacity: 0.03,
      });
      const glow = new THREE.Mesh(geo, mat);
      glow.position.set(
        (Math.random() - 0.5) * 40,
        (Math.random() - 0.5) * 25,
        -15 + Math.random() * 5
      );
      glow.userData.phase = Math.random() * Math.PI * 2;
      glowSpheres.push(glow);
      scene.add(glow);
    }

    /* ─── Animation Loop ─── */
    const clock = new THREE.Clock();
    let frameCount = 0;

    function animate() {
      const animId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();
      frameCount++;

      // Smooth mouse lerp
      mouse.x += (mouse.targetX - mouse.x) * 0.05;
      mouse.y += (mouse.targetY - mouse.y) * 0.05;

      // 1. DNA helix — rotate + tilt with mouse
      dnaGroup.rotation.y = elapsed * 0.15 + mouse.x * 0.6;
      dnaGroup.rotation.x = mouse.y * 0.5;
      dnaGroup.rotation.z = Math.sin(elapsed * 0.3) * 0.05;

      // 2. Floating cells — drift + mouse repulsion
      cells.forEach((cell) => {
        const d = cell.userData;
        cell.position.y = d.basePos.y + Math.sin(elapsed * d.speed + d.phase) * 1.5;
        cell.position.x = d.basePos.x + Math.cos(elapsed * d.speed * 0.7 + d.phase) * 0.8;
        cell.rotation.x += d.rotSpeed;
        cell.rotation.y += d.rotSpeed * 0.7;

        // Mouse proximity repulsion (projected)
        const cellScreen = cell.position.clone().project(camera);
        const dx = cellScreen.x - mouse.x;
        const dy = cellScreen.y - mouse.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 0.3) {
          const force = (0.3 - dist) * 0.5;
          cell.position.x += dx * force;
          cell.position.y += dy * force;
        }
      });

      // 3. Neural particles — drift + parallax
      const posArr = particleGeo.attributes.position.array;
      for (let i = 0; i < particleCount; i++) {
        posArr[i * 3] += particleVelocities[i].x;
        posArr[i * 3 + 1] += particleVelocities[i].y;
        posArr[i * 3 + 2] += particleVelocities[i].z;

        // Boundary wrap
        if (Math.abs(posArr[i * 3]) > 30) particleVelocities[i].x *= -1;
        if (Math.abs(posArr[i * 3 + 1]) > 20) particleVelocities[i].y *= -1;
        if (Math.abs(posArr[i * 3 + 2]) > 15) particleVelocities[i].z *= -1;
      }
      particleGeo.attributes.position.needsUpdate = true;

      // Parallax shift
      particleSystem.position.x = mouse.x * 4;
      particleSystem.position.y = mouse.y * 3;

      // Update connection lines every 3 frames for performance
      if (frameCount % 3 === 0) updateLines();

      // 4. Heartbeat pulse
      const pulse = 1 + Math.sin(elapsed * 2.5) * 0.15;
      ring.scale.setScalar(pulse);
      ringMat.opacity = 0.15 + Math.sin(elapsed * 2.5) * 0.15;

      const pulse2 = 1 + Math.sin(elapsed * 2.5 + Math.PI) * 0.2;
      ring2.scale.setScalar(pulse2);
      ring2Mat.opacity = 0.1 + Math.sin(elapsed * 2.5 + Math.PI) * 0.1;

      ring.rotation.x = Math.PI / 2 + mouse.y * 0.2;
      ring.rotation.z = mouse.x * 0.2;
      ring2.rotation.x = Math.PI / 2 + mouse.y * 0.15;
      ring2.rotation.z = mouse.x * 0.15;

      // 5. Glow spheres pulse
      glowSpheres.forEach((g) => {
        const s = 1 + Math.sin(elapsed * 0.5 + g.userData.phase) * 0.3;
        g.scale.setScalar(s);
        g.material.opacity = 0.02 + Math.sin(elapsed * 0.5 + g.userData.phase) * 0.02;
      });

      // Camera subtle response
      camera.position.x = mouse.x * 3;
      camera.position.y = mouse.y * 2;
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
    }

    animate();

    /* ─── Resize ─── */
    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    /* ─── Cleanup ─── */
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={containerRef} className="three-canvas-container" />;
}
