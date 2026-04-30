/**
 * MCP Tool Definitions
 * These define the tools that Claude can use to interact with Spline Desktop via this bridge
 */

export const MCP_TOOLS = [
  {
    name: 'create_object',
    description: 'Create a 3D object in the Spline scene',
    inputSchema: {
      type: 'object',
      properties: {
        type: {
          type: 'string',
          enum: ['cube', 'sphere', 'plane', 'cylinder', 'cone', 'torus'],
          description: 'The type of 3D object to create',
        },
        name: {
          type: 'string',
          description: 'Name for the object',
        },
        position: {
          type: 'object',
          properties: {
            x: { type: 'number' },
            y: { type: 'number' },
            z: { type: 'number' },
          },
          description: 'Position in 3D space (x, y, z coordinates)',
        },
        rotation: {
          type: 'object',
          properties: {
            x: { type: 'number' },
            y: { type: 'number' },
            z: { type: 'number' },
          },
          description: 'Rotation in radians (x, y, z axes)',
        },
        scale: {
          type: 'object',
          properties: {
            x: { type: 'number' },
            y: { type: 'number' },
            z: { type: 'number' },
          },
          description: 'Scale factor for each axis',
        },
      },
      required: ['type', 'name'],
    },
  },

  {
    name: 'transform_object',
    description: 'Move, rotate, or scale an existing object in the scene',
    inputSchema: {
      type: 'object',
      properties: {
        objectId: {
          type: 'string',
          description: 'The ID of the object to transform',
        },
        position: {
          type: 'object',
          properties: {
            x: { type: 'number' },
            y: { type: 'number' },
            z: { type: 'number' },
          },
          description: 'New position (optional)',
        },
        rotation: {
          type: 'object',
          properties: {
            x: { type: 'number' },
            y: { type: 'number' },
            z: { type: 'number' },
          },
          description: 'New rotation in radians (optional)',
        },
        scale: {
          type: 'object',
          properties: {
            x: { type: 'number' },
            y: { type: 'number' },
            z: { type: 'number' },
          },
          description: 'New scale factor (optional)',
        },
      },
      required: ['objectId'],
    },
  },

  {
    name: 'apply_material',
    description: 'Apply a material (color, texture properties) to an object',
    inputSchema: {
      type: 'object',
      properties: {
        objectId: {
          type: 'string',
          description: 'The ID of the object to apply material to',
        },
        material: {
          type: 'object',
          properties: {
            color: {
              type: 'string',
              description: 'Hex color code (e.g., #FF0000 for red)',
            },
            roughness: {
              type: 'number',
              description: 'Roughness value (0.0 to 1.0)',
            },
            metallic: {
              type: 'number',
              description: 'Metallic value (0.0 to 1.0)',
            },
            emissive: {
              type: 'string',
              description: 'Emissive color (hex code)',
            },
            opacity: {
              type: 'number',
              description: 'Opacity value (0.0 to 1.0)',
            },
          },
          description: 'Material properties to apply',
        },
      },
      required: ['objectId', 'material'],
    },
  },

  {
    name: 'export_scene',
    description: 'Export the current scene as GLB or JSON format',
    inputSchema: {
      type: 'object',
      properties: {
        filename: {
          type: 'string',
          description: 'Filename for the export (without extension)',
        },
        format: {
          type: 'string',
          enum: ['glb', 'json'],
          description: 'Export format',
        },
      },
      required: [],
    },
  },

  {
    name: 'get_scene',
    description: 'Get the current scene state with all objects',
    inputSchema: {
      type: 'object',
      properties: {},
      required: [],
    },
  },

  {
    name: 'delete_object',
    description: 'Delete an object from the scene',
    inputSchema: {
      type: 'object',
      properties: {
        objectId: {
          type: 'string',
          description: 'The ID of the object to delete',
        },
      },
      required: ['objectId'],
    },
  },
];

/**
 * Tool implementation handlers
 * These would be called when Claude uses the tools
 */
export const toolHandlers = {
  create_object: async (sceneManager, params) => {
    return sceneManager.createObject(params);
  },

  transform_object: async (sceneManager, params) => {
    return sceneManager.transformObject(params.objectId, {
      position: params.position,
      rotation: params.rotation,
      scale: params.scale,
    });
  },

  apply_material: async (sceneManager, params) => {
    return sceneManager.applyMaterial(params.objectId, params.material);
  },

  export_scene: async (sceneManager, params) => {
    const format = params.format || 'glb';
    if (format === 'json') {
      return sceneManager.exportJSON(params.filename);
    } else {
      return sceneManager.exportGLB(params.filename);
    }
  },

  get_scene: async (sceneManager) => {
    return sceneManager.getScene();
  },

  delete_object: async (sceneManager, params) => {
    return sceneManager.deleteObject(params.objectId);
  },
};
