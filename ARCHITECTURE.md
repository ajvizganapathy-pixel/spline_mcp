# Architecture & Extension Guide

## System Architecture Deep Dive

### 1. Request Flow

```
User/Claude Request
        ↓
Express Route Handler
        ↓
Handler Function (e.g., handleCreateObject)
        ↓
SceneManager (Data Layer)
        ↓
Scene State (In-Memory Object Store)
        ↓
Response/Broadcast
```

### 2. Component Overview

#### Server (server.js)
- **Express HTTP Server**: Handles REST API requests
- **WebSocket Server**: Handles real-time connections
- **Route Handlers**: Process and delegate requests
- **Broadcast Function**: Sends updates to all connected clients

#### SceneManager (scene-manager.js)
- **Object Store**: In-memory dictionary of all scene objects
- **Transformation Logic**: Position, rotation, scale calculations
- **Material Application**: Color and property management
- **Export Functions**: JSON and GLB generation

#### Logger (logger.js)
- **Console Output**: Color-coded messages with timestamps
- **File Output**: Persistent logs in ./logs/
- **Log Levels**: INFO, WARN, ERROR, SUCCESS, DEBUG

#### UIAutomation (ui-automation.js)
- **robotjs Integration**: Optional desktop control
- **Retry Mechanism**: Automatic retry for failed operations
- **Window Management**: Focus and interact with Spline

#### MCP Tools (mcp-tools.js)
- **Tool Definitions**: MCP-compatible tool schemas
- **Tool Handlers**: Implementation of each tool
- **Input Validation**: Type checking and validation

---

## Data Flow Diagram

### Creating an Object

```
Client HTTP Request
├─ POST /api/create_object
├─ { type: "cube", name: "Box", position: {...} }
│
↓
Express Route Handler
├─ Extract request body
├─ Validate parameters
├─ Call handleCreateObject()
│
↓
Handler Function (handleCreateObject)
├─ Call sceneManager.createObject()
├─ Broadcast 'object_created' to WebSocket clients
├─ Return response
│
↓
SceneManager.createObject()
├─ Generate UUID
├─ Create object instance
├─ Add to scene.objects array
├─ Update metadata.modified
├─ Return object
│
↓
Client receives:
{
  "success": true,
  "data": {
    "id": "uuid",
    "type": "cube",
    "name": "Box",
    ...
  }
}
```

### Transforming an Object

```
Client sends transform request
│
↓
sceneManager.transformObject(objectId, params)
│
├─ Find object by ID
├─ Update position (if provided)
├─ Update rotation (if provided)  
├─ Update scale (if provided)
├─ Update metadata.modified
├─ Return modified object
│
↓
Broadcast update to WebSocket clients
│
↓
All connected clients receive:
{
  "type": "update",
  "eventType": "object_transformed",
  "data": { /* object */ }
}
```

---

## Data Models

### SceneObject

```javascript
{
  id: "uuid",
  type: "cube|sphere|plane|cylinder|cone|torus",
  name: "string",
  
  position: { x: number, y: number, z: number },
  rotation: { x: number, y: number, z: number },  // radians
  scale: { x: number, y: number, z: number },
  
  material: {
    color: "#RRGGBB",
    roughness: 0.0-1.0,
    metallic: 0.0-1.0,
    emissive: "#RRGGBB",
    opacity: 0.0-1.0
  },
  
  visible: boolean,
  castShadow: boolean,
  receiveShadow: boolean,
  
  created: "ISO8601 timestamp"
}
```

### Scene Structure

```javascript
{
  name: "Untitled Scene",
  objects: [ /* SceneObject[] */ ],
  materials: { /* custom materials */ },
  lights: [ /* light definitions */ ],
  camera: {
    position: { x, y, z },
    rotation: { x, y, z },
    fov: number
  },
  metadata: {
    created: "ISO8601",
    modified: "ISO8601",
    version: "1.0.0"
  }
}
```

---

## Extension Guide

### Adding a New Object Type

**Step 1: Update validation in server.js**

```javascript
const validTypes = [
  'cube', 'sphere', 'plane', 'cylinder', 'cone', 'torus',
  'pyramid'  // NEW
];
```

**Step 2: Add type-specific logic in scene-manager.js**

```javascript
createObject(params) {
  const { type, ...rest } = params;
  
  // Type-specific defaults
  const typeDefaults = {
    pyramid: { segments: 4, height: 1 },
    cube: { segments: 1 },
    ...
  };
  
  const object = {
    ...rest,
    geometry: typeDefaults[type],
    ...
  };
}
```

**Step 3: Update test-client.js**

```javascript
const objects = [
  { type: 'pyramid', name: 'Pyramid1' },
  ...
];
```

### Adding Custom Materials

**Step 1: Create preset materials**

```javascript
const presetMaterials = {
  gold: {
    color: '#FFD700',
    roughness: 0.2,
    metallic: 1.0
  },
  wood: {
    color: '#8B4513',
    roughness: 0.7
  }
};
```

**Step 2: Add endpoint for material presets**

```javascript
app.get('/api/materials/presets', (req, res) => {
  res.json({ success: true, data: presetMaterials });
});
```

**Step 3: Client can apply preset**

```javascript
// GET /api/materials/presets
// Then POST /api/apply_material with returned data
```

### Adding Lighting Control

**Step 1: Extend scene structure**

```javascript
addLight(type, params) {
  const light = {
    id: uuidv4(),
    type: 'directional|point|ambient|spot',
    intensity: params.intensity || 1,
    position: params.position || { x: 0, y: 10, z: 10 },
    color: params.color || '#ffffff',
    castShadow: params.castShadow !== false
  };
  this.scene.lights.push(light);
  return light;
}
```

**Step 2: Add REST endpoint**

```javascript
app.post('/api/add_light', async (req, res) => {
  try {
    const { type, intensity, position, color } = req.body;
    const light = sceneManager.addLight(type, {
      intensity, position, color
    });
    res.json({ success: true, data: light });
    broadcastUpdate('light_added', light);
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});
```

### Adding Physics Simulation

**Step 1: Extend SceneObject**

```javascript
const object = {
  ...base,
  physics: {
    enabled: true,
    mass: 1.0,
    velocity: { x: 0, y: 0, z: 0 },
    acceleration: { x: 0, y: -9.81, z: 0 },  // gravity
    friction: 0.5
  }
};
```

**Step 2: Add physics update loop**

```javascript
function updatePhysics(deltaTime) {
  sceneManager.scene.objects.forEach(obj => {
    if (!obj.physics.enabled) return;
    
    // Update velocity with acceleration
    obj.physics.velocity.y += obj.physics.acceleration.y * deltaTime;
    
    // Update position with velocity
    obj.position.x += obj.physics.velocity.x * deltaTime;
    obj.position.y += obj.physics.velocity.y * deltaTime;
    obj.position.z += obj.physics.velocity.z * deltaTime;
  });
}

// Run physics loop
setInterval(() => updatePhysics(0.016), 16); // ~60fps
```

### Adding Animations

**Step 1: Create animation system**

```javascript
class AnimationManager {
  constructor() {
    this.animations = new Map();
  }
  
  createAnimation(objectId, property, startValue, endValue, duration) {
    const anim = {
      objectId,
      property,  // position, rotation, scale
      startValue,
      endValue,
      duration,
      startTime: Date.now(),
      easing: 'linear'
    };
    
    const animId = uuidv4();
    this.animations.set(animId, anim);
    return animId;
  }
  
  update() {
    for (const [id, anim] of this.animations) {
      const elapsed = Date.now() - anim.startTime;
      const progress = Math.min(elapsed / (anim.duration * 1000), 1);
      
      if (progress >= 1) {
        this.animations.delete(id);
        continue;
      }
      
      // Interpolate value
      const value = anim.startValue + 
        (anim.endValue - anim.startValue) * progress;
      
      // Apply to object
      const obj = sceneManager.findObject(anim.objectId);
      if (obj) {
        setNestedProperty(obj, anim.property, value);
      }
    }
  }
}
```

**Step 2: Add animation endpoints**

```javascript
const animationManager = new AnimationManager();

app.post('/api/animate_object', (req, res) => {
  const { objectId, property, startValue, endValue, duration } = req.body;
  const animId = animationManager.createAnimation(
    objectId, property, startValue, endValue, duration
  );
  res.json({ success: true, data: { animationId: animId } });
});
```

### Adding Particle Effects

**Step 1: Create particle system**

```javascript
class ParticleSystem {
  constructor() {
    this.systems = new Map();
  }
  
  createParticleSystem(config) {
    const system = {
      id: uuidv4(),
      position: config.position,
      emissionRate: config.emissionRate || 10,
      lifetime: config.lifetime || 1000,
      speed: config.speed || 1,
      particles: [],
      active: true
    };
    
    this.systems.set(system.id, system);
    return system;
  }
  
  update(deltaTime) {
    for (const [id, system] of this.systems) {
      if (!system.active) continue;
      
      // Emit new particles
      for (let i = 0; i < system.emissionRate * deltaTime; i++) {
        system.particles.push({
          position: { ...system.position },
          velocity: {
            x: (Math.random() - 0.5) * system.speed,
            y: Math.random() * system.speed,
            z: (Math.random() - 0.5) * system.speed
          },
          age: 0
        });
      }
      
      // Update existing particles
      system.particles = system.particles.filter(p => {
        p.age += deltaTime;
        return p.age < system.lifetime;
      });
    }
  }
}
```

---

## API Extension Pattern

### Adding a New Tool

**Step 1: Define in mcp-tools.js**

```javascript
export const MCP_TOOLS = [
  {
    name: 'my_new_tool',
    description: 'What this tool does',
    inputSchema: {
      type: 'object',
      properties: {
        param1: { type: 'string' },
        param2: { type: 'number' }
      },
      required: ['param1']
    }
  }
];

export const toolHandlers = {
  my_new_tool: async (sceneManager, params) => {
    // Implementation
    return result;
  }
};
```

**Step 2: Add handler in server.js**

```javascript
async function handleMyNewTool(data) {
  // Your logic here
  return result;
}

// Add to message handler
case 'my_new_tool':
  response.data = await handleMyNewTool(data);
  break;
```

**Step 3: Add REST endpoint**

```javascript
app.post('/api/my_new_tool', async (req, res) => {
  try {
    const result = await handleMyNewTool(req.body);
    res.json({ success: true, data: result });
    broadcastUpdate('my_new_tool_executed', result);
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});
```

---

## Performance Considerations

### Memory Management

```javascript
// Monitor memory usage
setInterval(() => {
  const usage = process.memoryUsage();
  logger.debug(`Memory: ${Math.round(usage.heapUsed / 1024 / 1024)}MB`);
}, 5000);

// Limit scene size
const MAX_OBJECTS = 10000;
if (sceneManager.scene.objects.length >= MAX_OBJECTS) {
  throw new Error('Scene object limit reached');
}
```

### Connection Management

```javascript
// Track and limit WebSocket connections
const MAX_CLIENTS = 100;
if (clients.size >= MAX_CLIENTS) {
  ws.close(1008, 'Server at capacity');
}

// Cleanup disconnected clients
clients.forEach(client => {
  if (client.readyState !== WebSocket.OPEN) {
    clients.delete(client);
  }
});
```

### Export Optimization

```javascript
// Compress exports
import zlib from 'zlib';

function compressExport(data) {
  return zlib.gzipSync(JSON.stringify(data));
}

function decompressExport(buffer) {
  return JSON.parse(zlib.gunzipSync(buffer).toString());
}
```

---

## Testing Strategy

### Unit Tests

```javascript
import test from 'node:test';
import assert from 'node:assert';
import { SplineSceneManager } from './scene-manager.js';

test('SceneManager.createObject creates valid object', () => {
  const manager = new SplineSceneManager();
  const obj = manager.createObject({
    type: 'cube',
    name: 'test'
  });
  
  assert.ok(obj.id);
  assert.equal(obj.type, 'cube');
  assert.equal(obj.name, 'test');
});
```

### Integration Tests

```javascript
// Test full HTTP request cycle
async function testCreateAndTransform() {
  const createRes = await fetch('/api/create_object', {
    method: 'POST',
    body: JSON.stringify({ type: 'cube', name: 'test' })
  });
  
  const obj = await createRes.json();
  assert.ok(obj.data.id);
  
  const transformRes = await fetch('/api/transform_object', {
    method: 'POST',
    body: JSON.stringify({
      objectId: obj.data.id,
      position: { x: 1, y: 2, z: 3 }
    })
  });
  
  const transformed = await transformRes.json();
  assert.deepEqual(transformed.data.position, { x: 1, y: 2, z: 3 });
}
```

### Load Testing

```javascript
// Simulate multiple clients
async function loadTest(numClients, requestsPerClient) {
  const promises = [];
  
  for (let i = 0; i < numClients; i++) {
    for (let j = 0; j < requestsPerClient; j++) {
      promises.push(
        fetch('/api/create_object', {
          method: 'POST',
          body: JSON.stringify({
            type: 'cube',
            name: `obj_${i}_${j}`
          })
        })
      );
    }
  }
  
  const start = Date.now();
  const results = await Promise.all(promises);
  const elapsed = Date.now() - start;
  
  console.log(`${results.length} requests completed in ${elapsed}ms`);
  console.log(`Average: ${elapsed / results.length}ms per request`);
}

// Run: loadTest(10, 100) // 10 clients, 100 requests each
```

---

## Deployment Guide

### Docker Deployment

```dockerfile
FROM node:18-alpine

WORKDIR /app
COPY package*.json ./
RUN npm install --production

COPY src ./src

EXPOSE 3000
CMD ["npm", "start"]
```

### Environment Variables (Production)

```env
NODE_ENV=production
PORT=3000
LOG_LEVEL=warn
ENABLE_UI_AUTOMATION=false
MAX_OBJECTS=5000
MAX_CLIENTS=100
```

---

## Troubleshooting Guide

### Debug High Memory Usage

```javascript
// Enable detailed memory tracking
console.log(sceneManager.getStats());
console.log(Object.keys(sceneManager.objects).length);

// Find largest objects
const sizes = sceneManager.scene.objects.map(obj => ({
  name: obj.name,
  size: JSON.stringify(obj).length
}));
sizes.sort((a, b) => b.size - a.size);
console.log(sizes.slice(0, 10));
```

### Monitor WebSocket Health

```javascript
setInterval(() => {
  const healthy = Array.from(clients).filter(c => 
    c.readyState === WebSocket.OPEN
  ).length;
  logger.info(`WebSocket clients: ${healthy}/${clients.size}`);
}, 10000);
```

---

**This architecture is designed to be extensible and maintainable while remaining simple enough for beginners.**
