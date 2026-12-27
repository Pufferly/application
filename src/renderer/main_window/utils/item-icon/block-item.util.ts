import {
	CanvasTexture, DoubleSide, Euler, Group, MathUtils, Matrix4, Mesh, MeshBasicMaterial, NearestFilter, OrthographicCamera, Quaternion, Scene, SRGBColorSpace,
	WebGLRenderer
} from "three";
import { ICON_SIZE, MODEL_SIZE } from "@/renderer/main_window/constants/item-icon.constant";
import { Display, FaceName, ItemPart, Transformation } from "@/renderer/main_window/interfaces/item-model.interface";
import { faceGeometry } from "@/renderer/main_window/utils/item-icon/block-geometry.util";
import { loadPicture } from "@/renderer/main_window/utils/item-icon/game-assets.util";
import { textureOf, tintColor } from "@/renderer/main_window/utils/item-icon/item-model.util";

const RENDER_SIZE = ICON_SIZE * 4;

let renderer: WebGLRenderer | null = null;

const currentRenderer = () => {
	if (!renderer) {
		renderer = new WebGLRenderer({ alpha: true });
		renderer.setSize(RENDER_SIZE, RENDER_SIZE, false);
	}
	return renderer;
}

export const closeRenderer = () => {
	renderer?.dispose();
	renderer?.forceContextLoss();
	renderer = null;
}

const rotationMatrix = (rotation: number[] | undefined) => (
	new Matrix4().makeRotationFromQuaternion(rotation ? new Quaternion().fromArray(rotation) : new Quaternion())
);

export const transformationMatrix = ({ translation = [0, 0, 0], scale = [1, 1, 1], left_rotation, right_rotation }: Transformation = {}) => {
	const [x, y, z] = translation;
	return new Matrix4()
		.makeTranslation(x * MODEL_SIZE, y * MODEL_SIZE, z * MODEL_SIZE)
		.multiply(rotationMatrix(left_rotation))
		.multiply(new Matrix4().makeScale(...scale))
		.multiply(rotationMatrix(right_rotation));
}

const displayGroup = ({ rotation = [30, 225, 0], translation = [0, 0, 0], scale = [0.625, 0.625, 0.625] }: Display) => {
	const [x, y, z] = rotation.map(MathUtils.degToRad);
	const group = new Group();
	group.position.set(...translation);
	group.rotation.copy(new Euler(x, y, z));
	group.scale.set(...scale);
	return group;
}

const loadMaterial = async (name: string) => {
	const picture = await loadPicture(name);
	if (!picture) return null;
	const map = new CanvasTexture(picture);
	map.magFilter = NearestFilter;
	map.minFilter = NearestFilter;
	map.generateMipmaps = false;
	map.colorSpace = SRGBColorSpace;
	return new MeshBasicMaterial({ map, vertexColors: true, alphaTest: 0.1, transparent: true, side: DoubleSide });
}

const loadMaterials = async (parts: ItemPart[]) => {
	const materials = new Map<string, MeshBasicMaterial>();
	const names = new Set(parts.flatMap(({ model: { elements, textures } }) => (
		elements.flatMap(({ faces }) => Object.values(faces).map(({ texture }) => textureOf(textures, texture)))
	)));
	await Promise.all([...names].map(async name => {
		const material = name && await loadMaterial(name);
		if (material) materials.set(name, material);
	}));
	return materials;
}

const buildPart = async ({ model, tints, matrix }: ItemPart, materials: Map<string, MeshBasicMaterial>, displayTurn: Matrix4) => {
	const group = new Group();
	group.applyMatrix4(matrix);
	const turn = displayTurn.clone().multiply(new Matrix4().extractRotation(matrix));
	for (const element of model.elements) {
		for (const [name, face] of Object.entries(element.faces)) {
			const material = materials.get(textureOf(model.textures, face.texture) ?? "");
			if (!material) continue;
			const tint = await tintColor(tints[face.tintindex ?? -1]);
			group.add(new Mesh(faceGeometry(name as FaceName, face, element, turn, tint), material));
		}
	}
	return group;
}

const drawSmaller = (context: CanvasRenderingContext2D, source: HTMLCanvasElement) => {
	const half = document.createElement("canvas");
	half.width = RENDER_SIZE / 2;
	half.height = RENDER_SIZE / 2;
	const halfContext = half.getContext("2d");
	if (!halfContext) return;
	halfContext.imageSmoothingQuality = "high";
	halfContext.drawImage(source, 0, 0, half.width, half.height);
	context.imageSmoothingEnabled = true;
	context.imageSmoothingQuality = "high";
	context.drawImage(half, 0, 0, ICON_SIZE, ICON_SIZE);
}

export const drawBlockItem = async (context: CanvasRenderingContext2D, parts: ItemPart[]) => {
	const materials = await loadMaterials(parts);
	const display = displayGroup(parts[0].model.display);
	const turn = new Matrix4().makeRotationFromEuler(display.rotation);
	const groups = await Promise.all(parts.map(part => buildPart(part, materials, turn)));
	const center = new Group();
	center.position.setScalar(-MODEL_SIZE / 2);
	center.add(...groups);
	display.add(center);
	const camera = new OrthographicCamera(-MODEL_SIZE / 2, MODEL_SIZE / 2, MODEL_SIZE / 2, -MODEL_SIZE / 2, -100, 100);
	camera.position.setZ(50);
	const current = currentRenderer();
	current.render(new Scene().add(display), camera);
	drawSmaller(context, current.domElement);
	groups.flatMap(({ children }) => children as Mesh[]).forEach(({ geometry }) => geometry.dispose());
	materials.forEach(material => {
		material.map?.dispose();
		material.dispose();
	});
}