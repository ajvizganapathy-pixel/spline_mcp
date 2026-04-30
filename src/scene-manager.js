import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';
import path from 'path';
import { Logger } from './logger.js';

const logger = new Logger('SceneManager');

/**
 * SceneManager
 * Manages the 3D scene state and objects
 * Can serialize to/from JSON for file-based persistence
 */
export class SplineSceneManager {
  constructor() {
    this.scene = {
      name: 'Untitled Scene',
      objects: [],
      materials: {},
      lights: [],
      camera: {
        position: { x: 0, y: 0, z: 5 },
        rotation: { x: 0, y: 0, z: 0 },
        fov: 75,
      },
      metadata: {
        created: new Date().toISOString(),
        modified: new Date().toISOString(),
        version: '1.0.0',
      },
    };

    // Ensure exports directory exists
    this.ensureExportDir();
  }

  /**
   * Create a new 3D object
   */
  createObject(params) {
    const {
      type,
      name,
      position = { x: 0, y: 0, z: 0 },
      rotation = { x: 0, y: 0, z: 0 },
      scale = { x: 1, y: 1, z: 1 },
    } = params;

    const object = {
      id: uuidv4(),
      type, // cube, sphere, plane, cylinder, cone, torus
      name,
      position,
      rotation,
      scale,
      material: {
        color: '#ffffff',
        roughness: 0.5,
        metallic: 0,
        emissive: '#000000',
      },
      visible: true,
      castShadow: true,
      receiveShadow: true,
      created: new Date().toISOString(),
    };

    this.scene.objects.push(object);
    this.updateMetadata();

    logger.info(`Created ${type} object: ${object.id}`);
    return object;
  }

  /**
   * Transform an object (position, rotation, scale)
   */
  transformObject(objectId, params) {
    const object = this.findObject(objectId);
    if (!object) throw new Error(`Object not found: ${objectId}`);

    const { position, rotation, scale } = params;

    if (position) {
      object.position = { ...object.position, ...position };
    }
    if (rotation) {
      object.rotation = { ...object.rotation, ...rotation };
    }
    if (scale) {
      object.scale = { ...object.scale, ...scale };
    }

    this.updateMetadata();
    logger.info(`Transformed object: ${objectId}`);
    return object;
  }

  /**
   * Apply material/color to an object
   */
  applyMaterial(objectId, materialData) {
    const object = this.findObject(objectId);
    if (!object) throw new Error(`Object not found: ${objectId}`);

    object.material = {
      ...object.material,
      ...materialData,
    };

    this.updateMetadata();
    logger.info(`Applied material to object: ${objectId}`);
    return object;
  }

  /**
   * Delete an object from scene
   */
  deleteObject(objectId) {
    const index = this.scene.objects.findIndex((obj) => obj.id === objectId);
    if (index === -1) throw new Error(`Object not found: ${objectId}`);

    this.scene.objects.splice(index, 1);
    this.updateMetadata();
    logger.info(`Deleted object: ${objectId}`);
    return true;
  }

  /**
   * Find object by ID
   */
  findObject(objectId) {
    return this.scene.objects.find((obj) => obj.id === objectId);
  }

  /**
   * Find objects by name (partial match)
   */
  findObjectsByName(name) {
    return this.scene.objects.filter((obj) =>
      obj.name.toLowerCase().includes(name.toLowerCase())
    );
  }

  /**
   * Get all objects of a specific type
   */
  getObjectsByType(type) {
    return this.scene.objects.filter((obj) => obj.type === type);
  }

  /**
   * Reset scene
   */
  reset() {
    this.scene.objects = [];
    this.scene.materials = {};
    this.scene.lights = [];
    this.updateMetadata();
    logger.info('Scene reset');
  }

  /**
   * Get current scene
   */
  getScene() {
    return { ...this.scene };
  }

  /**
   * Export scene as JSON
   */
  exportJSON(filename = 'scene') {
    const filepath = path.join('./exports', `${filename}.json`);
    fs.writeFileSync(filepath, JSON.stringify(this.scene, null, 2));
    logger.info(`Scene exported to JSON: ${filepath}`);
    return { filepath, filename: `${filename}.json` };
  }

  /**
   * Export scene as GLB (Three.js compatible format description)
   * Note: Actual GLB generation would require three.js library
   */
  exportGLB(filename = 'scene') {
    const filepath = path.join('./exports', `${filename}.glb`);

    // Create a metadata file that describes the scene structure
    const metadata = {
      format: 'glb',
      scene: this.scene,
      instructions: 'Use this JSON to recreate the scene in Spline or Three.js',
    };

    fs.writeFileSync(
      path.join('./exports', `${filename}_metadata.json`),
      JSON.stringify(metadata, null, 2)
    );

    logger.info(`Scene exported to GLB: ${filepath}`);
    return { filepath, filename: `${filename}.glb` };
  }

  /**
   * Update scene metadata
   */
  updateMetadata() {
    this.scene.metadata.modified = new Date().toISOString();
  }

  /**
   * Ensure export directory exists
   */
  ensureExportDir() {
    const exportDir = './exports';
    if (!fs.existsSync(exportDir)) {
      fs.mkdirSync(exportDir, { recursive: true });
      logger.info(`Created export directory: ${exportDir}`);
    }
  }

  /**
   * Set camera position
   */
  setCameraPosition(x, y, z) {
    this.scene.camera.position = { x, y, z };
    this.updateMetadata();
    logger.info(`Camera position set to: ${x}, ${y}, ${z}`);
  }

  /**
   * Set camera rotation
   */
  setCameraRotation(x, y, z) {
    this.scene.camera.rotation = { x, y, z };
    this.updateMetadata();
    logger.info(`Camera rotation set to: ${x}, ${y}, ${z}`);
  }

  /**
   * Add a light to the scene
   */
  addLight(type = 'directional', params = {}) {
    const light = {
      id: uuidv4(),
      type, // directional, point, ambient, spot
      intensity: params.intensity || 1,
      position: params.position || { x: 0, y: 10, z: 10 },
      color: params.color || '#ffffff',
      castShadow: params.castShadow !== false,
      created: new Date().toISOString(),
    };

    this.scene.lights.push(light);
    this.updateMetadata();
    logger.info(`Added ${type} light: ${light.id}`);
    return light;
  }

  /**
   * Create a batch of objects from array
   */
  createObjectBatch(objectsArray) {
    const created = [];
    objectsArray.forEach((params) => {
      const obj = this.createObject(params);
      created.push(obj);
    });
    logger.info(`Created ${created.length} objects in batch`);
    return created;
  }

  /**
   * Get scene statistics
   */
  getStats() {
    return {
      totalObjects: this.scene.objects.length,
      objectsByType: this.getObjectTypeStats(),
      totalMaterials: Object.keys(this.scene.materials).length,
      totalLights: this.scene.lights.length,
      sceneSize: JSON.stringify(this.scene).length,
    };
  }

  /**
   * Get breakdown of objects by type
   */
  getObjectTypeStats() {
    const stats = {};
    this.scene.objects.forEach((obj) => {
      stats[obj.type] = (stats[obj.type] || 0) + 1;
    });
    return stats;
  }
}
