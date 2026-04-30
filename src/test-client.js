import axios from 'axios';

/**
 * Test Client
 * Demonstrates how to interact with the Spline MCP Bridge
 * 
 * Run with: node src/test-client.js
 */

const API_URL = 'http://localhost:3000';

// Color codes for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  blue: '\x1b[34m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
};

/**
 * Print section header
 */
function header(text) {
  console.log(`\n${colors.cyan}${'='.repeat(60)}${colors.reset}`);
  console.log(`${colors.bright}${text}${colors.reset}`);
  console.log(`${colors.cyan}${'='.repeat(60)}${colors.reset}\n`);
}

/**
 * Print success message
 */
function success(text) {
  console.log(`${colors.green}✓ ${text}${colors.reset}`);
}

/**
 * Print error message
 */
function error(text) {
  console.log(`${colors.yellow}✗ ${text}${colors.reset}`);
}

/**
 * Test health endpoint
 */
async function testHealth() {
  header('Testing Health Check');
  try {
    const response = await axios.get(`${API_URL}/health`);
    success(`Server is running`);
    console.log(JSON.stringify(response.data, null, 2));
  } catch (err) {
    error(`Server is not running on ${API_URL}`);
    console.log(`Make sure to run: npm start`);
    process.exit(1);
  }
}

/**
 * Test creating objects
 */
async function testCreateObjects() {
  header('Testing Object Creation');

  const objects = [
    { type: 'cube', name: 'MainCube', position: { x: 0, y: 0, z: 0 } },
    {
      type: 'sphere',
      name: 'FloatingSphere',
      position: { x: 3, y: 2, z: -2 },
    },
    {
      type: 'cylinder',
      name: 'Tree_1',
      position: { x: -2, y: 0, z: 1 },
      scale: { x: 0.5, y: 2, z: 0.5 },
    },
    {
      type: 'plane',
      name: 'Ground',
      position: { x: 0, y: -2, z: 0 },
      scale: { x: 5, y: 1, z: 5 },
    },
  ];

  for (const obj of objects) {
    try {
      const response = await axios.post(`${API_URL}/api/create_object`, obj);
      success(`Created ${obj.type}: ${response.data.data.name}`);
      console.log(`  ID: ${response.data.data.id}`);
    } catch (err) {
      error(`Failed to create ${obj.type}`);
      console.log(err.response?.data || err.message);
    }
  }
}

/**
 * Test getting scene
 */
async function testGetScene() {
  header('Getting Scene Data');
  try {
    const response = await axios.get(`${API_URL}/api/scene`);
    success(`Retrieved scene with ${response.data.data.objects.length} objects`);

    // Store object IDs for next tests
    const objectId = response.data.data.objects[0]?.id;
    if (objectId) {
      console.log(`\nFirst object ID: ${objectId}`);
    }

    // Print scene structure
    console.log('\nScene objects:');
    response.data.data.objects.forEach((obj) => {
      console.log(
        `  • ${obj.name} (${obj.type}): ${JSON.stringify(obj.position)}`
      );
    });

    return response.data.data.objects;
  } catch (err) {
    error('Failed to get scene');
    console.log(err.response?.data || err.message);
    return [];
  }
}

/**
 * Test transforming objects
 */
async function testTransformObjects(objects) {
  header('Testing Object Transformation');

  if (!objects || objects.length === 0) {
    error('No objects to transform');
    return;
  }

  const objectId = objects[0].id;

  try {
    const response = await axios.post(`${API_URL}/api/transform_object`, {
      objectId,
      position: { x: 1, y: 1, z: 1 },
      rotation: { x: 0.5, y: 0.5, z: 0 },
      scale: { x: 1.5, y: 1.5, z: 1.5 },
    });

    success('Object transformed');
    console.log(`  Position: ${JSON.stringify(response.data.data.position)}`);
    console.log(`  Rotation: ${JSON.stringify(response.data.data.rotation)}`);
    console.log(`  Scale: ${JSON.stringify(response.data.data.scale)}`);
  } catch (err) {
    error('Failed to transform object');
    console.log(err.response?.data || err.message);
  }
}

/**
 * Test applying materials
 */
async function testApplyMaterials(objects) {
  header('Testing Material Application');

  if (!objects || objects.length === 0) {
    error('No objects to apply materials to');
    return;
  }

  const materials = [
    { objectId: objects[0].id, material: { color: '#FF0000', roughness: 0.3 } }, // Red
    { objectId: objects[1]?.id, material: { color: '#00FF00', metallic: 1 } }, // Green
  ];

  for (const { objectId, material } of materials) {
    if (!objectId) continue;

    try {
      const response = await axios.post(`${API_URL}/api/apply_material`, {
        objectId,
        material,
      });

      success(`Applied material to ${response.data.data.name}`);
      console.log(`  Color: ${response.data.data.material.color}`);
      console.log(`  Roughness: ${response.data.data.material.roughness}`);
    } catch (err) {
      error('Failed to apply material');
      console.log(err.response?.data || err.message);
    }
  }
}

/**
 * Test exporting scene
 */
async function testExportScene() {
  header('Testing Scene Export');

  try {
    const response = await axios.post(`${API_URL}/api/export_scene`, {
      filename: 'test_scene',
      format: 'glb',
    });

    success('Scene exported');
    console.log(`  Filename: ${response.data.data.filename}`);
    console.log(`  Path: ${response.data.data.path}`);
  } catch (err) {
    error('Failed to export scene');
    console.log(err.response?.data || err.message);
  }
}

/**
 * Test status endpoint
 */
async function testStatus() {
  header('Getting Status');
  try {
    const response = await axios.get(`${API_URL}/api/status`);
    success('Status retrieved');
    console.log(JSON.stringify(response.data, null, 2));
  } catch (err) {
    error('Failed to get status');
    console.log(err.response?.data || err.message);
  }
}

/**
 * Interactive floating island example
 */
async function testFloatingIsland() {
  header('Creating Floating Island Scene');

  try {
    // Create island base
    console.log('Creating island base...');
    const baseResp = await axios.post(`${API_URL}/api/create_object`, {
      type: 'plane',
      name: 'FloatingIslandBase',
      position: { x: 0, y: 0, z: 0 },
      scale: { x: 3, y: 1, z: 3 },
    });
    const baseId = baseResp.data.data.id;
    success('Island base created');

    // Apply earth color
    await axios.post(`${API_URL}/api/apply_material`, {
      objectId: baseId,
      material: { color: '#8B6F47', roughness: 0.7 },
    });
    success('Applied earth color to base');

    // Create trees
    for (let i = 0; i < 3; i++) {
      const x = i * 2 - 2;
      const treeResp = await axios.post(`${API_URL}/api/create_object`, {
        type: 'cylinder',
        name: `Tree_${i + 1}`,
        position: { x, y: 1, z: 0 },
        scale: { x: 0.3, y: 1.5, z: 0.3 },
      });

      // Apply green color
      await axios.post(`${API_URL}/api/apply_material`, {
        objectId: treeResp.data.data.id,
        material: { color: '#228B22' },
      });
      success(`Created tree ${i + 1}`);
    }

    // Create floating crystals
    for (let i = 0; i < 2; i++) {
      const crystalResp = await axios.post(`${API_URL}/api/create_object`, {
        type: 'cone',
        name: `Crystal_${i + 1}`,
        position: { x: -1 + i * 2, y: 2.5, z: -1 },
        scale: { x: 0.4, y: 0.8, z: 0.4 },
      });

      // Apply crystal color
      await axios.post(`${API_URL}/api/apply_material`, {
        objectId: crystalResp.data.data.id,
        material: { color: '#FF1493', metallic: 0.8, roughness: 0.1 },
      });
      success(`Created crystal ${i + 1}`);
    }

    console.log(colors.green + '\n✓ Floating island scene created!' + colors.reset);
  } catch (err) {
    error('Failed to create floating island');
    console.log(err.response?.data || err.message);
  }
}

/**
 * Run all tests
 */
async function runAllTests() {
  try {
    await testHealth();
    await testCreateObjects();
    const objects = await testGetScene();
    await testTransformObjects(objects);
    await testApplyMaterials(objects);
    await testExportScene();
    await testStatus();

    console.log('\n');
    header('Summary');
    console.log(`${colors.green}✓ Basic tests completed successfully!${colors.reset}\n`);
  } catch (err) {
    console.error('Test suite error:', err.message);
  }
}

/**
 * Main
 */
async function main() {
  console.log(
    `${colors.bright}${colors.blue}Spline MCP Bridge - Test Client${colors.reset}`
  );
  console.log(`API: ${API_URL}\n`);

  const args = process.argv.slice(2);
  const command = args[0] || 'full';

  switch (command) {
    case 'health':
      await testHealth();
      break;
    case 'create':
      await testHealth();
      await testCreateObjects();
      break;
    case 'scene':
      await testGetScene();
      break;
    case 'island':
      await testHealth();
      await testFloatingIsland();
      break;
    case 'full':
      await runAllTests();
      break;
    default:
      console.log('Usage: node src/test-client.js [command]');
      console.log('Commands:');
      console.log('  health   - Test health endpoint');
      console.log('  create   - Test object creation');
      console.log('  scene    - Get scene data');
      console.log('  island   - Create floating island example');
      console.log('  full     - Run all tests (default)');
  }
}

main().catch(console.error);
