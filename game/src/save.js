// Save and load the journey in the browser's local storage.

const KEY = 'sunstone-reach-save-v1';

export function saveGame(state) {
  try {
    const data = {
      x: state.player.x, y: state.player.y, mounted: state.player.mounted,
      stamina: state.player.stamina, time: state.time, weather: state.weather,
      quest: state.quest, shards: state.world.shards.map((s) => s.taken),
      hasSkiff: state.hasSkiff, skiff: { x: state.world.skiff.x, y: state.world.skiff.y },
    };
    localStorage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch (err) {
    return false;
  }
}

export function loadGame(state) {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return false;
    const d = JSON.parse(raw);
    state.player.x = d.x; state.player.y = d.y; state.player.mounted = !!d.mounted;
    state.player.stamina = d.stamina ?? 100;
    state.time = d.time ?? state.time;
    state.weather = d.weather ?? 'clear';
    state.quest = d.quest ?? state.quest;
    state.hasSkiff = !!d.hasSkiff;
    if (Array.isArray(d.shards)) state.world.shards.forEach((s, i) => { s.taken = !!d.shards[i]; });
    if (d.skiff) { state.world.skiff.x = d.skiff.x; state.world.skiff.y = d.skiff.y; }
    return true;
  } catch (err) {
    return false;
  }
}

export function hasSave() {
  try { return !!localStorage.getItem(KEY); } catch (err) { return false; }
}
