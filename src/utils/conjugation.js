import { t } from '../i18n'

export const TE={う:"って",つ:"って",る:"って",む:"んで",ぶ:"んで",ぬ:"んで",く:"いて",ぐ:"いで",す:"して"};
export function te(w,g){
  if(g==="irr"){ if(w.endsWith("する")) return w.slice(0,-2)+"して"; return w==="来る"?"来て":"きて"; }
  if(g==="ru") return w.slice(0,-1)+"て";
  if(w.endsWith("行く")||w==="いく") return w.slice(0,-1)+"って"; // exceção
  return w.slice(0,-1)+TE[w.slice(-1)];
}
export const SUF={pol:"います",neg:"いません",plain:"いる"};
export const FORM={pol:"Vています",neg:"Vていません",plain:"Vている"};
export function ruleV(w,g,f){
  let r= g==="u" ? t('gen.uTe', { e: w.slice(-1), te: TE[w.slice(-1)] }) : t(g==="ru" ? 'gen.ruTe' : 'gen.irrTe8');
  return r+` + ${SUF[f]}`;
}
export const $=id=>document.getElementById(id);

export const IROW={う:'い',く:'き',ぐ:'ぎ',す:'し',つ:'ち',ぬ:'に',ぶ:'び',む:'み',る:'り'};
export const masu=(w,g)=>g==='irr'?(w.endsWith('する')?w.slice(0,-2)+'します':w==='来る'?'来ます':'きます'):g==='ru'?w.slice(0,-1)+'ます':w.slice(0,-1)+IROW[w.slice(-1)]+'ます';

// ---------- lições 10 a 15: formas ない e た ----------
export const ARow={う:"わ",く:"か",ぐ:"が",す:"さ",つ:"た",ぬ:"な",ぶ:"ば",む:"ま",る:"ら"};
export function nai(w,g){
  if(g==="irr"){ if(w.endsWith("する")) return w.slice(0,-2)+"しない"; return w==="来る"?"来ない":"こない"; }
  if(g==="ru") return w.slice(0,-1)+"ない";
  return w.slice(0,-1)+ARow[w.slice(-1)]+"ない";
}
export function ta(w,g){ return te(w,g).replace(/て$/,"た").replace(/で$/,"だ"); }

// ---------- 初中級 (A2–B1): potencial, volitiva, ば, passiva, causativa, imperativo ----------
// Cada função recebe o verbo em kanji ou em kana (来る / くる) e o grupo (u | ru | irr).
export const ERow={う:"え",く:"け",ぐ:"げ",す:"せ",つ:"て",ぬ:"ね",ぶ:"べ",む:"め",る:"れ"};
export const ORow={う:"お",く:"こ",ぐ:"ご",す:"そ",つ:"と",ぬ:"の",ぶ:"ぼ",む:"も",る:"ろ"};
// irr: [sufixo de する, forma de 来る em kanji, forma de くる em kana]; ru: sufixo no lugar de る; u: fileira + sufixo
const conj=(irr,ru,row,suf)=>(w,g)=>{
  if(g==="irr"){ if(w.endsWith("する")) return w.slice(0,-2)+irr[0]; return w==="来る"?irr[1]:irr[2]; }
  if(g==="ru") return w.slice(0,-1)+ru;
  return w.slice(0,-1)+row[w.slice(-1)]+suf;
};
export const pot=conj(["できる","来られる","こられる"],"られる",ERow,"る");
export const vol=conj(["しよう","来よう","こよう"],"よう",ORow,"う");
export const ba=conj(["すれば","来れば","くれば"],"れば",ERow,"ば");
export const pass=conj(["される","来られる","こられる"],"られる",ARow,"れる");
export const caus=conj(["させる","来させる","こさせる"],"させる",ARow,"せる");
export const cpass=conj(["させられる","来させられる","こさせられる"],"させられる",ARow,"せられる");
export const imp=conj(["しろ","来い","こい"],"ろ",ERow,"");
export const stem=(w,g)=>masu(w,g).slice(0,-2);
