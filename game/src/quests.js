// Quest log, dialogue lines and inventory for the three Sunstone shards.

export const QUEST_STEPS = [
  { id: 'meet', text: 'Speak with Sera at Lantern Quay' },
  { id: 'shards', text: 'Recover the three Sunstone shards' },
  { id: 'return', text: 'Bring the shards to the Harbor Beacon' },
  { id: 'done', text: 'The beacon burns again' },
];

export function createQuest() {
  return { stage: 'meet', shards: 0, talked: {}, discovered: [] };
}

export function questText(q) {
  if (q.stage === 'shards') return 'Recover the Sunstone shards (' + q.shards + '/3)';
  return (QUEST_STEPS.find((s) => s.id === q.stage) || QUEST_STEPS[0]).text;
}

export function objectiveTarget(q, world) {
  if (q.stage === 'meet') return world.npcs.find((n) => n.id === 'sera');
  if (q.stage === 'return' || q.stage === 'done') return { x: 560, y: 1380, name: 'Harbor Beacon' };
  const next = world.shards.find((s) => !s.taken);
  return next ? { x: next.x, y: next.y, name: next.name } : { x: 560, y: 1380, name: 'Harbor Beacon' };
}

export function dialogueFor(npc, q, state) {
  if (npc.id === 'sera') {
    if (q.stage === 'meet') return ['Welcome to Lantern Quay, traveler.', 'The Harbor Beacon went dark when its three Sunstones were scattered.', 'One lies on the Split Mesa, one by the Marsh Light, one at the Ember Shrine.', 'Bring them home and the roads will shine again. Oren can lend you his sand skiff.'];
    if (q.stage === 'shards') return ['The shards are out there: Mesa, Marsh Light, Ember Shrine.', 'You carry ' + q.shards + ' of 3. Follow the old roads, or cut across the wilds.'];
    if (q.stage === 'return') return ['All three! Set them in the Harbor Beacon, just north of the quay.'];
    return ['Look at that light. Ships will find us again. Thank you, traveler.'];
  }
  if (npc.id === 'oren') {
    if (!state.hasSkiff) return ['My sand skiff is by the quay. Press F beside it to ride.', 'It is quick on roads and dunes, and it floats across the shallows.'];
    return ['Treat her gently on the rocks. She likes the open road.'];
  }
  if (npc.id === 'mira') return ['The Singing Stones hum when the wind comes off the peak.', 'Long ago the beacon keepers charted every road from here.'];
  if (npc.id === 'tomas') return ['Mind the marsh. The herons know where the ground is firm.', 'The Marsh Light guided fishers before the Sunstones were lost.'];
  return ['Safe travels.'];
}
