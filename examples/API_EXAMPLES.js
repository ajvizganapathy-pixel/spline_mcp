/**
 * Spline MCP Bridge - API Usage Examples
 * 
 * This file contains real-world examples of how to use the bridge
 * via HTTP, cURL, and WebSocket
 */

// ============================================
// HTTP EXAMPLES
// ============================================

/**
 * Example 1: Basic Object Creation
 */
async function createBasicObject() {
  const response = await fetch('http://localhost:3000/api/create_object', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type: 'cube',
      name: 'BasicCube',
      position: { x: 0, y: 0, z: 0 }
    })
  });

  const result = await response.json();
  console.log('Created:', result.data);
  return result.data.id;
}

/**
 * Example 2: Create and Position Object
 */
async function createPositionedObject() {
  return fetch('http://localhost:3000/api/create_object', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type: 'sphere',
      name: 'FloatingSphere',
      position: {
        x: 3.5,    // 3.5 units to the right
        y: 2.0,    // 2 units up
        z: -1.5    // 1.5 units back
      },
      rotation: {
        x: 0.5,    // 0.5 radians around X
        y: 1.0,    // 1 radian around Y
        z: 0.0     // no rotation around Z
      },
      scale: {
        x: 1.5,    // 150% width
        y: 1.5,    // 150% height
        z: 1.5     // 150% depth
      }
    })
  }).then(res => res.json());
}

/**
 * Example 3: Apply Material/Color
 */
async function applyMaterial(objectId) {
  return fetch('http://localhost:3000/api/apply_material', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      objectId: objectId,
      material: {
        color: '#FF0000',        // Red
        roughness: 0.3,          // Shiny (0=mirror, 1=matte)
        metallic: 0.9,           // Very metallic
        emissive: '#000000',     // No glow
        opacity: 1.0             // Fully opaque
      }
    })
  }).then(res => res.json());
}

/**
 * Example 4: Transform Object (Move, Rotate, Scale)
 */
async function transformObject(objectId) {
  return fetch('http://localhost:3000/api/transform_object', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      objectId: objectId,
      position: {
        x: 5,
        y: 3,
        z: 2
      },
      rotation: {
        x: Math.PI * 0.25,  // 45 degrees
        y: Math.PI * 0.5,   // 90 degrees
        z: 0
      },
      scale: {
        x: 2,
        y: 1.5,
        z: 0.8
      }
    })
  }).then(res => res.json());
}

/**
 * Example 5: Create Complex Scene (Floating Island)
 */
async function createFloatingIsland() {
  const scene = [];

  // 1. Create island base
  console.log('Creating island...');
  const baseRes = await fetch('http://localhost:3000/api/create_object', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type: 'plane',
      name: 'IslandBase',
      position: { x: 0, y: 0, z: 0 },
      scale: { x: 4, y: 1, z: 4 }
    })
  }).then(r => r.json());

  const baseId = baseRes.data.id;
  scene.push(baseRes.data);

  // Apply earth-like color
  await fetch('http://localhost:3000/api/apply_material', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      objectId: baseId,
      material: {
        color: '#8B6F47',  // Brown
        roughness: 0.8
      }
    })
  });

  // 2. Create 3 trees
  console.log('Creating trees...');
  const treePositions = [
    { x: -2, y: 1, z: -1 },
    { x: 0, y: 1, z: 1 },
    { x: 2, y: 1, z: -1 }
  ];

  for (let i = 0; i < treePositions.length; i++) {
    const treeRes = await fetch('http://localhost:3000/api/create_object', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'cylinder',
        name: `Tree_${i}`,
        position: treePositions[i],
        scale: { x: 0.4, y: 2.0, z: 0.4 }
      })
    }).then(r => r.json());

    // Apply green color
    await fetch('http://localhost:3000/api/apply_material', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        objectId: treeRes.data.id,
        material: {
          color: '#228B22',  // Forest green
          roughness: 0.7
        }
      })
    });

    scene.push(treeRes.data);
  }

  // 3. Create crystal clusters
  console.log('Creating crystals...');
  const crystalPositions = [
    { x: -2, y: 2.5, z: 0 },
    { x: 2, y: 2.5, z: 0 },
    { x: 0, y: 3, z: 2 }
  ];

  for (let i = 0; i < crystalPositions.length; i++) {
    const crystalRes = await fetch('http://localhost:3000/api/create_object', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'cone',
        name: `Crystal_${i}`,
        position: crystalPositions[i],
        scale: { x: 0.4, y: 0.8, z: 0.4 }
      })
    }).then(r => r.json());

    // Apply crystal color
    await fetch('http://localhost:3000/api/apply_material', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        objectId: crystalRes.data.id,
        material: {
          color: '#FF1493',  // Deep pink
          metallic: 0.8,
          roughness: 0.2
        }
      })
    });

    scene.push(crystalRes.data);
  }

  console.log('✓ Floating island created!');
  return scene;
}

/**
 * Example 6: Export Scene
 */
async function exportScene(filename = 'my_scene', format = 'glb') {
  return fetch('http://localhost:3000/api/export_scene', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      filename: filename,
      format: format  // 'glb' or 'json'
    })
  }).then(res => res.json());
}

/**
 * Example 7: Get Scene Data
 */
async function getScene() {
  return fetch('http://localhost:3000/api/scene')
    .then(res => res.json());
}

/**
 * Example 8: Reset Scene
 */
async function resetScene() {
  return fetch('http://localhost:3000/api/scene/reset', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }).then(res => res.json());
}

/**
 * Example 9: Batch Create Objects
 */
async function batchCreateObjects(objectConfigs) {
  const results = [];

  for (const config of objectConfigs) {
    const res = await fetch('http://localhost:3000/api/create_object', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config)
    }).then(r => r.json());

    results.push(res.data);
  }

  return results;
}

// Usage:
async function exampleBatchCreate() {
  const objects = [
    { type: 'cube', name: 'Cube1', position: { x: 0, y: 0, z: 0 } },
    { type: 'sphere', name: 'Sphere1', position: { x: 2, y: 0, z: 0 } },
    { type: 'plane', name: 'Ground', position: { x: 0, y: -1, z: 0 }, scale: { x: 10, y: 1, z: 10 } },
    { type: 'cylinder', name: 'Pillar', position: { x: -2, y: 0, z: 0 } },
    { type: 'cone', name: 'Pyramid', position: { x: 0, y: 0, z: 2 } }
  ];

  const created = await batchCreateObjects(objects);
  console.log(`Created ${created.length} objects`);
  return created;
}

// ============================================
// WEBSOCKET EXAMPLES
// ============================================

/**
 * Example 10: WebSocket Connection
 */
function setupWebSocket() {
  const ws = new WebSocket('ws://localhost:3000');
  const requests = new Map();

  ws.onopen = () => {
    console.log('WebSocket connected');
  };

  ws.onmessage = (event) => {
    const message = JSON.parse(event.data);

    if (message.type === 'connected') {
      console.log('Connected to server:', message.clientId);
    } else if (message.type === 'response') {
      const requestId = message.id;
      if (requests.has(requestId)) {
        const resolve = requests.get(requestId);
        resolve(message.data);
        requests.delete(requestId);
      }
    } else if (message.type === 'update') {
      console.log(`Server update: ${message.eventType}`, message.data);
    }
  };

  ws.onerror = (error) => {
    console.error('WebSocket error:', error);
  };

  ws.onclose = () => {
    console.log('WebSocket closed');
  };

  // Helper to send messages and wait for response
  function sendCommand(type, data) {
    return new Promise((resolve) => {
      const id = Math.random().toString(36);
      requests.set(id, resolve);
      ws.send(JSON.stringify({ type, id, data }));
    });
  }

  return { ws, sendCommand };
}

/**
 * Example 11: Real-time Scene Building with WebSocket
 */
async function buildSceneRealtime() {
  const { sendCommand } = setupWebSocket();

  // Wait for connection
  await new Promise(r => setTimeout(r, 500));

  console.log('Building scene in real-time...');

  // Create objects one by one
  const cube = await sendCommand('create_object', {
    type: 'cube',
    name: 'AnimatedCube',
    position: { x: 0, y: 0, z: 0 }
  });
  console.log('✓ Cube created');

  // Wait a bit
  await new Promise(r => setTimeout(r, 500));

  // Transform it
  await sendCommand('transform_object', {
    objectId: cube.id,
    position: { x: 2, y: 1, z: 0 },
    rotation: { x: Math.PI * 0.25, y: 0, z: 0 }
  });
  console.log('✓ Cube transformed');

  // Apply material
  await sendCommand('apply_material', {
    objectId: cube.id,
    material: { color: '#FF0000' }
  });
  console.log('✓ Material applied');
}

// ============================================
// CURL COMMAND EXAMPLES
// ============================================

/**
 * Example cURL commands (run in terminal)
 */

/*
# 1. Check health
curl http://localhost:3000/health

# 2. Create object
curl -X POST http://localhost:3000/api/create_object \
  -H "Content-Type: application/json" \
  -d '{
    "type": "cube",
    "name": "MyCube",
    "position": {"x": 0, "y": 0, "z": 0}
  }'

# 3. Apply material (replace OBJECT_ID)
curl -X POST http://localhost:3000/api/apply_material \
  -H "Content-Type: application/json" \
  -d '{
    "objectId": "OBJECT_ID",
    "material": {"color": "#FF0000", "roughness": 0.5}
  }'

# 4. Transform object
curl -X POST http://localhost:3000/api/transform_object \
  -H "Content-Type: application/json" \
  -d '{
    "objectId": "OBJECT_ID",
    "position": {"x": 1, "y": 2, "z": 3},
    "rotation": {"x": 0.5, "y": 1, "z": 0},
    "scale": {"x": 1.5, "y": 1.5, "z": 1.5}
  }'

# 5. Export scene
curl -X POST http://localhost:3000/api/export_scene \
  -H "Content-Type: application/json" \
  -d '{
    "filename": "my_scene",
    "format": "glb"
  }'

# 6. Get scene data
curl http://localhost:3000/api/scene

# 7. Get status
curl http://localhost:3000/api/status

# 8. Reset scene
curl -X POST http://localhost:3000/api/scene/reset \
  -H "Content-Type: application/json"
*/

// ============================================
// MATERIAL EXAMPLES
// ============================================

const materialExamples = {
  // Matte colors
  matte_red: {
    color: '#FF0000',
    roughness: 1.0,
    metallic: 0
  },
  matte_blue: {
    color: '#0000FF',
    roughness: 1.0,
    metallic: 0
  },

  // Metallic materials
  shiny_gold: {
    color: '#FFD700',
    roughness: 0.2,
    metallic: 1.0
  },
  shiny_silver: {
    color: '#C0C0C0',
    roughness: 0.1,
    metallic: 1.0
  },
  shiny_copper: {
    color: '#B87333',
    roughness: 0.3,
    metallic: 0.9
  },

  // Glowing materials
  neon_pink: {
    color: '#FF1493',
    emissive: '#FF1493',
    roughness: 0.4
  },
  neon_cyan: {
    color: '#00FFFF',
    emissive: '#00FFFF',
    roughness: 0.3
  },

  // Glass-like
  glass_transparent: {
    color: '#CCCCFF',
    roughness: 0.1,
    opacity: 0.7
  },
  glass_frosted: {
    color: '#FFFFFF',
    roughness: 0.8,
    opacity: 0.8
  },

  // Natural materials
  wood: {
    color: '#8B4513',
    roughness: 0.7
  },
  stone: {
    color: '#808080',
    roughness: 0.9
  },
  grass: {
    color: '#228B22',
    roughness: 0.8
  },
  sand: {
    color: '#EDC9AF',
    roughness: 0.9
  }
};

// ============================================
// COLOR PALETTE
// ============================================

const colorPalette = {
  // Primary colors
  red: '#FF0000',
  green: '#00FF00',
  blue: '#0000FF',

  // Extended colors
  yellow: '#FFFF00',
  cyan: '#00FFFF',
  magenta: '#FF00FF',
  white: '#FFFFFF',
  black: '#000000',
  gray: '#808080',
  lightGray: '#CCCCCC',
  darkGray: '#333333',

  // Warm colors
  orange: '#FFA500',
  brown: '#8B4513',
  pink: '#FFC0CB',
  purple: '#800080',
  indigo: '#4B0082',

  // Cool colors
  turquoise: '#40E0D0',
  teal: '#008080',
  navy: '#000080',
  lime: '#00FF00',

  // Vibrant
  neonGreen: '#39FF14',
  neonPink: '#FF1493',
  neonYellow: '#FFFF00',
  neonCyan: '#00FFFF'
};

// ============================================
// EXPORT EXAMPLES
// ============================================

export {
  createBasicObject,
  createPositionedObject,
  applyMaterial,
  transformObject,
  createFloatingIsland,
  exportScene,
  getScene,
  resetScene,
  batchCreateObjects,
  exampleBatchCreate,
  setupWebSocket,
  buildSceneRealtime,
  materialExamples,
  colorPalette
};
