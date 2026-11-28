/** Stable studio row id — must match scripts/seed-pptx-pack-db.ts and import-pptx-pack-to-studio.ts */

export function designRowIdForPack(storeId: string, packKey: string): string {
  const storePart = storeId.replace(/[^a-z0-9-]/gi, '').slice(0, 18) || 'store';
  let hash = 0;
  const key = String(packKey || 'pack');
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  const h = hash.toString(36).padStart(8, '0').slice(0, 8);
  return `dsd-pptx-${storePart}-${h}`.slice(0, 64);
}

/** Extract packKey from mytpl-pptx-{storeId}-... template ids (legacy IndexedDB). */
export function packKeyFromMyTemplateId(storeId: string, templateId: string): string | null {
  const prefix = `mytpl-pptx-${storeId}-`;
  if (!templateId.startsWith(prefix)) return null;
  const rest = templateId.slice(prefix.length);
  return rest || null;
}