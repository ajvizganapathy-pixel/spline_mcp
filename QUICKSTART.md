# Quick Start Guide - Spline MCP Bridge

Get up and running in 5 minutes!

## 1️⃣ Installation (2 minutes)

```bash
# Clone the repository
git clone https://github.com/ajvizganapathy-pixel/spline_mcp.git
cd spline_mcp

# Install dependencies
npm install

# (Optional) Enable UI automation
# npm install robotjs
```

## 2️⃣ Start Server (30 seconds)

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

✅ Server running!

## 3️⃣ Test It (1 minute)

**In a new terminal:**

```bash
# Run all tests
npm test

# Or specific tests:
# npm test health    (check server)
# npm test create    (create objects)
# npm test island    (example scene)
```

## 4️⃣ Use with Claude

### Option A: Direct HTTP (Simple)

```javascript
// Call from Claude or any HTTP client
fetch('http://localhost:3000/api/create_object', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    type: 'cube',
    name: 'MyCube',
    position: { x: 0, y: 0, z: 0 }
  })
})
```

### Option B: WebSocket (Real-time)

```javascript
const ws = new WebSocket('ws://localhost:3000');

ws.onopen = () => {
  ws.send(JSON.stringify({
    type: 'create_object',
    id: '1',
    data: {
      type: 'sphere',
      name: 'Ball'
    }
  }));
};

ws.onmessage = (event) => {
  console.log('Response:', JSON.parse(event.data));
};
```

## 5️⃣ Create Your First Scene

**Floating Island Example:**

```bash
node src/test-client.js island
```

Or use curl:

```bash
# Create a cube
curl -X POST http://localhost:3000/api/create_object \
  -H "Content-Type: application/json" \
  -d '{
    "type": "cube",
    "name": "MyBox",
    "position": {"x": 0, "y": 0, "z": 0}
  }'

# Get the ID from response, then apply color:
curl -X POST http://localhost:3000/api/apply_material \
  -H "Content-Type: application/json" \
  -d '{
    "objectId": "YOUR_ID_HERE",
    "material": {"color": "#FF0000"}
  }'

# Export scene
curl -X POST http://localhost:3000/api/export_scene \
  -H "Content-Type: application/json" \
  -d '{"filename": "my_scene", "format": "glb"}'
```

## 📝 Common Patterns

### Create Multiple Objects

```javascript
const objects = [
  { type: 'cube', name: 'Cube1' },
  { type: 'sphere', name: 'Sphere1' },
  { type: 'plane', name: 'Ground' }
];

for (const obj of objects) {
  await fetch('http://localhost:3000/api/create_object', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(obj)
  });
}
```

### Transform Object

```javascript
fetch('http://localhost:3000/api/transform_object', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    objectId: 'UUID_HERE',
    position: { x: 1, y: 2, z: 3 },
    rotation: { x: 0.5, y: 1, z: 0 },
    scale: { x: 1.5, y: 1.5, z: 1.5 }
  })
});
```

### Apply Material

```javascript
fetch('http://localhost:3000/api/apply_material', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    objectId: 'UUID_HERE',
    material: {
      color: '#FF0000',      // Red
      roughness: 0.5,        // Medium rough
      metallic: 0.8,         // Very metallic
      opacity: 1.0           // Fully opaque
    }
  })
});
```

## 🎮 Available Object Types

- `cube` - Box shape
- `sphere` - Round ball
- `plane` - Flat surface
- `cylinder` - Tall column
- `cone` - Pointed cone
- `torus` - Donut shape

## 🎨 Color Guide

```javascript
// Common colors in hex:
const colors = {
  red: '#FF0000',
  green: '#00FF00',
  blue: '#0000FF',
  white: '#FFFFFF',
  black: '#000000',
  yellow: '#FFFF00',
  cyan: '#00FFFF',
  magenta: '#FF00FF',
  orange: '#FFA500',
  purple: '#800080',
  pink: '#FFC0CB',
  brown: '#8B4513'
};
```

## 🔧 Troubleshooting

**Server won't start?**
```bash
# Check if port 3000 is in use
netstat -ano | findstr :3000

# Use different port
PORT=3001 npm start
```

**Tests fail?**
```bash
# Make sure server is running in another terminal
npm start

# Then in new terminal:
npm test
```

**WebSocket not connecting?**
- Check server is running: `curl http://localhost:3000/health`
- Verify WebSocket URL: `ws://localhost:3000`

## 📚 Next Steps

1. Read **README.md** for detailed API reference
2. Check **src/test-client.js** for more examples
3. Explore WebSocket protocol for real-time updates
4. Enable UI automation with `npm install robotjs`
5. Integrate with Claude MCP protocol

## 🐍 Using Python Instead?

```bash
pip install flask flask-socketio python-socketio python-engineio

python examples/bridge_python.py
```

Server will run on `http://localhost:5000`

---

**That's it! You're ready to create 3D scenes with Claude.**

Questions? Check the full README.md for comprehensive documentation.
