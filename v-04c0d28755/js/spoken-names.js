// Names the café person can say aloud. Any other name is shown on screen but left out of the voice.
// The kana spellings are AI-written. After adding a name, record it: see the top of tools/voice_lines.mjs.
import { plain } from './japanese.js';

export const NAMES = Object.entries({
  Eric: 'エリック', Leo: 'レオ', Maria: 'マリア', Anna: 'アンナ', John: 'ジョン', Mark: 'マーク', David: 'デイビッド', Michael: 'マイケル',
  James: 'ジェームズ', Daniel: 'ダニエル', Paul: 'ポール', Sarah: 'サラ', Emma: 'エマ', Lisa: 'リサ', Alex: 'アレックス', Chris: 'クリス',
  Kevin: 'ケビン', Ryan: 'ライアン', Peter: 'ピーター', Robert: 'ロバート', William: 'ウィリアム', Thomas: 'トーマス', Andrew: 'アンドリュー',
  Joshua: 'ジョシュア', Matthew: 'マシュー', Anthony: 'アンソニー', Jose: 'ホセ', Carlos: 'カルロス', Juan: 'フアン', Luis: 'ルイス',
  Grace: 'グレース', Angel: 'エンジェル', Jennifer: 'ジェニファー', Jessica: 'ジェシカ', Michelle: 'ミシェル', Nicole: 'ニコール',
  Kate: 'ケイト', Laura: 'ローラ', Sofia: 'ソフィア', Mia: 'ミア', Olivia: 'オリビア', Ben: 'ベン', Sam: 'サム', Tom: 'トム', Nick: 'ニック', Jack: 'ジャック',
});
const KANA = new Map(NAMES.flatMap(([latin, kana]) => [[plain(latin), kana], [plain(kana), kana]]));

export const spokenName = (name) => KANA.get(plain(name)) ?? null;
