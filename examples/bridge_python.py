"""
Spline MCP Bridge - Python Version (Flask)
Alternative to Node.js Express version

Installation:
    pip install flask flask-socketio python-socketio python-engineio uuid

Run:
    python bridge_python.py
"""

from flask import Flask, request, jsonify
from flask_socketio import SocketIO, emit, join_room, leave_room
import uuid
import json
import os
from datetime import datetime
from pathlib import Path
from typing import Dict, List, Optional
from dataclasses import dataclass, asdict


# ============================================
# DATA MODELS
# ============================================


@dataclass
class Vector3:
    x: float = 0.0
    y: float = 0.0
    z: float = 0.0


@dataclass
class Material:
    color: str = "#ffffff"
    roughness: float = 0.5
    metallic: float = 0.0
    emissive: str = "#000000"
    opacity: float = 1.0


@dataclass
class SceneObject:
    id: str
    type: str  # cube, sphere, plane, cylinder, cone, torus
    name: str
    position: Vector3
    rotation: Vector3
    scale: Vector3
    material: Material
    visible: bool = True
    castShadow: bool = True
    receiveShadow: bool = True
    created: str = None

    def __post_init__(self):
        if self.created is None:
            self.created = datetime.now().isoformat()

    def to_dict(self):
        return {
            "id": self.id,
            "type": self.type,
            "name": self.name,
            "position": asdict(self.position),
            "rotation": asdict(self.rotation),
            "scale": asdict(self.scale),
            "material": asdict(self.material),
            "visible": self.visible,
            "castShadow": self.castShadow,
            "receiveShadow": self.receiveShadow,
            "created": self.created,
        }


# ============================================
# SCENE MANAGER
# ============================================


class SceneManager:
    def __init__(self):
        self.objects: Dict[str, SceneObject] = {}
        self.metadata = {
            "created": datetime.now().isoformat(),
            "modified": datetime.now().isoformat(),
            "version": "1.0.0",
        }
        self.ensure_export_dir()

    def ensure_export_dir(self):
        Path("./exports").mkdir(exist_ok=True)

    def create_object(
        self,
        obj_type: str,
        name: str,
        position: Dict = None,
        rotation: Dict = None,
        scale: Dict = None,
    ) -> SceneObject:
        """Create a new 3D object"""

        valid_types = ["cube", "sphere", "plane", "cylinder", "cone", "torus"]
        if obj_type not in valid_types:
            raise ValueError(f"Invalid object type: {obj_type}")

        position = position or {}
        rotation = rotation or {}
        scale = scale or {}

        obj = SceneObject(
            id=str(uuid.uuid4()),
            type=obj_type,
            name=name,
            position=Vector3(
                position.get("x", 0), position.get("y", 0), position.get("z", 0)
            ),
            rotation=Vector3(
                rotation.get("x", 0), rotation.get("y", 0), rotation.get("z", 0)
            ),
            scale=Vector3(
                scale.get("x", 1), scale.get("y", 1), scale.get("z", 1)
            ),
            material=Material(),
        )

        self.objects[obj.id] = obj
        self.update_metadata()
        return obj

    def transform_object(
        self, obj_id: str, position: Dict = None, rotation: Dict = None, scale: Dict = None
    ) -> SceneObject:
        """Transform an object"""
        if obj_id not in self.objects:
            raise ValueError(f"Object not found: {obj_id}")

        obj = self.objects[obj_id]

        if position:
            obj.position.x = position.get("x", obj.position.x)
            obj.position.y = position.get("y", obj.position.y)
            obj.position.z = position.get("z", obj.position.z)

        if rotation:
            obj.rotation.x = rotation.get("x", obj.rotation.x)
            obj.rotation.y = rotation.get("y", obj.rotation.y)
            obj.rotation.z = rotation.get("z", obj.rotation.z)

        if scale:
            obj.scale.x = scale.get("x", obj.scale.x)
            obj.scale.y = scale.get("y", obj.scale.y)
            obj.scale.z = scale.get("z", obj.scale.z)

        self.update_metadata()
        return obj

    def apply_material(self, obj_id: str, material_data: Dict) -> SceneObject:
        """Apply material to an object"""
        if obj_id not in self.objects:
            raise ValueError(f"Object not found: {obj_id}")

        obj = self.objects[obj_id]
        mat = obj.material

        mat.color = material_data.get("color", mat.color)
        mat.roughness = material_data.get("roughness", mat.roughness)
        mat.metallic = material_data.get("metallic", mat.metallic)
        mat.emissive = material_data.get("emissive", mat.emissive)
        mat.opacity = material_data.get("opacity", mat.opacity)

        self.update_metadata()
        return obj

    def delete_object(self, obj_id: str) -> bool:
        """Delete an object"""
        if obj_id not in self.objects:
            raise ValueError(f"Object not found: {obj_id}")
        del self.objects[obj_id]
        self.update_metadata()
        return True

    def get_scene(self) -> Dict:
        """Get current scene"""
        return {
            "objects": [obj.to_dict() for obj in self.objects.values()],
            "metadata": self.metadata,
        }

    def reset(self):
        """Reset scene"""
        self.objects.clear()
        self.update_metadata()

    def update_metadata(self):
        """Update modification timestamp"""
        self.metadata["modified"] = datetime.now().isoformat()

    def export_json(self, filename: str = "scene") -> Dict:
        """Export scene as JSON"""
        filepath = f"./exports/{filename}.json"
        with open(filepath, "w") as f:
            json.dump(self.get_scene(), f, indent=2)
        return {"filepath": filepath, "filename": f"{filename}.json"}

    def export_glb(self, filename: str = "scene") -> Dict:
        """Export scene metadata (GLB would require three.js)"""
        filepath = f"./exports/{filename}.glb"
        metadata_path = f"./exports/{filename}_metadata.json"

        with open(metadata_path, "w") as f:
            json.dump(self.get_scene(), f, indent=2)

        return {"filepath": filepath, "filename": f"{filename}.glb"}

    def get_stats(self) -> Dict:
        """Get scene statistics"""
        type_stats = {}
        for obj in self.objects.values():
            type_stats[obj.type] = type_stats.get(obj.type, 0) + 1

        return {
            "totalObjects": len(self.objects),
            "objectsByType": type_stats,
            "sceneSize": len(json.dumps(self.get_scene())),
        }


# ============================================
# FLASK APPLICATION
# ============================================


app = Flask(__name__)
app.config["SECRET_KEY"] = "spline-mcp-bridge"
socketio = SocketIO(app, cors_allowed_origins="*")

scene_manager = SceneManager()
connected_clients = set()
last_error = None


# ============================================
# WEBSOCKET EVENTS
# ============================================


@socketio.on("connect")
def handle_connect():
    """Handle WebSocket connection"""
    client_id = str(uuid.uuid4())
    connected_clients.add(client_id)
    print(f"[WebSocket] Client connected: {client_id}")
    emit(
        "connected",
        {
            "clientId": client_id,
            "timestamp": datetime.now().isoformat(),
        },
    )


@socketio.on("disconnect")
def handle_disconnect():
    """Handle WebSocket disconnection"""
    print("[WebSocket] Client disconnected")


@socketio.on("create_object")
def on_create_object(data):
    """Handle object creation via WebSocket"""
    try:
        obj = scene_manager.create_object(
            obj_type=data.get("type"),
            name=data.get("name"),
            position=data.get("position"),
            rotation=data.get("rotation"),
            scale=data.get("scale"),
        )
        socketio.emit("object_created", obj.to_dict())
    except Exception as e:
        socketio.emit("error", {"message": str(e)})


@socketio.on("transform_object")
def on_transform_object(data):
    """Handle object transformation via WebSocket"""
    try:
        obj = scene_manager.transform_object(
            data.get("objectId"),
            position=data.get("position"),
            rotation=data.get("rotation"),
            scale=data.get("scale"),
        )
        socketio.emit("object_transformed", obj.to_dict())
    except Exception as e:
        socketio.emit("error", {"message": str(e)})


# ============================================
# REST API ENDPOINTS
# ============================================


@app.route("/health", methods=["GET"])
def health():
    """Health check"""
    return jsonify(
        {
            "status": "running",
            "version": "1.0.0-python",
            "timestamp": datetime.now().isoformat(),
        }
    )


@app.route("/api/create_object", methods=["POST"])
def create_object():
    """Create object endpoint"""
    try:
        data = request.json
        obj = scene_manager.create_object(
            obj_type=data.get("type"),
            name=data.get("name"),
            position=data.get("position"),
            rotation=data.get("rotation"),
            scale=data.get("scale"),
        )
        socketio.emit("update", {"type": "object_created", "data": obj.to_dict()})
        return jsonify({"success": True, "data": obj.to_dict()})
    except Exception as e:
        global last_error
        last_error = str(e)
        return jsonify({"success": False, "error": str(e)}), 400


@app.route("/api/transform_object", methods=["POST"])
def transform_object():
    """Transform object endpoint"""
    try:
        data = request.json
        obj = scene_manager.transform_object(
            obj_id=data.get("objectId"),
            position=data.get("position"),
            rotation=data.get("rotation"),
            scale=data.get("scale"),
        )
        socketio.emit("update", {"type": "object_transformed", "data": obj.to_dict()})
        return jsonify({"success": True, "data": obj.to_dict()})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 400


@app.route("/api/apply_material", methods=["POST"])
def apply_material():
    """Apply material endpoint"""
    try:
        data = request.json
        obj = scene_manager.apply_material(
            obj_id=data.get("objectId"),
            material_data=data.get("material"),
        )
        socketio.emit("update", {"type": "material_applied", "data": obj.to_dict()})
        return jsonify({"success": True, "data": obj.to_dict()})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 400


@app.route("/api/export_scene", methods=["POST"])
def export_scene():
    """Export scene endpoint"""
    try:
        data = request.json
        filename = data.get("filename", "scene")
        format_type = data.get("format", "glb")

        if format_type == "json":
            result = scene_manager.export_json(filename)
        else:
            result = scene_manager.export_glb(filename)

        return jsonify({"success": True, "data": result})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 400


@app.route("/api/scene", methods=["GET"])
def get_scene():
    """Get scene endpoint"""
    return jsonify({"success": True, "data": scene_manager.get_scene()})


@app.route("/api/scene/reset", methods=["POST"])
def reset_scene():
    """Reset scene endpoint"""
    scene_manager.reset()
    socketio.emit("update", {"type": "scene_reset", "data": {}})
    return jsonify({"success": True, "message": "Scene reset"})


@app.route("/api/status", methods=["GET"])
def get_status():
    """Get status endpoint"""
    return jsonify(
        {
            "status": "running",
            "version": "1.0.0-python",
            "sceneObjects": len(scene_manager.objects),
            "connectedClients": len(connected_clients),
            "lastError": last_error,
            "timestamp": datetime.now().isoformat(),
            "stats": scene_manager.get_stats(),
        }
    )


# ============================================
# MAIN
# ============================================


if __name__ == "__main__":
    print("\n" + "=" * 50)
    print("   Spline MCP Bridge (Python Version)")
    print("=" * 50)
    print(f"  Server: http://localhost:5000")
    print(f"  WebSocket: ws://localhost:5000")
    print(f"  Health: http://localhost:5000/health")
    print("=" * 50 + "\n")

    socketio.run(app, host="localhost", port=5000, debug=True)
