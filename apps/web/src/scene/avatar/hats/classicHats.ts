import type { PartMaterial, PartsModelSpec } from '../parts';

/** Chapéus "do dia a dia": cartola, bonés, cowboy, sombrero, chef, festa e Papai Noel. */

const BLACK: PartMaterial = { color: '#1d1d24', roughness: 0.5 };
const RED_BAND: PartMaterial = { color: '#c1121f' };
const CAP: PartMaterial = { color: '#e63946', roughness: 0.7 };
const LEATHER: PartMaterial = { color: '#8b5a2b', roughness: 0.8 };
const STRAW: PartMaterial = { color: '#e9c46a', roughness: 0.9 };
const CHEF_WHITE: PartMaterial = { color: '#fbfbfb', roughness: 0.9 };
const PARTY_PINK: PartMaterial = { color: '#ff4fa3', roughness: 0.6 };
const PARTY_YELLOW: PartMaterial = { color: '#ffd60a' };
const SANTA_RED: PartMaterial = { color: '#d62828', roughness: 0.8 };
const FUR: PartMaterial = { color: '#ffffff', roughness: 1 };
const HALF_TURN = Math.PI / 2;

function cap(visorZ: number): PartsModelSpec {
  return {
    top: 0.24,
    parts: [
      { shape: { kind: 'sphere', radius: 0.21, cap: 0.42 }, material: CAP, position: [0, 0.02, 0] },
      {
        shape: { kind: 'cylinder', top: 0.13, bottom: 0.13, height: 0.012 },
        material: CAP,
        position: [0, 0.075, visorZ * 0.95],
        rotation: [Math.sign(visorZ) * 0.12, 0, 0],
      },
      { shape: { kind: 'sphere', radius: 0.02 }, material: CAP, position: [0, 0.21, 0] },
    ],
  };
}

export const CLASSIC_HATS = {
  'top-hat': {
    top: 0.43,
    parts: [
      {
        shape: { kind: 'cylinder', top: 0.27, bottom: 0.27, height: 0.015 },
        material: BLACK,
        position: [0, 0.15, 0],
      },
      {
        shape: { kind: 'cylinder', top: 0.15, bottom: 0.16, height: 0.27 },
        material: BLACK,
        position: [0, 0.29, 0],
      },
      {
        shape: { kind: 'cylinder', top: 0.162, bottom: 0.165, height: 0.045, open: true },
        material: RED_BAND,
        position: [0, 0.185, 0],
      },
    ],
  },
  cap: cap(0.2),
  'cap-backwards': cap(-0.2),
  cowboy: {
    top: 0.32,
    parts: [
      {
        shape: { kind: 'cylinder', top: 0.33, bottom: 0.33, height: 0.015 },
        material: LEATHER,
        position: [0, 0.13, 0],
        scale: [1, 1, 0.85],
      },
      {
        shape: { kind: 'torus', radius: 0.31, tube: 0.018 },
        material: LEATHER,
        position: [0, 0.14, 0],
        rotation: [HALF_TURN, 0, 0],
        scale: [1, 0.85, 1],
      },
      {
        shape: { kind: 'cylinder', top: 0.13, bottom: 0.17, height: 0.18 },
        material: LEATHER,
        position: [0, 0.23, 0],
      },
      {
        shape: { kind: 'cylinder', top: 0.16, bottom: 0.168, height: 0.035, open: true },
        material: BLACK,
        position: [0, 0.165, 0],
      },
    ],
  },
  sombrero: {
    top: 0.37,
    parts: [
      {
        shape: { kind: 'cylinder', top: 0.45, bottom: 0.45, height: 0.015 },
        material: STRAW,
        position: [0, 0.12, 0],
      },
      {
        shape: { kind: 'torus', radius: 0.44, tube: 0.025 },
        material: STRAW,
        position: [0, 0.14, 0],
        rotation: [HALF_TURN, 0, 0],
      },
      {
        shape: { kind: 'cylinder', top: 0.08, bottom: 0.16, height: 0.23 },
        material: STRAW,
        position: [0, 0.24, 0],
      },
      {
        shape: { kind: 'cylinder', top: 0.15, bottom: 0.158, height: 0.04, open: true },
        material: { color: '#2a9d8f' },
        position: [0, 0.155, 0],
      },
    ],
  },
  chef: {
    top: 0.45,
    parts: [
      {
        shape: { kind: 'cylinder', top: 0.19, bottom: 0.19, height: 0.1 },
        material: CHEF_WHITE,
        position: [0, 0.16, 0],
      },
      {
        shape: { kind: 'sphere', radius: 0.17 },
        material: CHEF_WHITE,
        position: [0, 0.3, 0],
        scale: [1.15, 0.8, 1.15],
      },
      {
        shape: { kind: 'sphere', radius: 0.09 },
        material: CHEF_WHITE,
        position: [0.1, 0.36, 0.04],
      },
      {
        shape: { kind: 'sphere', radius: 0.09 },
        material: CHEF_WHITE,
        position: [-0.09, 0.37, -0.03],
      },
    ],
  },
  party: {
    top: 0.5,
    parts: [
      {
        shape: { kind: 'cone', radius: 0.11, height: 0.3 },
        material: PARTY_PINK,
        position: [0, 0.3, 0],
      },
      {
        shape: { kind: 'torus', radius: 0.078, tube: 0.012 },
        material: PARTY_YELLOW,
        position: [0, 0.24, 0],
        rotation: [HALF_TURN, 0, 0],
      },
      {
        shape: { kind: 'torus', radius: 0.042, tube: 0.011 },
        material: PARTY_YELLOW,
        position: [0, 0.34, 0],
        rotation: [HALF_TURN, 0, 0],
      },
      { shape: { kind: 'sphere', radius: 0.035 }, material: PARTY_YELLOW, position: [0, 0.46, 0] },
    ],
  },
  santa: {
    top: 0.45,
    parts: [
      {
        shape: { kind: 'cone', radius: 0.17, height: 0.33 },
        material: SANTA_RED,
        position: [0, 0.3, -0.04],
        rotation: [-0.5, 0, 0],
      },
      {
        shape: { kind: 'torus', radius: 0.17, tube: 0.045 },
        material: FUR,
        position: [0, 0.15, 0],
        rotation: [HALF_TURN, 0, 0],
      },
      { shape: { kind: 'sphere', radius: 0.045 }, material: FUR, position: [0, 0.44, -0.12] },
    ],
  },
} as const satisfies Record<string, PartsModelSpec>;
