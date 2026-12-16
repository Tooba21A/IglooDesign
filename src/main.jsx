import { createBearMover } from '/entities/bear.js';

// Assuming `bear` (your existing bear group/mesh) is already created and added to `scene`
const bearMover = createBearMover(bear, {
  igloo: {
    centerX: 0,
    centerZ: -4,       // Match your igloo's X/Z position
    radius: 3.2,       // Match your igloo's inner radius
    entranceAngle: 0,  // Adjust if the doorway faces a different angle (in radians)
    doorHalfWidth: 0.9,
    floorY: 0,
  },
});

// Inside your existing animation loop:
// bearMover.update(delta);