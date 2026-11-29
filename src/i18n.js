import { DEFAULT_LANG, SUPPORTED_LANGS } from "./config.js";

export const STRINGS = {
  en: {
    pause: "Pause", resume: "Resume",
    langChip: "English",
    langName: "Language",
    gameCanvas: "Game canvas",
    tutorialHelp: "Tutorial",
    helpSymbol: "?",
    muteOn: "Sound off",
    muteOff: "Sound on",
    title: "One Lamp",
    tutorialSkip: "Tap to skip", tutorialContinue: "Tap to play", tutorial1: "Light off the plant — it grows", tutorial2: "Light on a bug — tap it", tutorialSteady: "Hold the light still to swat — too fast and it misses.", steadyDismiss: "Tap here to continue", steadyToast: "Too fast! Hold the light still, then tap.",
    win: "It bloomed!", lose: "The bugs won", dawn: "Dawn broke before it bloomed", newBest: "New best!", reviveOffer: "Watch an ad for +1 leaf", reviveNo: "No thanks",
    play: "Play",
    howTo: "Tap the moving spark. One short round.",
    nightLabel: "Night {n}",
    nextNight: "Go to Night {n}",
    endingHeadline: "All seven nights — it made it!",
    endingLine: "You kept the lamp steady to the end.",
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
    langChip: "繁中",
    langName: "語言",
    gameCanvas: "遊戲畫面",
    tutorialHelp: "教學",
    helpSymbol: "?",
    muteOn: "聲音關閉",
    muteOff: "聲音開啟",
    title: "別盯著它長",
    tutorialSkip: "點一下跳過", tutorialContinue: "點一下開始", tutorial1: "燈移開，植物才會長", tutorial2: "燈照到蟲，就拍它", tutorialSteady: "燈要穩住才打得到，移太快會落空。", steadyDismiss: "點這裡繼續", steadyToast: "太快了！燈先停穩再點。",
    win: "開花了！", lose: "被蟲吃光了", dawn: "天亮了，還沒開花", newBest: "新紀錄！", reviveOffer: "看廣告，多一片葉", reviveNo: "不用了",
    play: "開始",
    howTo: "點移動中的光點。一局很短。",
    nightLabel: "第 {n} 夜",
    nextNight: "前往第 {n} 夜",
    endingHeadline: "七個夜晚都撐過了，它開花了！",
    endingLine: "你把燈穩穩守到最後。",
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
