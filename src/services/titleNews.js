/* 새 칭호: 로그인한 트레이너가 지난번 이 기기에서 본 뒤로 받은 칭호. 파트너는 거꾸로 적힌다(항목의 이름이 트레이너, holders 가 포켓몬). */
export function heldTitles(groups, name) {
  if (!name) return [];
  return (groups || []).flatMap(group => (group.items || []).flatMap(item => group.key === "partner"
    ? (item.name === name ? (item.holders || []).map(pokemon => ({ key: `partner:${pokemon}`, group, item, pokemon })) : [])
    : (item.holders || []).includes(name) ? [{ key: `${group.key}:${item.id || item.name}`, group, item }] : []));
}
/* seen: 지난번에 남긴 { name, keys }. 그 트레이너의 기록이 없으면(첫 방문, 다른 계정) 새것은 없다: 지금 가진 것이 기준이 된다 */
export const newTitles = (held, seen, name) => (seen?.name === name && Array.isArray(seen.keys) ? held.filter(x => !seen.keys.includes(x.key)) : []);
