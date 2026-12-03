export function demandFor(playerId: string) {
  let hash = 0;
  for (let index = 0; index < playerId.length; index += 1) {
    hash = (hash * 31 + playerId.charCodeAt(index)) | 0;
  }
  return (Math.abs(hash) % 401) - 200;
}
