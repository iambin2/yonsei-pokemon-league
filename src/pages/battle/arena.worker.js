/* 경기장의 첫 그림을 페이지 밖에서 그린다(arena.js arenaAhead). 페이지의 걸음과 같은 코드라 같은 그림이 나온다.
   그릴 수 없으면 오류로 끝나고, 무대가 서면서 직접 그린다. */
import { picture } from "./hall.js";

self.onmessage = ({ data }) => {
  const gen = picture(data);
  let r;
  do r = gen.next(); while (!r.done);
  const a = r.value, own = [];
  for (const k of ["c", "lit"]) if (a[k]) own.push(a[k] = a[k].transferToImageBitmap());
  postMessage(a, own);
};
