import * as THREE from 'three';

/**
 * Attaches forward-movement foot animation and igloo entry/interior support
 * to an existing bear Object3D/Group.
 *
 * @param {THREE.Object3D} bear - Your existing bear group/mesh
 * @param {Object} [options]
 * @param {Object} [options.igloo] - Optional igloo bounds for entering/walking inside
 * @param {number} [options.igloo.centerX=0]
 * @param {number} [options.igloo.centerZ=0]
 * @param {number} [options.igloo.radius=3.2] - Inner radius of the igloo
 * @param {number} [options.igloo.entranceAngle=0] - Angle (radians) where the doorway faces
 * @param {number} [options.igloo.doorHalfWidth=0.9] - Half-width of doorway opening
 * @param {number} [options.igloo.floorY=0] - Floor height inside the igloo
 * @param {number} [options.stepSwing=0.45] - Max forward/back foot swing angle (radians)
 * @param {number} [options.stepLift=0.08] - Max vertical foot lift during swing
 * @param {number} [options.strideFrequency=7.5] - How fast feet cycle per unit of movement
 */
export function createBearMover(bear, options = {}) {
  const igloo = {
    centerX: 0,
    centerZ: 0,
    radius: 3.2,
    entranceAngle: 0,
    doorHalfWidth: 0.9,
    floorY: 0,
    ...(options.igloo || {}),
  };

  const stepSwing = options.stepSwing ?? 0.45;
  const stepLift = options.stepLift ?? 0.08;
  const strideFrequency = options.strideFrequency ?? 7.5;

  // Collect foot/leg parts by common naming patterns
  const feet = {
    frontLeft: null,
    frontRight: null,
    backLeft: null,
    backRight: null,
  };

  bear.traverse((obj) => {
    const name = (obj.name || '').toLowerCase();
    if (!name) return;

    if (name.includes('front') && name.includes('left') && (name.includes('foot') || name.includes('paw') || name.includes('leg'))) {
      feet.frontLeft ??= obj;
    } else if (name.includes('front') && name.includes('right') && (name.includes('foot') || name.includes('paw') || name.includes('leg'))) {
      feet.frontRight ??= obj;
    } else if (name.includes('back') && name.includes('left') && (name.includes('foot') || name.includes('paw') || name.includes('leg'))) {
      feet.backLeft ??= obj;
    } else if (name.includes('back') && name.includes('right') && (name.includes('foot') || name.includes('paw') || name.includes('leg'))) {
      feet.backRight ??= obj;
    } else if (name.includes('left') && (name.includes('foot') || name.includes('paw'))) {
      feet.frontLeft ??= obj;
    } else if (name.includes('right') && (name.includes('foot') || name.includes('paw'))) {
      feet.frontRight ??= obj;
    }
  });

  const activeFeet = Object.entries(feet)
    .filter(([, part]) => Boolean(part))
    .map(([slot, part]) => ({
      slot,
      part,
      baseRotX: part.rotation.x,
      basePosY: part.position.y,
    }));

  const prevPos = bear.position.clone();
  let walkPhase = 0;

  /**
   * Keeps the bear able to walk through the igloo doorway and stay inside
   * the igloo dome rather than hitting an invisible wall or clipping out.
   */
  function resolveIglooPassage() {
    const dx = bear.position.x - igloo.centerX;
    const dz = bear.position.z - igloo.centerZ;
    const dist = Math.hypot(dx, dz);

    // Doorway direction vector in XZ
    const doorDirX = Math.sin(igloo.entranceAngle);
    const doorDirZ = Math.cos(igloo.entranceAngle);

    // Distance along doorway axis & perpendicular offset from doorway centerline
    const alongDoor = dx * doorDirX + dz * doorDirZ;
    const acrossDoor = Math.abs(-dx * doorDirZ + dz * doorDirX);

    const insideDoorwayLane = alongDoor > 0 && acrossDoor <= igloo.doorHalfWidth;

    if (dist > igloo.radius && !insideDoorwayLane) {
      // Outside the igloo wall: clamp to outer radius unless aligned with the entrance
      const nx = dist > 0.0001 ? dx / dist : 0;
      const nz = dist > 0.0001 ? dz / dist : 1;
      bear.position.x = igloo.centerX + nx * igloo.radius;
      bear.position.z = igloo.centerZ + nz * igloo.radius;
    } else if (dist > igloo.radius - 0.35 && insideDoorwayLane && alongDoor > igloo.radius * 0.6) {
      // Once well inside the igloo, keep bear within the inner wall radius
      const nx = dist > 0.0001 ? dx / dist : 0;
      const nz = dist > 0.0001 ? dz / dist : 1;
      bear.position.x = igloo.centerX + nx * (igloo.radius - 0.35);
      bear.position.z = igloo.centerZ + nz * (igloo.radius - 0.35);
    }

    // Keep bear grounded on the igloo floor when inside or at doorway
    if (dist <= igloo.radius + 0.5) {
      bear.position.y = igloo.floorY;
    }
  }

  /**
   * Call once per frame after updating bear.position / bear.rotation.
   * Feet animate ONLY when the bear moves forward.
   */
  function update(delta) {
    const dt = Math.min(Math.max(delta || 0, 0), 0.05);

    resolveIglooPassage();

    const moveX = bear.position.x - prevPos.x;
    const moveZ = bear.position.z - prevPos.z;
    prevPos.copy(bear.position);

    // Bear's forward vector in world XZ (-Z is standard Three.js forward)
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(bear.quaternion);
    forward.y = 0;
    if (forward.lengthSq() > 1e-6) {
      forward.normalize();
    }

    // Positive projection = moving forward; backward/idle movement does not trigger forward walk
    const forwardDisplacement = moveX * forward.x + moveZ * forward.z;
    const forwardSpeed = dt > 0 ? Math.max(0, forwardDisplacement / dt) : 0;

    if (forwardDisplacement > 0.0001 && activeFeet.length > 0) {
      walkPhase += forwardDisplacement * strideFrequency;

      for (const item of activeFeet) {
        // Diagonal trot/walk pairing: (FL + BR) out of phase with (FR + BL)
        const isGroupA = item.slot === 'frontLeft' || item.slot === 'backRight';
        const phase = isGroupA ? walkPhase : walkPhase + Math.PI;

        const swing = Math.sin(phase) * stepSwing;
        const lift = Math.max(0, Math.cos(phase)) * stepLift;

        item.part.rotation.x = item.baseRotX + swing;
        item.part.position.y = item.basePosY + lift;
      }
    } else if (forwardSpeed === 0 && activeFeet.length > 0) {
      // Smoothly settle feet back to rest pose when not moving forward
      for (const item of activeFeet) {
        item.part.rotation.x = THREE.MathUtils.lerp(item.part.rotation.x, item.baseRotX, Math.min(1, dt * 12));
        item.part.position.y = THREE.MathUtils.lerp(item.part.position.y, item.basePosY, Math.min(1, dt * 12));
      }
    }
  }

  return { update, feet };
}