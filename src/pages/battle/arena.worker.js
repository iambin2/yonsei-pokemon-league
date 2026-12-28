/* 경기장의 그림을 페이지 밖에서 그린다(arena.js). 그릴 수 없으면 오류로 끝나고, 페이지가 같은 코드로 직접 그린다. */
import { picture } from "./hall.js";

self.onmessage = ({ data }) => {
  const a = picture(data), own = [];
  for (const k of ["c", "lit"]) if (a[k]) own.push(a[k] = a[k].transferToImageBitmap());
  postMessage(a, own);
};
