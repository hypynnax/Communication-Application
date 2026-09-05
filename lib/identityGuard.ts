const MAX_ENTRIES = 5000;
const identityIpMap = new Map<string, string>();

function key(room: string, identity: string): string {
  return `${room}::${identity.trim().toLowerCase()}`;
}

export function recordIdentityIp(room: string, identity: string, ip: string) {
  if (ip === "unknown") return;
  const k = key(room, identity);
  identityIpMap.delete(k);
  identityIpMap.set(k, ip);

  if (identityIpMap.size > MAX_ENTRIES) {
    const oldestKey = identityIpMap.keys().next().value;
    if (oldestKey !== undefined) identityIpMap.delete(oldestKey);
  }
}

export function isKnownOwner(
  room: string,
  identity: string,
  ip: string,
): boolean {
  if (ip === "unknown") return false;
  return identityIpMap.get(key(room, identity)) === ip;
}
