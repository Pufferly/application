import { Matrix4 } from "three";

export type Point = [number, number, number];
export type FaceName = "down" | "up" | "north" | "south" | "west" | "east";
export type TextureValue = string | { sprite?: string }

export interface Tint {
	type: string;
	value?: unknown;
	default?: unknown;
	temperature?: number;
	downfall?: number;
}

export interface Transformation {
	translation?: Point;
	scale?: Point;
	left_rotation?: number[];
	right_rotation?: number[];
}

export interface ItemNode {
	type: string;
	property?: string;
	model?: string;
	tints?: Tint[];
	transformation?: Transformation;
	models?: ItemNode[];
	cases?: { when: string | string[]; model: ItemNode }[];
	entries?: { model: ItemNode }[];
	fallback?: ItemNode;
	on_false?: ItemNode;
}

export interface ElementFace {
	texture: string;
	uv?: number[];
	rotation?: number;
	tintindex?: number;
}

export interface ModelElement {
	from: Point;
	to: Point;
	rotation?: { origin: Point; axis?: "x" | "y" | "z"; angle?: number }
	faces: Partial<Record<FaceName, ElementFace>>;
}

export interface Display {
	rotation?: Point;
	translation?: Point;
	scale?: Point;
}

export interface ModelFile {
	parent?: string;
	textures?: Record<string, TextureValue>;
	elements?: ModelElement[];
	display?: { gui?: Display }
}

export interface ItemModel {
	textures: Record<string, TextureValue>;
	elements: ModelElement[];
	display: Display;
	isFlat: boolean;
}

export interface ItemPart {
	model: ItemModel;
	tints: Tint[];
	matrix: Matrix4;
}