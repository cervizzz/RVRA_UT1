var score = 0;
const TIME = 120;
const MIN_XZ = -12;
const MAX_X = 13;
const MIN_Y = 2;
const MAX_Y = 5;
const MAX_Z = 12;
const SCALE = "0.1 0.1 0.1";

const PROJECTILE_SPEED = 20; 
const PROJECTILE_LIFETIME = 3.0;
const COLLISION_THRESHOLD = 0.6;

let aiming = false;
let camera = null;
let gameActive = false;
let timeRemaining = TIME;
let timerInterval = null;

// Projectile management
let projectiles = [];
let projectileInterval = null;
let projectileAnimId = null;


window.addEventListener("load", () => {
  // Wait for scene to be fully loaded
  const scene = document.querySelector('a-scene');
  if (scene.hasLoaded) {
    initScene();
  } else {
    scene.addEventListener('loaded', initScene);
  }
});

function initScene() {
  console.log("Inicializando escena...");
  setupCrosshair();
  setupRaycaster();
  setupScoreDisplay();
  setupTimerDisplay();
  setupControlsInfo();
  setupPointerLock();

  // Start projectile collision checker
  if (!projectileInterval) {
    projectileInterval = setInterval(checkProjectiles, 50);
  }
  
  // Start game after a short delay to ensure everything is ready
  setTimeout(() => {
    startGame();
  }, 500);
}

function startGame() {
  console.log("Iniciando juego...");
  score = 0;
  timeRemaining = TIME;
  gameActive = true;
  updateScoreDisplay();
  updateTimerDisplay();
  
  // Clear any existing targets
  const oldTargets = document.querySelectorAll('.target');
  oldTargets.forEach(target => {
    if (target.parentNode) {
      target.parentNode.removeChild(target);
    }
  });
  
  // Create first target
  createNewTarget();
  
  // Start timer
  if (timerInterval) {
    clearInterval(timerInterval);
  }
  
  timerInterval = setInterval(() => {
    timeRemaining--;
    console.log(`Tiempo restante: ${timeRemaining}s`);
    updateTimerDisplay();
    
    if (timeRemaining <= 0) {
      console.log("Tiempo terminado!");
      endGame();
    }
  }, 1000);
}

function endGame() {
  console.log("Finalizando juego. Puntuación:", score);
  gameActive = false;
  
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
  
  // Clear projectile checker
  if (projectileInterval) {
    clearInterval(projectileInterval);
    projectileInterval = null;
  }

  // Remove all projectiles
  projectiles.forEach(p => {
    if (p.parentNode) p.parentNode.removeChild(p);
  });
  projectiles = [];

  // Remove all targets
  const targets = document.querySelectorAll('.target');
  targets.forEach(target => {
    if (target.parentNode) {
      target.parentNode.removeChild(target);
    }
  });
  
  // Exit pointer lock
  if (document.pointerLockElement) {
    document.exitPointerLock();
  }
  
  // Show game over screen
  setTimeout(() => {
    showGameOverScreen();
  }, 100);
}

function showGameOverScreen() {
  console.log("Mostrando pantalla de Game Over");
  
  // Remove any existing game over screen
  const existingGameOver = document.getElementById("game-over");
  if (existingGameOver) {
    existingGameOver.remove();
  }
  
  const gameOverDiv = document.createElement("div");
  gameOverDiv.id = "game-over";
  
  const content = document.createElement("div");
  content.className = "game-over-content";
  
  const title = document.createElement("h1");
  title.className = "game-over-title";
  title.textContent = "¡Tiempo Terminado!";
  
  const scoreText = document.createElement("p");
  scoreText.className = "game-over-score";
  scoreText.textContent = `Puntuación Final: ${score}`;
  
  const restartBtn = document.createElement("button");
  restartBtn.id = "restart-btn";
  restartBtn.className = "restart-btn";
  restartBtn.textContent = "Volver a Jugar";
  
  restartBtn.addEventListener("click", () => {
    console.log("Reiniciando juego...");
    gameOverDiv.remove();
    // Restart projectile checker if needed
    if (!projectileInterval) {
      projectileInterval = setInterval(checkProjectiles, 50);
    }
    startGame();
  });
  
  content.appendChild(title);
  content.appendChild(scoreText);
  content.appendChild(restartBtn);
  gameOverDiv.appendChild(content);
  document.body.appendChild(gameOverDiv);
  
  console.log("Pantalla de Game Over añadida al DOM");
}

function setupPointerLock() {
  const scene = document.querySelector('a-scene');
  
  // Request pointer lock on click
  scene.addEventListener('click', () => {
    if (gameActive && !document.pointerLockElement) {
      scene.requestPointerLock();
    }
  });
  
  // Handle pointer lock changes
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement) {
      console.log("Pointer lock activado");
      document.addEventListener('mousemove', handleMouseMove);
    } else {
      console.log("Pointer lock desactivado");
      document.removeEventListener('mousemove', handleMouseMove);
    }
  });
}

function handleMouseMove(event) {
  if (!camera || !gameActive) return;
  
  const movementX = event.movementX || 0;
  const movementY = event.movementY || 0;
  
  const rotation = camera.getAttribute('rotation');
  
  // Update rotation based on mouse movement
  let newY = rotation.y - movementX * 0.2;
  let newX = rotation.x - movementY * 0.2;
  
  // Clamp vertical look
  newX = Math.max(-85, Math.min(85, newX));
  
  camera.setAttribute('rotation', {
    x: newX,
    y: newY,
    z: 0
  });
}

function setupCrosshair() {
  const crosshair = document.createElement("div");
  crosshair.className = "crosshair";

  const horizontal = document.createElement("div");
  horizontal.className = "crosshair-horizontal";

  const vertical = document.createElement("div");
  vertical.className = "crosshair-vertical";

  crosshair.appendChild(horizontal);
  crosshair.appendChild(vertical);

  document.body.appendChild(crosshair);
  console.log("Mirilla creada");
}

function setupRaycaster() {
  camera = document.querySelector("a-camera");
  
  if (!camera) {
    console.error("Cámara no encontrada");
    return;
  }

  camera.setAttribute("raycaster", {
    far: 100,
    interval: 100,
    objects: '.target',
  });

  setInterval(updateCrosshair, 100);
  console.log("Raycaster configurado");
}

function setupScoreDisplay() {
  const scoreDisplay = document.createElement("div");
  scoreDisplay.id = "score-display";
  scoreDisplay.textContent = `Puntuación: ${score}`;
  document.body.appendChild(scoreDisplay);
  console.log("Display de puntuación creado");
}

function setupTimerDisplay() {
  const timerDisplay = document.createElement("div");
  timerDisplay.id = "timer-display";
  timerDisplay.className = "timer-display";
  timerDisplay.textContent = formatTime(TIME);
  document.body.appendChild(timerDisplay);
  console.log("Display de temporizador creado:", timerDisplay);
}

function setupControlsInfo() {
  const controlsInfo = document.createElement("div");
  controlsInfo.id = "controls-info";
  controlsInfo.innerHTML = "Click para empezar<br>Ratón: Apuntar<br>Click: Disparar";
  document.body.appendChild(controlsInfo);
  console.log("Info de controles creada");
}

function updateScoreDisplay() {
  const scoreDisplay = document.getElementById("score-display");
  if (scoreDisplay) {
    scoreDisplay.textContent = `Puntuación: ${score}`;
  }
}

function updateTimerDisplay() {
  const timerDisplay = document.getElementById("timer-display");
  if (timerDisplay) {
    timerDisplay.textContent = formatTime(timeRemaining);
    
    // Remove dynamic timer classes first
    timerDisplay.classList.remove('timer-critical', 'timer-low');
    
    // Warning color when time is running out
    if (timeRemaining <= 10) {
      timerDisplay.classList.add('timer-critical');
    } else if (timeRemaining <= 30) {
      timerDisplay.classList.add('timer-low');
    }
  } else {
    console.error("Timer display no encontrado!");
  }
}

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function updateCrosshair() {
  const crosshair = document.querySelector(".crosshair");
  if (!crosshair) return;
  
  const target = isAimingAtTarget();

  if (target && !aiming) {
    aiming = true;
    crosshair.classList.add("aiming");
  } else if (!target && aiming) {
    aiming = false;
    crosshair.classList.remove("aiming");
  }
}

function createNewTarget() {
  if (!gameActive) return;
  
  let randomX = getRandomInRange(MIN_XZ, MAX_X);
  let randomY = getRandomInRange(MIN_Y, MAX_Y);
  let randomZ = getRandomInRange(MIN_XZ, MAX_Z);

  let target = document.createElement("a-entity");
  target.setAttribute("gltf-model", "#target");
  target.setAttribute("position", `${randomX} ${randomY} ${randomZ}`);
  target.setAttribute("scale", SCALE);
  target.setAttribute("class", "target");
  
  // Add hover animation
  target.setAttribute("animation", {
    property: "position",
    to: `${randomX} ${randomY + 0.5} ${randomZ}`,
    from: `${randomX} ${randomY - 0.5} ${randomZ}`,
    dur: 2000,
    dir: "alternate",
    loop: true,
    easing: "easeInOutSine"
  });

  // Add rotation animation
  target.setAttribute("animation__rotate", {
    property: "rotation",
    to: "0 360 0",
    from: "0 0 0",
    dur: 8000,
    loop: true,
    easing: "linear"
  });

  const scene = document.querySelector("a-scene");
  if (scene) {
    scene.appendChild(target);
    console.log(`Target creado en: ${randomX.toFixed(2)}, ${randomY.toFixed(2)}, ${randomZ.toFixed(2)}`);
  }
}

function getRandomInRange(min, max) {
  return Math.random() * (max - min) + min;
}

function isAimingAtTarget() {
  if (!camera || !camera.components.raycaster) return null;
  
  const raycaster = camera.components.raycaster;
  if (raycaster && raycaster.intersections.length > 0) {
    return raycaster.intersections[0].object.el;
  }
  return null;
}

/* -----------------------------
   Shooting / projectile code
   ----------------------------- */

function startProjectileLoop() {
  let last = performance.now();
  function loop(now) {
    const dt = (now - last) / 1000; // segundos
    last = now;
    updateProjectiles(dt);
    projectileAnimId = requestAnimationFrame(loop);
  }
  if (!projectileAnimId) {
    last = performance.now();
    projectileAnimId = requestAnimationFrame(loop);
  }
}

function stopProjectileLoop() {
  if (projectileAnimId) {
    cancelAnimationFrame(projectileAnimId);
    projectileAnimId = null;
  }
}

/** distancia entre punto P y segmento AB */
function distancePointToSegment(point, a, b) {
  // point, a, b son THREE.Vector3
  const ab = b.clone().sub(a);
  const ap = point.clone().sub(a);
  const abLen2 = ab.lengthSq();
  if (abLen2 === 0) return ap.length(); // a == b
  let t = ap.dot(ab) / abLen2;
  t = Math.max(0, Math.min(1, t));
  const closest = a.clone().add(ab.multiplyScalar(t));
  return point.distanceTo(closest);
}

function updateProjectiles(dt) {
  if (!projectiles.length) return;
  const targets = Array.from(document.querySelectorAll('.target'));
  // iterate a copy because we may remove items
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    if (!p.el || !p.el.object3D) {
      // cleanup if element missing
      projectiles.splice(i, 1);
      continue;
    }

    // compute next position
    const prev = p.prevPos.clone();
    const move = p.dir.clone().multiplyScalar(PROJECTILE_SPEED * dt);
    const next = prev.clone().add(move);

    // apply new world position to element (we set object3D position)
    p.el.setAttribute('position', `${next.x} ${next.y} ${next.z}`);
    // update stored prevPos for next frame
    p.prevPos.copy(next);

    // life countdown
    p.life -= dt;
    if (p.life <= 0) {
      // remove
      if (p.el.parentNode) p.el.parentNode.removeChild(p.el);
      projectiles.splice(i, 1);
      continue;
    }

    // collision check against targets using segment-distance
    for (let t of targets) {
      if (!t.object3D) continue;
      const tpos = new THREE.Vector3();
      t.object3D.getWorldPosition(tpos);

      const dist = distancePointToSegment(tpos, prev, next);
      if (dist < COLLISION_THRESHOLD) {
        // impacto detectado
        // animar target
        t.setAttribute('animation', {
          property: 'scale',
          to: '0 0 0',
          from: SCALE,
          dur: 200,
          easing: 'easeInBack'
        });

        setTimeout(() => { if (t.parentNode) t.parentNode.removeChild(t); }, 220);

        // eliminar proyectil
        if (p.el.parentNode) p.el.parentNode.removeChild(p.el);
        projectiles.splice(i, 1);

        score++;
        updateScoreDisplay();

        // generar nuevo target
        setTimeout(createNewTarget, 500);
        break;
      }
    }
  } // for projectiles
}

function shootProjectile() {
  if (!camera || !gameActive) return;

  const _THREE = (window.THREE || (window.AFRAME && AFRAME.THREE));
  const degToRad = (deg) => {
    if (_THREE) {
      if (_THREE.Math && typeof _THREE.Math.degToRad === 'function') return _THREE.Math.degToRad(deg);
      if (_THREE.MathUtils && typeof _THREE.MathUtils.degToRad === 'function') return _THREE.MathUtils.degToRad(deg);
    }
    return deg * Math.PI / 180;
  };

  if (!camera.object3D) return;

  // get camera position
  const start = new THREE.Vector3();
  camera.object3D.getWorldPosition(start);

  // get direction from camera rotation
  const rot = camera.getAttribute('rotation') || { x: 0, y: 0, z: 0 };
  const pitch = degToRad(rot.x);
  const yaw = degToRad(rot.y);

  const dir = new THREE.Vector3(
    -Math.sin(yaw) * Math.cos(pitch),
    Math.sin(pitch),
    -Math.cos(yaw) * Math.cos(pitch)
  ).normalize();

  const spawn = start.clone().add(dir.clone().multiplyScalar(0.5));

  // Crear el proyectil
  const proj = document.createElement('a-entity');
  proj.className = 'projectile';
  proj.setAttribute('gltf-model', '#snowball');

  // Ajusta la escala
  proj.setAttribute('scale', '0.1 0.1 0.1');

  proj.setAttribute('position', `${spawn.x} ${spawn.y} ${spawn.z}`);

  const scene = document.querySelector('a-scene');
  scene.appendChild(proj);

  // Guardamos proyectil en el sistema de movimiento
  projectiles.push({
    el: proj,
    dir: dir.clone(),
    prevPos: spawn.clone(),
    life: PROJECTILE_LIFETIME
  });

  // arranca el bucle si no estaba inicado
  startProjectileLoop();
}



/* Periodically check projectile-target collisions via distance check */
function checkProjectiles() {
  if (!projectiles.length) return;
  const targets = Array.from(document.querySelectorAll('.target'));
  if (!targets.length) return;

  projectiles.slice().forEach((p) => {
    // ensure object3D exists
    if (!p.object3D) return;
    const ppos = new THREE.Vector3();
    p.object3D.getWorldPosition(ppos);

    for (let t of targets) {
      if (!t.object3D) continue;
      const tpos = new THREE.Vector3();
      t.object3D.getWorldPosition(tpos);

      const dist = ppos.distanceTo(tpos);
      // threshold tuned for target model size; adjust if needed
      if (dist < 0.6) {
        // Hit!
        // animate target breaking (scale to 0)
        t.setAttribute('animation', {
          property: 'scale',
          to: '0 0 0',
          from: SCALE,
          dur: 200,
          easing: 'easeInBack'
        });

        // remove target after animation
        setTimeout(() => {
          if (t.parentNode) t.parentNode.removeChild(t);
        }, 220);

        // remove projectile immediately
        if (p.parentNode) p.parentNode.removeChild(p);
        const idx = projectiles.indexOf(p);
        if (idx !== -1) projectiles.splice(idx, 1);

        score++;
        updateScoreDisplay();

        // spawn new target shortly after
        setTimeout(createNewTarget, 500);
        break;
      }
    }
  });
}

/* -----------------------------
   End shooting code
   ----------------------------- */

function checkShot() {
  // kept for backward compatibility but no longer used for projectile hits
  if (!gameActive) return;
  
  const target = isAimingAtTarget();
  if (target) {
    console.log("¡Acertaste! +1 punto (raycast)");
    
    // Add break animation
    target.setAttribute("animation", {
      property: "scale",
      to: "0 0 0",
      from: SCALE,
      dur: 200,
      easing: "easeInBack"
    });
    
    // Remove target after animation
    setTimeout(() => {
      if (target.parentNode) {
        target.parentNode.removeChild(target);
      }
    }, 200);
    
    score++;
    updateScoreDisplay();
    
    // Create new target after a short delay
    setTimeout(createNewTarget, 500);
  } else {
    console.log("Fallaste (raycast)");
  }
}

// Add click event for shooting (uses projectile)
document.addEventListener("click", (e) => {
  // Only shoot if pointer is locked (same UX as before) and game active
  if (document.pointerLockElement && gameActive) {
    shootProjectile();
  }
});
