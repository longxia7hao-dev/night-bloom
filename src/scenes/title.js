import { drawArt } from "../art.js";
import { tuning } from "../game/tuning.js";
import { t } from "../i18n.js";

export function createTitleScene(app) {
  let spark = { x: 0, y: 0, t: 0 };
  let playBtn, help;

  function layout() {
    const { w, h } = app.size();
    spark.x = w * 0.5;
    spark.y = h * (w > h ? 0.42 : 0.4);
  }

  function goPlay() {
    app.audio.resume();
    app.scenes.change(app.save.tutorialSeen ? app.makePlay() : app.makeTutorial());
  }

  return {
    name: "title",
    enter() {
      layout();
      app.hud.center.innerHTML = "";
      app.hud.bottom.innerHTML = "";
      playBtn = document.createElement("button");
      playBtn.className = "btn";
      playBtn.dataset.role = "play";
      playBtn.addEventListener("click", goPlay);
      app.hud.bottom.appendChild(playBtn);
      help = document.createElement("button");
      help.className = "btn"; help.dataset.role = "tutorial";
      help.addEventListener("click", () => app.scenes.change(app.makeTutorial()));
      app.hud.bottom.appendChild(help);
      this.syncText();
    },
    syncText() {
      if (playBtn) playBtn.textContent = t("play");
      if (help) { help.textContent = t("helpSymbol"); help.setAttribute("aria-label", t("tutorialHelp")); }
    },
    leave() {
      app.hud.bottom.innerHTML = "";
    },
    onResize() {
      layout();
    },
    update(dt) {
      spark.t += Math.min(dt, tuning.sim.maxDt);
    },
    draw(ctx, size) {
      const { w, h } = size;
      drawArt(ctx, w > h ? "bg_landscape" : "bg_portrait", 0, 0, w, h);

      const pulse = 22 + Math.sin(spark.t * 3) * 6;
      ctx.beginPath();
      ctx.arc(spark.x, spark.y, pulse + 16, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(124, 224, 195, 0.12)";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(spark.x, spark.y, pulse, 0, Math.PI * 2);
      ctx.fillStyle = "#f4c15d";
      ctx.fill();
      drawArt(ctx, "icon_lamp", spark.x - 64, spark.y - 64, 128, 128);

      ctx.fillStyle = "#f3efe6";
      ctx.textAlign = "center";
      ctx.font = `700 ${w > h ? 52 : 58}px system-ui, "Noto Sans CJK TC", sans-serif`;
      ctx.fillText(t("title"), w / 2, spark.y - 120);
      ctx.fillStyle = "#9aa3b5";
      ctx.font = `400 ${w > h ? 20 : 22}px system-ui, "Noto Sans CJK TC", sans-serif`;

    },
  };
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(" ");
  // Chinese has no spaces; split by length if needed.
  const chunks = words.length > 1 ? words : breakChars(text, 16);
  let line = "";
  let yy = y;
  for (const word of chunks) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, yy);
}

function breakChars(text, n) {
  if (text.length <= n) return [text];
  const out = [];
  for (let i = 0; i < text.length; i += n) out.push(text.slice(i, i + n));
  return out;
}
