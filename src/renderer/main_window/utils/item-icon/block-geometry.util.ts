import { BufferGeometry, Color, Float32BufferAttribute, Matrix4, SRGBColorSpace, Vector3 } from "three";
import { MODEL_SIZE } from "@/renderer/main_window/constants/item-icon.constant";
import { ElementFace, FaceName, ModelElement, Point } from "@/renderer/main_window/interfaces/item-model.interface";

const AXES = { x: new Vector3(1, 0, 0), y: new Vector3(0, 1, 0), z: new Vector3(0, 0, 1) }
const LIGHTS = [new Vector3(0.2, 1, -0.7).normalize(), new Vector3(-0.2, 1, 0.7).normalize()];
const AMBIENT_LIGHT = 0.4;
const DIRECT_LIGHT = 0.6;
const WHITE: Point = [1, 1, 1];

const cornersOf = (face: FaceName, [x1, y1, z1]: Point, [x2, y2, z2]: Point): { corners: Point[]; uv: number[] } => {
	switch (face) {
		case "north": return { corners: [[x2, y2, z1], [x1, y2, z1], [x1, y1, z1], [x2, y1, z1]], uv: [16 - x2, 16 - y2, 16 - x1, 16 - y1] }
		case "south": return { corners: [[x1, y2, z2], [x2, y2, z2], [x2, y1, z2], [x1, y1, z2]], uv: [x1, 16 - y2, x2, 16 - y1] }
		case "west": return { corners: [[x1, y2, z1], [x1, y2, z2], [x1, y1, z2], [x1, y1, z1]], uv: [z1, 16 - y2, z2, 16 - y1] }
		case "east": return { corners: [[x2, y2, z2], [x2, y2, z1], [x2, y1, z1], [x2, y1, z2]], uv: [16 - z2, 16 - y2, 16 - z1, 16 - y1] }
		case "up": return { corners: [[x1, y2, z1], [x2, y2, z1], [x2, y2, z2], [x1, y2, z2]], uv: [x1, z1, x2, z2] }
		case "down": return { corners: [[x1, y1, z2], [x2, y1, z2], [x2, y1, z1], [x1, y1, z1]], uv: [x1, 16 - z2, x2, 16 - z1] }
	}
}

const turned = (corner: Point, rotation: ModelElement["rotation"]) => {
	const point = new Vector3(...corner);
	if (!rotation?.axis || !rotation.angle) return point;
	const origin = new Vector3(...rotation.origin);
	return point.sub(origin).applyAxisAngle(AXES[rotation.axis], rotation.angle * Math.PI / 180).add(origin);
}

const textureCorners = ([left, top, right, bottom]: number[], rotation = 0) => {
	const corners = [[left, top], [right, top], [right, bottom], [left, bottom]];
	const turns = (rotation / 90 % 4 + 4) % 4;
	return corners.flatMap((_, index) => {
		const [x, y] = corners[(index + 4 - turns) % 4];
		return [x / MODEL_SIZE, 1 - y / MODEL_SIZE];
	});
}

const brightnessOf = ([first, second, , last]: Vector3[], turn: Matrix4) => {
	const normal = last.clone().sub(first).cross(second.clone().sub(first)).normalize().transformDirection(turn);
	const direct = LIGHTS.reduce((sum, light) => sum + Math.max(0, normal.dot(light)), 0);
	return Math.min(1, AMBIENT_LIGHT + DIRECT_LIGHT * direct);
}

export const faceGeometry = (name: FaceName, face: ElementFace, element: ModelElement, turn: Matrix4, tint: Point | null) => {
	const { corners, uv } = cornersOf(name, element.from, element.to);
	const points = corners.map(corner => turned(corner, element.rotation));
	const brightness = brightnessOf(points, turn);
	const [red, green, blue] = (tint ?? WHITE).map(channel => channel * brightness);
	const color = new Color().setRGB(red, green, blue, SRGBColorSpace);
	const geometry = new BufferGeometry();
	geometry.setAttribute("position", new Float32BufferAttribute(points.flatMap(point => point.toArray()), 3));
	geometry.setAttribute("uv", new Float32BufferAttribute(textureCorners(face.uv ?? uv, face.rotation), 2));
	geometry.setAttribute("color", new Float32BufferAttribute(points.flatMap(() => color.toArray()), 3));
	geometry.setIndex([0, 3, 2, 0, 2, 1]);
	return geometry;
}