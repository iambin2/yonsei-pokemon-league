/* 글이 처음 말한 포켓몬: 게시판 목록의 줄 끝에 선다. 제목을 먼저, 없으면 본문을 본다. names 는 [이름, 그림 이름] 목록이다.
   이름은 낱말의 처음에서만 찾고(고래왕자의 왕자처럼 낱말 속은 아니다), 두 글자 이름은 뒤가 비었거나 조사일 때만 믿는다. */
const HANGUL = /[가-힣A-Za-z0-9]/;
const PARTICLE = /^(은|는|이|가|을|를|의|에|와|과|도|로|랑|만|,|\.|\)|\s|$)/; // i18n-keep: 글에서 조사를 알아보는 글자
export function mentionedPokemon(texts, names) {
  for (const text of texts) {
    let best = null;
    for (const [name, sprite] of names) {
      if (!name || name.length < 2) continue;
      for (let at = text ? text.indexOf(name) : -1; at >= 0; at = text.indexOf(name, at + 1)) {
        if (best && at > best.at) break;
        if (at > 0 && HANGUL.test(text[at - 1])) continue;
        if (name.length === 2 && !PARTICLE.test(text.slice(at + 2))) continue;
        if (!best || at < best.at || name.length > best.name.length) best = { at, name, sprite };
        break;
      }
    }
    if (best) return { name: best.name, sprite: best.sprite };
  }
  return null;
}
