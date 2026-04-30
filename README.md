# Spline Desktop MCP Bridge

A local Node.js server that acts as an MCP (Model Context Protocol) bridge, enabling Claude to control **Spline Desktop** through a structured API. Create 3D scenes with natural language commands.

```
Claude: "Create a floating island with trees"
         ↓
    MCP Bridge
         ↓
   Spline Desktop Scene Created
```

---

## Features

✅ **Create 3D Objects** - Cubes, spheres, planes, cylinders, cones, torus  
✅ **Transform Objects** - Move, rotate, scale in 3D space  
✅ **Apply Materials** - Colors, roughness, metallic, emissive properties  
✅ **Export Scenes** - GLB and JSON formats  
✅ **WebSocket Real-time Updates** - Live scene state streaming  
✅ **Retry Mechanism** - Automatic retry for failed operations  
✅ **Comprehensive Logging** - File and console output  
✅ **UI Automation Optional** - Direct desktop control via robotjs  

---

## System Architecture

```
┌─────────────────────────────────────────────────────┐
│  Claude (via MCP Protocol or Direct HTTP)          │
└──────────────────┬──────────────────────────────────┘
                   │
                   ↓
┌─────────────────────────────────────────────────────┐
│  MCP Bridge Server (Express + WebSocket)            │
├─────────────────────────────────────────────────────┤
│ • REST API Endpoints                                │
│ • WebSocket Server                                  │
│ • Scene Manager                                     │
│ • Logger & Error Handling                           │
└──────────────────┬──────────────────────────────────┘
                   │
        ┌──────────┴──────────┐
        ↓                     ↓
   ┌─────────────┐    ┌──────────────────┐
   │ File-Based  │    │ UI Automation    │
   │ (Primary)   │    │ (Optional)       │
   └──────┬──────┘    └────────┬─────────┘
          │                    │
          ↓                    ↓
   ┌─────────────┐    ┌──────────────────┐
   │ JSON Scenes │    │ robotjs + Spline │
   │ .glb Export │    │ Desktop Windows  │
   └─────────────┘    └──────────────────┘
```

---

## Installation

### Prerequisites

- **Node.js** v18 or higher
- **npm** (comes with Node.js)
- **Spline Desktop** (installed separately, but not required for development)
- **Windows** (primary support)

### Step 1: Clone the Repository

```bash
git clone https://github.com/ajvizganapathy-pixel/spline_mcp.git
cd spline_mcp
```

### Step 2: Install Dependencies

```bash
npm install
```

**Optional: Enable UI Automation**

If you want direct Spline Desktop control:

```bash
npm install robotjs
```

### Step 3: Run the Server

```bash
npm start
```

Expected output:
```
╔══════════════════════════════════════════════╗
║   Spline MCP Bridge Started                  ║
╠══════════════════════════════════════════════╣
║  HTTP Server:  http://localhost:3000         
║  WebSocket:    ws://localhost:3000           
║  Health:       http://localhost:3000/health  
║  Status:       http://localhost:3000/api/status
╚══════════════════════════════════════════════╝
```

### Step 4: Test the Bridge

In a new terminal:

```bash
npm test
```

Or run specific tests:

```bash
node src/test-client.js health       # Check server
node src/test-client.js create       # Create objects
node src/test-client.js island       # Example scene
node src/test-client.js full         # All tests
```

---

## API Reference

### REST Endpoints

All endpoints return JSON responses.

#### Health Check
```
GET /health
```

Returns server status:
```json
{
  "status": "running",
  "version": "1.0.0",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

#### Create Object
```
POST /api/create_object
```

**Body:**
```json
{
  "type": "cube",
  "name": "MyObject",
  "position": { "x": 0, "y": 0, "z": 0 },
  "rotation": { "x": 0, "y": 0, "z": 0 },
  "scale": { "x": 1, "y": 1, "z": 1 }
}
```

**Valid Types:** `cube`, `sphere`, `plane`, `cylinder`, `cone`, `torus`

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid-string",
    "type": "cube",
    "name": "MyObject",
    "position": { "x": 0, "y": 0, "z": 0 },
    "material": { "color": "#ffffff", "roughness": 0.5 },
    "created": "2024-01-15T10:30:00.000Z"
  }
}
```

#### Transform Object
```
POST /api/transform_object
```

**Body:**
```json
{
  "objectId": "uuid-string",
  "position": { "x": 1, "y": 2, "z": 3 },
  "rotation": { "x": 0.5, "y": 1, "z": 0 },
  "scale": { "x": 1.5, "y": 1.5, "z": 1.5 }
}
```

*(All transformation fields are optional)*

#### Apply Material
```
POST /api/apply_material
```

**Body:**
```json
{
  "objectId": "uuid-string",
  "material": {
    "color": "#FF0000",
    "roughness": 0.3,
    "metallic": 0.8,
    "emissive": "#000000",
    "opacity": 1.0
  }
}
```

#### Export Scene
```
POST /api/export_scene
```

**Body:**
```json
{
  "filename": "my_scene",
  "format": "glb"
}
```

**Supported Formats:** `glb`, `json`

#### Get Scene
```
GET /api/scene
```

Returns full scene structure with all objects.

#### Get Status
```
GET /api/status
```

Returns detailed status:
```json
{
  "status": "running",
  "version": "1.0.0",
  "sceneObjects": 5,
  "connectedClients": 1,
  "lastError": null,
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

#### Reset Scene
```
POST /api/scene/reset
```

Clears all objects from the scene.

---

## WebSocket Protocol

For real-time updates, connect to the WebSocket server:

```javascript
const ws = new WebSocket('ws://localhost:3000');

ws.onopen = () => {
  console.log('Connected');
};

ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  console.log('Update:', message);
};

// Send commands
ws.send(JSON.stringify({
  type: 'create_object',
  id: 'request-1',
  data: {
    type: 'sphere',
    name: 'Ball',
    position: { x: 0, y: 0, z: 0 }
  }
}));
```

### WebSocket Message Format

**Client → Server:**
```json
{
  "type": "create_object",
  "id": "unique-request-id",
  "data": { /* payload */ }
}
```

**Server → Client:**
```json
{
  "type": "response",
  "id": "unique-request-id",
  "data": { /* result */ }
}
```

---

## Usage Examples

### Example 1: Create a Red Cube

```bash
curl -X POST http://localhost:3000/api/create_object \
  -H "Content-Type: application/json" \
  -d '{
    "type": "cube",
    "name": "RedBox",
    "position": { "x": 0, "y": 0, "z": 0 }
  }'
```

Then apply color:

```bash
curl -X POST http://localhost:3000/api/apply_material \
  -H "Content-Type: application/json" \
  -d '{
    "objectId": "YOUR_OBJECT_ID",
    "material": { "color": "#FF0000" }
  }'
```

### Example 2: Create Floating Island (JavaScript)

```javascript
import axios from 'axios';

const API = 'http://localhost:3000';

async function createFloatingIsland() {
  // Create island base
  const base = await axios.post(`${API}/api/create_object`, {
    type: 'plane',
    name: 'Island',
    position: { x: 0, y: 0, z: 0 },
    scale: { x: 3, y: 1, z: 3 }
  });

  // Apply earth color
  await axios.post(`${API}/api/apply_material`, {
    objectId: base.data.data.id,
    material: { color: '#8B6F47' }
  });

  // Create trees
  for (let i = 0; i < 3; i++) {
    const tree = await axios.post(`${API}/api/create_object`, {
      type: 'cylinder',
      name: `Tree${i}`,
      position: { x: i * 2 - 2, y: 1, z: 0 },
      scale: { x: 0.3, y: 1.5, z: 0.3 }
    });

    await axios.post(`${API}/api/apply_material`, {
      objectId: tree.data.data.id,
      material: { color: '#228B22' }
    });
  }

  console.log('Floating island created!');
}

createFloatingIsland();
```

### Example 3: Using WebSocket (Real-time)

```javascript
const ws = new WebSocket('ws://localhost:3000');

ws.onopen = () => {
  // Create multiple objects
  for (let i = 0; i < 5; i++) {
    ws.send(JSON.stringify({
      type: 'create_object',
      id: `obj-${i}`,
      data: {
        type: 'sphere',
        name: `Sphere${i}`,
        position: { x: i * 2, y: 0, z: 0 }
      }
    }));
  }
};

ws.onmessage = (event) => {
  const response = JSON.parse(event.data);
  console.log('Created:', response.data.name);
};
```

---

## Claude Integration (MCP Protocol)

To use this bridge with Claude, configure it in your Claude client settings:

### Configuration

```json
{
  "name": "Spline MCP Bridge",
  "url": "http://localhost:3000",
  "type": "http",
  "tools": [
    "create_object",
    "transform_object",
    "apply_material",
    "export_scene"
  ]
}
```

### Claude Usage Example

```
You: "Create a floating island with 5 trees and some crystals"

Claude uses the bridge to:
1. Create a plane (island base)
2. Apply green color to it
3. Create 5 cylinders (trees) at different positions
4. Apply green material to trees
5. Create crystal objects
6. Apply red/metallic material to crystals
```

---

## File Structure

```
spline_mcp/
├── src/
│   ├── server.js              # Main Express server
│   ├── scene-manager.js       # 3D scene state management
│   ├── ui-automation.js       # Optional desktop control
│   ├── logger.js              # Logging utility
│   ├── mcp-tools.js           # MCP tool definitions
│   └── test-client.js         # Test client
├── examples/
│   ├── API_EXAMPLES.js        # JavaScript API usage examples
│   └── bridge_python.py       # Python/Flask alternative implementation
├── exports/                   # Generated GLB/JSON files (gitignored)
├── logs/                      # Application logs (gitignored)
├── package.json               # Dependencies
├── .env.example               # Configuration template
└── README.md                  # This file
```

---

## Configuration

Copy `.env.example` to `.env` and adjust values:

```bash
cp .env.example .env
```

```env
PORT=3000                           # Server port
SPLINE_WINDOW_TITLE=Spline         # Window title for UI automation
ENABLE_UI_AUTOMATION=false         # Enable robotjs automation
UI_AUTOMATION_RETRY_ATTEMPTS=3     # Retry failed operations
LOG_LEVEL=info                     # Logging level
NODE_ENV=development               # Environment
```

---

## Logging

Logs are written to two locations:

1. **Console** - Colored output with timestamps
2. **File** - `./logs/spline-mcp-bridge.log`

Log Levels:
- `INFO` - Standard operations (cyan)
- `WARN` - Warnings (yellow)
- `ERROR` - Errors (red)
- `SUCCESS` - Successful operations (green)
- `DEBUG` - Debug info (gray)

---

## Advanced: UI Automation

If you install `robotjs`, the bridge can control Spline Desktop directly:

```bash
npm install robotjs
```

Then enable in `.env`:

```env
ENABLE_UI_AUTOMATION=true
```

### Automated Workflow

1. Focus Spline window
2. Simulate UI interactions (clicks, keystrokes)
3. Create objects via UI menu
4. Apply properties
5. Export scene

**Note:** Requires calibration for your screen resolution and Spline UI layout.

---

## Troubleshooting

### Server won't start

```bash
# Check if port 3000 is in use
netstat -ano | findstr :3000

# Use different port
PORT=3001 npm start
```

### Connection refused

```
Error: ECONNREFUSED

Solution: Make sure the server is running:
npm start
```

### WebSocket connection fails

```javascript
// Check WebSocket endpoint
const ws = new WebSocket('ws://localhost:3000');
ws.onerror = (error) => console.log('Error:', error);
```

### robotjs installation fails

robotjs requires build tools. On Windows:

```bash
npm install --global windows-build-tools
npm install robotjs
```

---

## Performance Tips

1. **Batch Operations** - Send multiple creation requests together
2. **Async Exports** - Export after creating all objects
3. **WebSocket** - Use WebSocket for real-time updates
4. **Logging** - Adjust log level in `.env` for performance

---

## Security Considerations

⚠️ **Local Use Only**

This bridge is designed for **local development**. For production:

- Add authentication
- Validate all inputs
- Use HTTPS/WSS
- Implement rate limiting
- Run behind a proxy

---

## Python Alternative

If you prefer Python, here's a minimal Flask version:

```python
from flask import Flask, request, jsonify
from flask_socketio import SocketIO
import uuid

app = Flask(__name__)
socketio = SocketIO(app)
scene = {"objects": []}

@app.route('/api/create_object', methods=['POST'])
def create_object():
    data = request.json
    obj = {
        "id": str(uuid.uuid4()),
        "type": data.get("type"),
        "name": data.get("name"),
        "position": data.get("position", {})
    }
    scene["objects"].append(obj)
    socketio.emit('object_created', obj)
    return jsonify({"success": True, "data": obj})

if __name__ == '__main__':
    socketio.run(app, port=3000, debug=True)
```

---

## Contributing

To extend the bridge:

1. Add new object types in `scene-manager.js`
2. Add new MCP tools in `mcp-tools.js`
3. Add REST endpoints in `server.js`
4. Add tests in `test-client.js`

---

## License

MIT

---

## Support

For issues or questions:

1. Check logs: `./logs/spline-mcp-bridge.log`
2. Run tests: `npm test`
3. Check status: `curl http://localhost:3000/api/status`

---

## Roadmap

- [ ] Texture mapping support
- [ ] Animation keyframes
- [ ] Sound/audio integration
- [ ] Physics simulation
- [ ] Particle effects
- [ ] Advanced material nodes
- [ ] Multi-scene management
- [ ] Collaborative editing

---

**Created with ❤️ for Claude and Spline lovers**
