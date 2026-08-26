/**
 * Page scroll lock, shared by the bag drawer and the mobile menu.
 * Reference counted so closing one never unlocks the other.
 */
const holders = new Set<string>();

export function setScrollLock(id: string, locked: boolean) {
  if (typeof document === "undefined") return;
  if (locked) holders.add(id);
  else holders.delete(id);
  document.body.dataset.locked = holders.size > 0 ? "true" : "false";
}
