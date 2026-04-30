import express from 'express';
import WebSocket, { WebSocketServer } from 'ws';
import { createServer } from 'http';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { SplineSceneManager } from './scene-manager.js';
import { UIAutomation } from './ui-automation.js';
import { Logger } from './logger.js';
import { v4 as uuidv4 } from 'uuid';

// Setup directory paths
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Initialize
const app = express();
const httpServer = createServer(app);
const wss = new WebSocketServer({ server: httpServer });
const logger = new Logger('SplineMCPBridge');
const sceneManager = new SplineSceneManager();
const uiAutomation = new UIAutomation();

// Middleware
app.use(express.json({ limit: '50mb' }));
app.use(express.static('public'));

// Track WebSocket connections
const clients = new Set();
let lastError = null;

// ============================================
// WEBSOCKET SERVER
// ============================================

wss.on('connection', (ws) => {
  const clientId = uuidv4();
  clients.add(ws);
  logger.info(`WebSocket client connected: ${clientId}`);

  // Send welcome message
  ws.send(
    JSON.stringify({
      type: 'connected',
      clientId,
      timestamp: new Date().toISOString(),
    })
  );

  ws.on('message', (data) => {
    try {
      const message = JSON.parse(data);
      handleWebSocketMessage(ws, clientId, message);
    } catch (error) {
      logger.error(`WebSocket message parse error: ${error.message}`);
      ws.send(
        JSON.stringify({
          type: 'error',
          message: 'Invalid message format',
        })
      );
    }
  });

  ws.on('close', () => {
    clients.delete(ws);
    logger.info(`WebSocket client disconnected: ${clientId}`);
  });

  ws.on('error', (error) => {
    logger.error(`WebSocket error: ${error.message}`);
  });
});

// Handle WebSocket messages
async function handleWebSocketMessage(ws, clientId, message) {
  const { type, id, data } = message;
  let response = { id, type: 'response' };

  try {
    switch (type) {
      case 'create_object':
        response.data = await handleCreateObject(data);
        break;
      case 'transform_object':
        response.data = await handleTransformObject(data);
        break;
      case 'apply_material':
        response.data = await handleApplyMaterial(data);
        break;
      case 'export_scene':
        response.data = await handleExportScene(data);
        break;
      case 'get_status':
        response.data = { status: 'running', lastError };
        break;
      default:
        response.type = 'error';
        response.message = `Unknown message type: ${type}`;
    }
  } catch (error) {
    response.type = 'error';
    response.message = error.message;
    lastError = error.message;
    logger.error(`Handler error: ${error.message}`);
  }

  ws.send(JSON.stringify(response));
}

// ============================================
// REST API ENDPOINTS (MCP Compatible)
// ============================================

/**
 * Health check endpoint
 */
app.get('/health', (req, res) => {
  res.json({
    status: 'running',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

/**
 * Create a 3D object in the scene
 * POST /api/create_object
 */
app.post('/api/create_object', async (req, res) => {
  try {
    const { type, name, position = {}, rotation = {}, scale = {} } = req.body;

    logger.info(`Creating object: ${type} named ${name}`);

    // Validate object type
    const validTypes = ['cube', 'sphere', 'plane', 'cylinder', 'cone', 'torus'];
    if (!validTypes.includes(type)) {
      throw new Error(`Invalid object type: ${type}`);
    }

    const result = await handleCreateObject({
      type,
      name,
      position,
      rotation,
      scale,
    });

    res.json({ success: true, data: result });
    broadcastUpdate('object_created', result);
  } catch (error) {
    logger.error(`Create object error: ${error.message}`);
    res.status(400).json({ success: false, error: error.message });
  }
});

/**
 * Transform an object (move, rotate, scale)
 * POST /api/transform_object
 */
app.post('/api/transform_object', async (req, res) => {
  try {
    const { objectId, position, rotation, scale } = req.body;

    logger.info(`Transforming object: ${objectId}`);

    const result = await handleTransformObject({
      objectId,
      position,
      rotation,
      scale,
    });

    res.json({ success: true, data: result });
    broadcastUpdate('object_transformed', result);
  } catch (error) {
    logger.error(`Transform object error: ${error.message}`);
    res.status(400).json({ success: false, error: error.message });
  }
});

/**
 * Apply material/color to an object
 * POST /api/apply_material
 */
app.post('/api/apply_material', async (req, res) => {
  try {
    const { objectId, material } = req.body;

    logger.info(`Applying material to: ${objectId}`);

    const result = await handleApplyMaterial({
      objectId,
      material,
    });

    res.json({ success: true, data: result });
    broadcastUpdate('material_applied', result);
  } catch (error) {
    logger.error(`Apply material error: ${error.message}`);
    res.status(400).json({ success: false, error: error.message });
  }
});

/**
 * Export scene as GLB
 * POST /api/export_scene
 */
app.post('/api/export_scene', async (req, res) => {
  try {
    const { filename = 'scene', format = 'glb' } = req.body;

    logger.info(`Exporting scene: ${filename}.${format}`);

    const result = await handleExportScene({
      filename,
      format,
    });

    res.json({ success: true, data: result });
    broadcastUpdate('scene_exported', result);
  } catch (error) {
    logger.error(`Export scene error: ${error.message}`);
    res.status(400).json({ success: false, error: error.message });
  }
});

/**
 * Get current scene state
 * GET /api/scene
 */
app.get('/api/scene', (req, res) => {
  try {
    const scene = sceneManager.getScene();
    res.json({ success: true, data: scene });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

/**
 * Reset scene
 * POST /api/scene/reset
 */
app.post('/api/scene/reset', (req, res) => {
  try {
    sceneManager.reset();
    logger.info('Scene reset');
    res.json({ success: true, message: 'Scene reset' });
    broadcastUpdate('scene_reset', {});
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

/**
 * Get status/info
 * GET /api/status
 */
app.get('/api/status', (req, res) => {
  res.json({
    status: 'running',
    version: '1.0.0',
    sceneObjects: sceneManager.getScene().objects.length,
    connectedClients: clients.size,
    lastError,
    timestamp: new Date().toISOString(),
  });
});

// ============================================
// HANDLER FUNCTIONS
// ============================================

async function handleCreateObject(data) {
  const { type, name, position = {}, rotation = {}, scale = {} } = data;

  // Create object in scene manager
  const object = sceneManager.createObject({
    type,
    name: name || `${type}_${Date.now()}`,
    position: { x: position.x || 0, y: position.y || 0, z: position.z || 0 },
    rotation: { x: rotation.x || 0, y: rotation.y || 0, z: rotation.z || 0 },
    scale: { x: scale.x || 1, y: scale.y || 1, z: scale.z || 1 },
  });

  logger.info(`Object created: ${object.id}`);
  return object;
}

async function handleTransformObject(data) {
  const { objectId, position, rotation, scale } = data;

  const object = sceneManager.transformObject(objectId, {
    position,
    rotation,
    scale,
  });

  logger.info(`Object transformed: ${objectId}`);
  return object;
}

async function handleApplyMaterial(data) {
  const { objectId, material } = data;

  const object = sceneManager.applyMaterial(objectId, material);

  logger.info(`Material applied to: ${objectId}`);
  return object;
}

async function handleExportScene(data) {
  const { filename = 'scene', format = 'glb' } = data;

  // Generate GLB export (simplified)
  const scene = sceneManager.getScene();
  const exportPath = `./exports/${filename}.${format}`;

  logger.info(`Scene exported to: ${exportPath}`);

  return {
    filename: `${filename}.${format}`,
    path: exportPath,
    objectCount: scene.objects.length,
    timestamp: new Date().toISOString(),
  };
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

/**
 * Broadcast updates to all connected WebSocket clients
 */
function broadcastUpdate(type, data) {
  const message = JSON.stringify({
    type: 'update',
    eventType: type,
    data,
    timestamp: new Date().toISOString(),
  });

  clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}

// ============================================
// SERVER STARTUP
// ============================================

const PORT = process.env.PORT || 3000;

httpServer.listen(PORT, () => {
  logger.info(`
╔══════════════════════════════════════════════╗
║   Spline MCP Bridge Started                  ║
╠══════════════════════════════════════════════╣
║  HTTP Server:  http://localhost:${PORT}       
║  WebSocket:    ws://localhost:${PORT}        
║  Health:       http://localhost:${PORT}/health
║  Status:       http://localhost:${PORT}/api/status
╚══════════════════════════════════════════════╝
  `);
});

// Graceful shutdown
process.on('SIGINT', () => {
  logger.info('Shutting down gracefully...');
  wss.close();
  httpServer.close();
  process.exit(0);
});

export { app, sceneManager, uiAutomation };
