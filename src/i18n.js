import { DEFAULT_LANG, SUPPORTED_LANGS } from "./config.js";

export const STRINGS = {
  en: {
    pause: "Pause", resume: "Resume",
    introGoal: "Bloom both flowers before dawn",
    introKind_tool: "NEW TOOL", introKind_bug: "NEW BUG", introKind_bonus: "NEW FRIEND", introKind_event: "TONIGHT",
    tool_spray: "Bug spray", tool_spray_desc: "Tap 🧴: wipes out every bug in a wide circle around the lamp.",
    tool_mine: "Bug mine", tool_mine_desc: "Tap 💣: drops a mine at the lamp. The first bug to step on it is gone.",
    tool_gecko: "Gecko", tool_gecko_desc: "Tap 🦎: a gecko runs in and eats up to 4 bugs on its own.",
    bug_snail: "Snail", bug_snail_desc: "Hard shell — it takes two swats. Slow, but it never gives up.",
    bug_aphid: "Aphid swarm", bug_aphid_desc: "They come four at a time, fast. Wait until they bunch up, then one swat.",
    bug_hopper: "Grasshopper", bug_hopper_desc: "It jumps! You can only hit it while it sits still.",
    bug_caterpillar: "Caterpillar", bug_caterpillar_desc: "Once it's on a leaf it bites almost at once. Get it first.",
    bug_boss: "Hawk Moth Queen 👑", bug_boss_desc: "Arrives when the first flower opens. 4 hits. Her bite costs 2 leaves.",
    bonus_firefly: "Firefly", bonus_firefly_desc: "A glowing friend drifts by. Catch it for a free tool.",
    event_finale: "The last night", event_finale_desc: "Every bug at once — and the Queen comes twice.",
    chomp: "Chomp!", geckoArrives: "Gecko on the hunt!", airborne: "It's jumping — wait!",
    fireflyGift: "Firefly gift", comboReward: "Combo reward",
    bossTitle: "The Hawk Moth Queen is here!", bossSub: "4 hits to drive her off — her bite costs 2 leaves",
    teaserTitle: "Tomorrow night…",
    teaser_2: "Something with a hard shell is slowly heading this way.",
    teaser_3: "You hear a buzzing — many tiny ones, all together.",
    teaser_4: "Something in the grass… it jumps.",
    teaser_5: "A hungry little thing that chews very fast. A friend may come to help.",
    teaser_6: "The flower's scent has reached someone big. Very big.",
    teaser_7: "The last night. Everything comes for the flowers.",
    tipLose: "Tip: tools refill every night — don't save them!",
    langChip: "English",
    langName: "Language",
    gameCanvas: "Game canvas",
    tutorialHelp: "Tutorial",
    helpSymbol: "How to play",
    muteOn: "Sound off",
    muteOff: "Sound on",
    title: "Night Bloom",
    tutorialSkip: "Tap to skip", tutorialContinue: "Tap to play", tutorial1: "A night bloom hates light — keep the lamp away", tutorial2: "Bug on the leaves? Light it, then tap", tutorialSteady: "Hold the light still to swat — too fast and it misses.", steadyDismiss: "Tap here to continue", steadyToast: "Too fast! Hold the light still, then tap.",
    win: "Both flowers bloomed!", firstBloom: "The first flower opened!", moreBugs: "Its scent draws more bugs…", lose: "The bugs ate it", dawn: "Dawn came — it never got its night", newBest: "New best!", reviveOffer: "Watch an ad for +1 leaf", reviveNo: "No thanks",
    play: "Play",
    howTo: "Seven nights, two flowers each. New bugs and tools every night.",
    tooBright: "Too bright — it won't grow",
    nightLabel: "Night {n}",
    nextNight: "Go to Night {n}",
    endingHeadline: "Seven nights — the night bloom opened!",
    endingLine: "You guarded it without staring at it.",
    restartFromNight1: "Start over from Night 1",
    replayNight7: "Play Night 7 again",
    hudCombo: "Combo",
    score: "Score",
    time: "Time",
    result: "Round over",
    best: "Best",
    again: "Play again",
    adKicker: "Fake ad break",
    adBody: "This is a placeholder. Portal SDKs will plug in later.",
    rewardedHint: "Watch a fake ad for +2",
    skipReward: "No thanks",
    claimReward: "Watch",
  },
  "zh-TW": {
    pause: "暫停", resume: "繼續",
    introGoal: "天亮前讓兩朵曇花都開",
    introKind_tool: "新道具", introKind_bug: "新的蟲", introKind_bonus: "新朋友", introKind_event: "今晚",
    tool_spray: "殺蟲劑", tool_spray_desc: "點 🧴：燈周圍一大圈的蟲全部消滅。",
    tool_mine: "地雷", tool_mine_desc: "點 💣：在燈的位置放地雷，第一隻踩到的蟲直接炸飛。",
    tool_gecko: "壁虎", tool_gecko_desc: "點 🦎：壁虎爬進來自己追蟲吃，最多吃 4 隻。",
    bug_snail: "蝸牛", bug_snail_desc: "殼很硬，要拍兩下。走很慢，但不會放棄。",
    bug_aphid: "蚜蟲群", bug_aphid_desc: "一次來四隻、跑很快。等牠們擠在一起，一拍清光。",
    bug_hopper: "蚱蜢", bug_hopper_desc: "會跳！只能趁牠停下來的時候拍。",
    bug_caterpillar: "毛毛蟲", bug_caterpillar_desc: "一爬上葉子幾乎馬上就咬，要先處理牠。",
    bug_boss: "天蛾女王 👑", bug_boss_desc: "第一朵花開時現身。要拍四下，咬一口扣兩片葉。",
    bonus_firefly: "螢火蟲", bonus_firefly_desc: "發光的朋友會飛過，拍到牠送你一個道具。",
    event_finale: "最後一夜", event_finale_desc: "所有的蟲一起來，女王會出現兩次。",
    chomp: "喀滋！", geckoArrives: "壁虎出動！", airborne: "牠在跳，等牠停下來！",
    fireflyGift: "螢火蟲送你", comboReward: "連擊獎勵",
    bossTitle: "天蛾女王來了！", bossSub: "拍四下才能趕走她，被咬一口扣兩片葉",
    teaserTitle: "明晚預告……",
    teaser_2: "有個背著硬殼的傢伙，正慢慢往這裡爬。",
    teaser_3: "遠處傳來嗡嗡聲，好多小小的，一起來。",
    teaser_4: "草叢裡有東西……會跳。",
    teaser_5: "一隻很會吃的小傢伙要來了。好像也有朋友會來幫忙。",
    teaser_6: "花香傳到了某個大傢伙那裡。非常大。",
    teaser_7: "最後一夜。所有的蟲都衝著花來了。",
    tipLose: "提示：道具每晚都會補滿，不用省著用！",
    langChip: "繁中",
    langName: "語言",
    gameCanvas: "遊戲畫面",
    tutorialHelp: "教學",
    helpSymbol: "玩法說明",
    muteOn: "聲音關閉",
    muteOff: "聲音開啟",
    title: "曇花一現",
    tutorialSkip: "點一下跳過", tutorialContinue: "點一下開始", tutorial1: "曇花怕光，燈移開它才會長", tutorial2: "蟲爬上葉子？用燈照到牠再拍", tutorialSteady: "燈要穩住才打得到，移太快會落空。", steadyDismiss: "點這裡繼續", steadyToast: "太快了！燈先停穩再點。",
    win: "兩朵曇花都開了！", firstBloom: "第一朵曇花開了！", moreBugs: "花香引來更多蟲……", lose: "被蟲吃光了", dawn: "天亮了，曇花沒開成", newBest: "新紀錄！", reviveOffer: "看廣告，多一片葉", reviveNo: "不用了",
    play: "開始",
    howTo: "七個夜晚，每晚開兩朵曇花。每晚都有新的蟲和新道具。",
    tooBright: "被照到了，長不動",
    nightLabel: "第 {n} 夜",
    nextNight: "前往第 {n} 夜",
    endingHeadline: "撐過七個夜晚，曇花終於一現！",
    endingLine: "你守住了它，卻沒有一直盯著它。",
    restartFromNight1: "從第 1 夜重新開始",
    replayNight7: "再玩第 7 夜",
    hudCombo: "連擊",
    score: "分數",
    time: "時間",
    result: "本局結束",
    best: "最高分",
    again: "再玩一次",
    adKicker: "假廣告測試",
    adBody: "這只是占位畫面。入口網站功能之後再接。",
    rewardedHint: "看一段假廣告，加 2 分",
    skipReward: "不用了",
    claimReward: "觀看",
  },
};

let lang = DEFAULT_LANG;
const listeners = new Set();

export function getLang() {
  return lang;
}

export function t(key) {
  const table = STRINGS[lang] || STRINGS[DEFAULT_LANG];
  return table[key] ?? STRINGS.en[key] ?? key;
}

export function formatNight(n, key = "nightLabel") {
  return t(key).replace("{n}", String(n));
}

export function setLang(next) {
  if (!SUPPORTED_LANGS.includes(next)) return lang;
  if (next === lang) return lang;
  lang = next;
  document.documentElement.lang = next === "zh-TW" ? "zh-Hant-TW" : "en";
  document.title = next === "zh-TW" ? "曇花一現 Night Bloom" : "Night Bloom 曇花一現";
  for (const fn of listeners) fn(lang);
  return lang;
}

export function toggleLang() {
  return setLang(lang === "en" ? "zh-TW" : "en");
}

export function onLangChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function applyLang(initial) {
  lang = "";
  setLang(SUPPORTED_LANGS.includes(initial) ? initial : DEFAULT_LANG);
}
