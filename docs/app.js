const canvas = document.querySelector("#scene");
const fallback = document.querySelector("#scene-fallback");

function showFallback(message) {
  fallback.querySelector("span:last-child").textContent = message;
  fallback.hidden = false;
  canvas.hidden = true;
}

async function loadThree() {
  try {
    return await import("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js");
  } catch {
    return import("https://unpkg.com/three@0.170.0/build/three.module.js");
  }
}

async function startScene() {
  if (!window.WebGLRenderingContext && !window.WebGL2RenderingContext) {
    showFallback("This browser does not support WebGL. Your Sora download is still ready below.");
    return;
  }

  try {
    const THREE = await loadThree();
    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: "low-power"
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    camera.position.set(0, 0, 8);

    scene.add(new THREE.AmbientLight(0x9acde5, 1.25));
    const keyLight = new THREE.PointLight(0x38bdf8, 24, 15);
    keyLight.position.set(-2.2, 2.4, 4);
    scene.add(keyLight);
    const rimLight = new THREE.PointLight(0x75e1ff, 19, 13);
    rimLight.position.set(2.6, -1.3, 2.8);
    scene.add(rimLight);

    const island = new THREE.Group();
    scene.add(island);

    const pillGeometry = new THREE.CapsuleGeometry(0.74, 2.35, 10, 32);
    const pillMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x131d28,
      metalness: 0.24,
      roughness: 0.2,
      clearcoat: 1,
      clearcoatRoughness: 0.09,
      transparent: true,
      opacity: 0.94,
      envMapIntensity: 1.4
    });
    const pill = new THREE.Mesh(pillGeometry, pillMaterial);
    pill.rotation.z = Math.PI / 2;
    pill.scale.set(1, 0.72, 0.62);
    island.add(pill);

    const rim = new THREE.Mesh(
      pillGeometry,
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.17,
        side: THREE.BackSide
      })
    );
    rim.rotation.copy(pill.rotation);
    rim.scale.set(1.012, 0.729, 0.63);
    island.add(rim);

    const coreGroup = new THREE.Group();
    coreGroup.position.set(-1.28, 0, 0.22);
    island.add(coreGroup);

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 32, 24),
      new THREE.MeshPhysicalMaterial({
        color: 0xa5ecff,
        emissive: 0x20baf2,
        emissiveIntensity: 2.4,
        metalness: 0.08,
        roughness: 0.16,
        clearcoat: 1
      })
    );
    coreGroup.add(core);
    const coreHalo = new THREE.Mesh(
      new THREE.SphereGeometry(0.47, 32, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.12 })
    );
    coreGroup.add(coreHalo);
    const coreLight = new THREE.PointLight(0x38bdf8, 10, 3.6);
    coreGroup.add(coreLight);

    const waveform = new THREE.Group();
    waveform.position.set(0.55, -0.02, 0.43);
    island.add(waveform);
    const barMaterial = new THREE.MeshBasicMaterial({ color: 0x75d9fa, transparent: true, opacity: 0.78 });
    const bars = [];
    for (let index = 0; index < 17; index += 1) {
      const height = 0.12 + Math.abs(Math.sin(index * 1.4)) * 0.42;
      const bar = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, height, 3, 8), barMaterial);
      bar.position.set(index * 0.105 - 0.84, 0, 0);
      bar.userData.baseHeight = height;
      waveform.add(bar);
      bars.push(bar);
    }

    const particleCount = 72;
    const particlePositions = new Float32Array(particleCount * 3);
    const particleSpeeds = new Float32Array(particleCount);
    for (let index = 0; index < particleCount; index += 1) {
      particlePositions[index * 3] = (Math.random() - 0.5) * 7.4;
      particlePositions[index * 3 + 1] = (Math.random() - 0.5) * 4.3;
      particlePositions[index * 3 + 2] = (Math.random() - 0.5) * 2.5 - 0.8;
      particleSpeeds[index] = 0.08 + Math.random() * 0.19;
    }
    const particleGeometry = new THREE.BufferGeometry();
    particleGeometry.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3));
    const particles = new THREE.Points(
      particleGeometry,
      new THREE.PointsMaterial({ color: 0x8ddfff, size: 0.018, transparent: true, opacity: 0.48, sizeAttenuation: true })
    );
    scene.add(particles);

    const pointer = { x: 0, y: 0 };
    const target = { x: 0, y: 0 };
    const onPointerMove = (event) => {
      const bounds = canvas.getBoundingClientRect();
      target.x = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2;
      target.y = ((event.clientY - bounds.top) / bounds.height - 0.5) * 2;
    };
    const onPointerLeave = () => { target.x = 0; target.y = 0; };
    canvas.addEventListener("pointermove", onPointerMove, { passive: true });
    canvas.addEventListener("pointerleave", onPointerLeave);

    const resize = () => {
      const width = Math.max(1, canvas.clientWidth);
      const height = Math.max(1, canvas.clientHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    window.addEventListener("resize", resize, { passive: true });

    fallback.hidden = true;
    canvas.hidden = false;
    resize();

    const clock = new THREE.Clock();
    let frameId = 0;
    let lastFrame = 0;
    const animate = (now) => {
      frameId = 0;
      if (document.hidden) return;
      if (now - lastFrame < 32) {
        frameId = window.requestAnimationFrame(animate);
        return;
      }
      lastFrame = now;
      const time = clock.getElapsedTime();
      pointer.x += (target.x - pointer.x) * 0.035;
      pointer.y += (target.y - pointer.y) * 0.035;

      island.position.y = Math.sin(time * 0.8) * 0.11;
      island.rotation.y = Math.sin(time * 0.46) * 0.075 + pointer.x * 0.11;
      island.rotation.x = Math.cos(time * 0.58) * 0.035 + pointer.y * 0.075;
      island.rotation.z = Math.sin(time * 0.38) * 0.025;
      core.scale.setScalar(1 + Math.sin(time * 2.3) * 0.045);
      coreLight.intensity = 7 + Math.sin(time * 2.3) * 1.5;

      bars.forEach((bar, index) => {
        const pulse = 0.72 + Math.abs(Math.sin(time * 2.8 + index * 0.7)) * 0.58;
        bar.scale.y = pulse;
      });
      const positions = particleGeometry.attributes.position.array;
      for (let index = 0; index < particleCount; index += 1) {
        const yIndex = index * 3 + 1;
        positions[yIndex] += particleSpeeds[index] * 0.0015;
        if (positions[yIndex] > 2.35) positions[yIndex] = -2.35;
      }
      particleGeometry.attributes.position.needsUpdate = true;
      particles.rotation.y = time * 0.018;
      renderer.render(scene, camera);
      frameId = window.requestAnimationFrame(animate);
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (frameId) window.cancelAnimationFrame(frameId);
        frameId = 0;
      } else if (!frameId) {
        clock.start();
        frameId = window.requestAnimationFrame(animate);
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    if (!document.hidden) frameId = window.requestAnimationFrame(animate);
  } catch (error) {
    console.error("Sora 3D preview could not be initialized.", error);
    showFallback("The 3D preview could not load right now. Your Sora download is still ready below.");
  }
}

startScene();
