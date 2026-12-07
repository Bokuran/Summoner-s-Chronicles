// Installed into src/integrations/generated/ after native smoke tests.
import RAPIER from '@dimforge/rapier3d-compat';
import { init, NavMeshQuery } from '@recast-navigation/core';
import { generateSoloNavMesh } from '@recast-navigation/generators';
import * as YUKA from 'yuka';
import { makeWorldEngineFactory } from '../worldEngineRuntime.mjs';
export const createWorldEngines=makeWorldEngineFactory({RAPIER,init,NavMeshQuery,generateSoloNavMesh,YUKA});
