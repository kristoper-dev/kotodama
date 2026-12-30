// Splits what someone said into the words the quests know, however it was written. Pure text, no page code.
// A word nobody taught it becomes an unknown ('?') piece, so a quest can tell "tea, please" from "I like tea".
// Tested by tools/check_quest.mjs. The Japanese is AI-written. Its check status is in docs/ROADMAP.md.
import { plain } from './japanese.js';
import { pricesAt, spellPrices } from './numbers.js';

// Kanji a browser's speech recognition may write. Longer ones come first.
const KANJI = Object.entries({
  今晩は: 'こんばんは', 今日は: 'こんにちは', 今: 'いま', 開い: 'あい', 空い: 'あい', 会い: 'あい', 席: 'せき', 咳: 'せき', 関: 'せき', 籍: 'せき',
  一人: 'ひとり', '1人': 'ひとり', 独り: 'ひとり', 二人: 'ふたり', '2人': 'ふたり', 一名: 'いちめい', '1名': 'いちめい', 入って: 'はいって', 入りたい: 'はいりたい', 入れますか: 'はいれますか', 又: 'また', 来ます: 'きます', 着ます: 'きます', 来る: 'くる', 今度: 'こんど',
  会計: 'かいけい', 勘定: 'かんじょう', ご馳走: 'ごちそう', 御馳走: 'ごちそう', 様: 'さま', 美味し: 'おいし', 食べ: 'たべ',
  喫茶店: 'きっさてん', 御茶: 'おちゃ', 緑茶: 'りょくちゃ', 紅茶: 'こうちゃ', 茶: 'ちゃ', 珈琲: 'コーヒー', 水: 'みず', 牛乳: 'ぎゅうにゅう', 寿司: 'すし',
  傘: 'かさ', 笠: 'かさ', 袋: 'ふくろ', お握り: 'おにぎり', お店: 'おみせ', 店: 'みせ', 駅: 'えき', 神社: 'じんじゃ',
  黄色: 'きいろ', 黄: 'き', 赤: 'あか', 青: 'あお', 緑: 'みどり', 黒: 'くろ', 白: 'しろ', 左: 'ひだり', 右: 'みぎ', 側: 'がわ',
  真っ直ぐ: 'まっすぐ', 真っすぐ: 'まっすぐ', 下さい: 'ください', 頂戴: 'ちょうだい', 頂: 'いただ', 貰: 'もら', 欲し: 'ほし', 飲み: 'のみ', 飲む: 'のむ', 買い: 'かい', 買う: 'かう',
  幾ら: 'いくら', 何円: 'なんえん', 何処: 'どこ', 何: 'なん', 有り: 'あり', 在り: 'あり', 有る: 'ある', 売って: 'うって', 教えて: 'おしえて', 行き: 'いき', 行って: 'いって', 行く: 'いく', 言って: 'いって',
  要り: 'いり', 入り: 'いり', 要ら: 'いら', 入ら: 'いら', 大丈夫: 'だいじょうぶ', 結構: 'けっこう', 違い: 'ちがい', 違う: 'ちがう', 分か: 'わか', 判: 'わか', 解: 'わか',
  もう一度: 'もういちど', もう1度: 'もういちど', もう一回: 'もういっかい', もう1回: 'もういっかい', 一つ: 'ひとつ', '1つ': 'ひとつ', 一杯: 'いっぱい', '1杯': 'いっぱい', 一個: 'いっこ', '1個': 'いっこ', 一本: 'いっぽん', '1本': 'いっぽん',
  何名: 'なんめい', 名様: 'めいさま', 何人: 'なんにん', 人様: 'にんさま', 色: 'いろ', 待た: 'また', 待ち: 'まち', 少々: 'しょうしょう', 注文: 'ちゅうもん', 決まり: 'きまり', 此方: 'こちら', 致し: 'いたし', 言う: 'いう',
  畏まり: 'かしこまり', 承知: 'しょうち', 満席: 'まんせき', 閉店: 'へいてん', 閉まっ: 'しまっ', 気を付け: 'きをつけ', 気をつけ: 'きをつけ', お気: 'おき', 来て: 'きて', お越し: 'おこし', 如何: 'いかが', 合計: 'ごうけい', 全部: 'ぜんぶ', 座って: 'すわって', 掛け: 'かけ',
  // Words that sound the same, which voice input may write instead.
  液: 'えき', 益: 'えき', 葵: 'あおい', 蒼い: 'あおい', 碧い: 'あおい', 仰: 'あお', 垢: 'あか', 朱: 'あか', 紅い: 'あかい', 瘡: 'かさ', 見ず: 'みず', 灰: 'はい', 肺: 'はい', 言え: 'いいえ', 家: 'いいえ',
  此れ: 'これ', 其れ: 'それ', 御座い: 'ござい', 済みません: 'すみません', 御握り: 'おにぎり', 握り: 'にぎり',
  熱い: 'あつい', 冷たい: 'つめたい', 温かい: 'あたたかい', 暖かい: 'あたたかい', 好き: 'すき', 高い: 'たかい', 安い: 'やすい', 有難う: 'ありがとう',
}).sort(([a], [b]) => b.length - a.length);

// kind: { value: spellings }. A quest looks at kinds, and at the value when it matters which one.
const WORDS = {
  drink: { tea: ['おちゃ', 'ちゃ', 'りょくちゃ'], water: ['みず', 'おみず'], coffee: ['コーヒー'] },
  onigiri: { onigiri: ['おにぎり', 'おむすび'] },
  umbrella: { umbrella: ['かさ', 'アンブレラ'] },
  bag: { bag: ['ふくろ', 'レジぶくろ'] },
  food: { curry: ['カレー', 'カレーライス'], sandwich: ['サンドイッチ', 'サンドウィッチ', 'サンド'], cake: ['ケーキ'] },
  menu: { menu: ['メニュー'] },
  seat: { seat: ['せき', 'おせき', 'テーブル'] },
  open: { open: ['あいています', 'あいてます', 'あいてる', 'あいている', 'やっています', 'やってます'] },
  now: { now: ['いま', 'まだ'] },
  one: { one: ['ひとり', 'おひとり', 'いちめい', 'わたしひとり', 'おひとりさま'] },
  two: { two: ['ふたり', 'さんにん'] },
  enter: { enter: ['はいります', 'はいりたい', 'はいりたいです', 'はいってもいいです', 'はいれます'] },
  later: { later: ['またきます', 'またくる', 'またこんど', 'またあとで', 'あとで', 'こんど', 'またね'] },
  bye: { bye: ['さようなら', 'じゃあまた', 'しつれいします'] },
  eat: { eat: ['いただきます'] },
  feast: { feast: ['ごちそうさま', 'ごちそうさまでした', 'ごちそうさまです'] },
  tasty: { tasty: ['おいしかった', 'おいしかったです', 'とてもおいしかったです'] },
  bill: { bill: ['かいけい', 'おかいけい', 'おかんじょう', 'チェック'] },
  other: { other: ['こうちゃ', 'ジュース', 'ぎゅうにゅう', 'ミルク', 'ビール', 'すし', 'パン', 'ラーメン', 'さかな', 'バナナ', 'りんご', 'ほん', 'かばん', 'ぼうし'] },
  colour: { red: ['あか', 'あかい', 'あかいろ', 'レッド'], blue: ['あお', 'あおい', 'あおいろ', 'ブルー'], yellow: ['きいろ', 'きいろい', 'イエロー'] },
  otherColour: { other: ['みどり', 'くろ', 'くろい', 'しろ', 'しろい', 'ピンク', 'ちゃいろ', 'むらさき', 'オレンジ'] },
  place: { station: ['えき'], cafe: ['きっさてん', 'カフェ', 'コーヒーショップ'], store: ['コンビニ', 'みせ', 'おみせ', 'マート', 'スーパー'] },
  otherPlace: { other: ['トイレ', 'おてあらい', 'じんじゃ', 'ホテル', 'びょういん', 'がっこう', 'ぎんこう', 'こうえん'] },
  side: { left: ['ひだり', 'ひだりがわ'], right: ['みぎ', 'みぎがわ'] },
  straight: { straight: ['まっすぐ', 'いって', 'いきます'] },
  this: { this: ['これ', 'それ', 'この', 'その'] },
  please: { please: ['ください', 'くださいませんか', 'おねがいします', 'おねがいいたします', 'おねがい', 'ちょうだい', 'もらえますか', 'もらえませんか', 'いただけますか', 'いただけませんか', 'おねがいできますか'] },
  want: { want: ['ほしい', 'ほしいです', 'がいいです', 'がいい', 'でいいです', 'にします', 'のみたい', 'のみたいです', 'かいます', 'かいたい', 'かいたいです', 'たべたい', 'たべたいです'] },
  howMuch: { howMuch: ['いくら', 'おいくら', 'なんえん'] },
  have: { have: ['あります', 'ある', 'うっています', 'うってます', 'ございます'] },
  where: { where: ['どこ', 'どちら', 'どっち', 'どこに', 'おしえて'] },
  go: { go: ['いきたい', 'いきたいです', 'いきたいんですが'] },
  yes: { yes: ['はい', 'うん', 'そうです', 'いります'] },
  no: { no: ['いいえ', 'いや', 'ううん'] },
  refuse: { refuse: ['いりません', 'いらない', 'いらないです', 'けっこうです', 'だいじょうぶ', 'だいじょうぶです', 'いいです'] },
  wrong: { wrong: ['ちがいます', 'ちがう'] },
  not: { not: ['じゃない', 'じゃないです', 'じゃありません', 'じゃなくて', 'ではない', 'ではありません', 'ではなくて', 'ありません', 'ない', 'ないです'] },
  thanks: { thanks: ['ありがとう', 'ありがとうございます', 'ありがとうございました', 'どうも', 'どうもありがとう', 'どうもありがとうございます', 'サンキュー'] },
  call: { call: ['すみません', 'すいません', 'あのう', 'ちょっと'] },
  greet: { greet: ['こんばんは', 'こんにちは', 'はじめまして', 'おはようございます', 'おはよう'] },
  again: { again: ['もういちど', 'もういっかい', 'ゆっくり'] },
  lost: { lost: ['わかりません', 'わからない', 'わからないです'] },
  got: { got: ['わかりました', 'わかった', 'なるほど', 'かしこまりました', 'しょうちしました', 'しょうちいたしました'] },
  // What the staff say, for when the player is the one serving.
  welcome: { welcome: ['いらっしゃいませ', 'いらっしゃい', 'ようこそ'] },
  douzo: { douzo: ['どうぞ'] },
  here: { here: ['こちら', 'こっち', 'こちらです'] },
  comeIn: { comeIn: ['はいってください', 'おはいりください', 'おかけください', 'すわってください'] },
  howMany: { howMany: ['なんめいさま', 'なんめい', 'なんにん', 'なんにんさま'] },
  closed: { closed: ['あいていません', 'あいてません', 'あいてない', 'しまっています', 'しまってます', 'へいてん', 'へいてんです', 'やっていません', 'やってません'] },
  full: { full: ['まんせき', 'いっぱいです'] },
  order: { order: ['ごちゅうもん', 'ちゅうもん', 'おきまりです', 'なにになさいます'] },
  wait: { wait: ['おまちください', 'しょうしょうおまちください', 'ちょっとまってください'] },
  served: { served: ['おまたせしました', 'おまたせいたしました'] },
  enjoy: { enjoy: ['ごゆっくり'] },
  total: { total: ['ごうけい', 'ごうけいで', 'ぜんぶ', 'ぜんぶで'] },
  howAbout: { howAbout: ['いかが', 'いかがです'] },
  whichColour: { whichColour: ['なにいろ', 'なんいろ', 'どのいろ'] },
  whichOne: { whichOne: ['どれ'] },
  comeBack: { comeBack: ['またどうぞ', 'またきてください', 'またおこしください', 'またのおこしを', 'またのおこしをおまちしております', 'おまちしております', 'おまちしています'] },
  care: { care: ['おきをつけて', 'きをつけて', 'きをつけてください', 'おきをつけてください', 'いってらっしゃい', 'いってらっしゃいませ'] },
  noProblem: { noProblem: ['どういたしまして'] },
  number: { number: ['ひとつ', 'いっぱい', 'いっこ', 'いっぽん'] },
  heat: { heat: ['あつい', 'つめたい', 'あたたかい', 'ホット', 'アイス'] },
  // Known words that change the meaning, so a sentence with one is not a simple request.
  about: { about: ['すき', 'きらい', 'なん', 'なに', 'たかい', 'やすい', 'おいしい', 'のみます', 'のむ', 'だれ', 'いつ'] },
  desu: { desu: ['です', 'だ', 'des', 'ですが', 'んですが', 'でございます', 'になります', 'でしょう'] },
  ka: { ka: ['か'] },
  filler: { filler: ['えっと', 'ええと', 'えーと', 'じゃあ', 'では', 'e'] },
  particle: { particle: ['を', 'wo', 'は', 'wa', 'が', 'に', 'の', 'と', 'で', 'も', 'へ', 'ね', 'よ'] },
};
const spell = (text) => plain(KANJI.reduce((t, [from, to]) => t.replaceAll(from, to), text.normalize('NFKC')));
const VOCABULARY = Object.entries(WORDS).flatMap(([kind, values]) => Object.entries(values)
  .flatMap(([value, spellings]) => spellings.map((s) => ({ kind, value, sound: plain(s) }))));

const LONG = 6; // letters. Words this long forgive one slip
function oneSlip(a, b) {
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const rest = (n, m) => a.slice(i + n) === b.slice(i + m);
  return rest(1, 1) || rest(1, 0) || rest(0, 1);
}

// The cheapest way to cover the whole text: known words are nearly free, slips cost a little, unknown letters cost most.
function cut(text) {
  const best = [{ cost: 0, tokens: [] }];
  const offer = (end, cost, from, token) => {
    if (end <= text.length && !(best[end]?.cost <= cost)) best[end] = { cost, tokens: [...from.tokens, token] };
  };
  for (let i = 0; i < text.length; i++) {
    const from = best[i];
    if (!from) continue;
    offer(i + 1, from.cost + 1, from, { kind: '?' });
    for (const [value, letters] of pricesAt(text, i)) offer(i + letters, from.cost + 0.01, from, { kind: 'price', value });
    for (const { kind, value, sound } of VOCABULARY) {
      const token = { kind, value }, cost = from.cost + 0.01;
      if (text.startsWith(sound, i)) offer(i + sound.length, cost, from, token);
      // "kasa arimasu" is compared as "kasarimasu": doubled letters are written once.
      if (i > 0 && sound.length > 2 && text[i - 1] === sound[0] && text.startsWith(sound.slice(1), i)) offer(i + sound.length - 1, cost + 0.015, from, token);
      if (sound.length >= LONG) {
        for (let n = sound.length - 1; n <= sound.length + 1; n++) {
          const piece = text.slice(i, i + n);
          if (piece.length === n && piece !== sound && oneSlip(piece, sound)) offer(i + n, cost + 0.9, from, token);
        }
      }
    }
  }
  return best[text.length].tokens;
}

// "Not water, tea": a thing followed by "not" is taken out, together with the "not".
const NAMED = ['food', 'menu', 'seat', 'open', 'one', 'drink', 'onigiri', 'umbrella', 'bag', 'other', 'colour', 'otherColour', 'place', 'otherPlace', 'side', 'this', 'price'];
function dropDenied(tokens) {
  const kept = [];
  kept.denied = false;
  for (const token of tokens) {
    if (token.kind === 'not') {
      const before = kept.findLastIndex((t) => t.kind !== 'particle');
      if (NAMED.includes(kept[before]?.kind)) { kept.length = before; kept.denied = true; continue; }
    }
    kept.push(token);
  }
  return kept;
}

const ALWAYS = ['particle', 'desu', 'call', 'greet', 'filler', 'yes', 'no', 'wrong'];

// What a quest can ask about some of the words.
function part(tokens, denied) {
  const has = (...kinds) => tokens.some((t) => kinds.includes(t.kind));
  return {
    has, tokens,
    denied, // something was taken back with "not"
    // True when nothing else was said, apart from small words such as です and すみません.
    only: (...kinds) => tokens.every((t) => ALWAYS.includes(t.kind) || kinds.includes(t.kind)),
    // Which ones were named, such as ['tea'].
    which: (kind) => [...new Set(tokens.filter((t) => t.kind === kind).map((t) => t.value))],
  };
}

// One entry for each part of the sentence between commas and full stops.
export function listen(text) {
  return spellPrices(text).split(/[。、,.!！?？\n…]+/).map(spell).filter(Boolean).map((sound) => {
    const tokens = dropDenied(cut(sound));
    return part(tokens, tokens.denied);
  });
}

// The whole sentence as one part.
export const together = (parts) => part(parts.flatMap((p) => p.tokens), parts.some((p) => p.denied));

// "Once more, please" or "I don't understand", with nothing else.
export function asksAgain(text) {
  const parts = listen(text);
  return parts.some((p) => p.has('again', 'lost')) && parts.every((p) => p.only('again', 'lost', 'please', 'ka'));
}
