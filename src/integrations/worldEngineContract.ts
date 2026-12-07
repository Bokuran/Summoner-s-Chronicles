import type { CollisionObstacle } from '../game/collisionShapes.ts';
import type { Point } from '../game/world.ts';

export type WorldEngineConfig = {
    limit: number;
    obstacles: readonly CollisionObstacle[];
    free: (point: Point) => boolean;
};
export type WorldEngines = {
    status: Readonly<Record<'rapier' | 'recast' | 'yuka', boolean>>;
    findPath?: (start: Point, goal: Point) => Point[];
    steer?: (position: Point, target: Point, velocity: Point, dt: number) => Point;
    dispose: () => void;
};
export type WorldEngineModule = { createWorldEngines: (config: WorldEngineConfig) => Promise<WorldEngines> };
