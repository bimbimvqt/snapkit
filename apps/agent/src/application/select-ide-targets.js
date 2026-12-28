import { readyTargets, selectedSet, validateTargetIds } from '../domain/device-selection.js';

// Ports are supplied by the HTTP composition root; this use case does no I/O itself.
export async function selectIDETargets(input, { devices, currentIds = [], validateProject, listSets, saveSelection }) {
  const ids = input.ids;
  // A removal must work even when another saved target is offline or absent from the scan.
  const removing = !input.setId && Array.isArray(ids) && ids.length < currentIds.length && ids.every(id => currentIds.includes(id));
  let setId = '';
  if (removing) {
    validateTargetIds(ids);
  } else {
    const targets = readyTargets(ids, devices);
    await validateProject(targets);
    setId = selectedSet(input.setId, targets, input.setId ? listSets() : []);
  }
  await saveSelection({ targetIds: ids, selectedSetId: setId });
  return { count: ids.length, removing };
}
