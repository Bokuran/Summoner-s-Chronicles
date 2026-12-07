// Generated entries are append-only; their numeric IDs are part of saved maps.
export type ModelAsset = {
    id: number;
    name: string;
    file: string;
    sha256: string;
    radius: number;
};
export const MODEL_CATALOG: readonly ModelAsset[] = [{ "id": 1, "name": "Тестовый дом GLB", "file": "models/0f028f8a8482e636655aeb520a74abfba5836468bec76ba774da864f7ede415b.glb", "sha256": "0f028f8a8482e636655aeb520a74abfba5836468bec76ba774da864f7ede415b", "radius": 2 }, { "id": 2, "name": "Тестовая мельница (анимация)", "file": "models/5bd4db047fb000082915ceb98a74f0d1cfa59aefbe4f800c8249d42e9a040acd.glb", "sha256": "5bd4db047fb000082915ceb98a74f0d1cfa59aefbe4f800c8249d42e9a040acd", "radius": 1.5 }];
export const modelAsset = (id: number) => MODEL_CATALOG.find(asset => asset.id === id);
