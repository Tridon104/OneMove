import {saveMobile} from "@/lib/mobile-ads";
import { RATED_CUP_START } from "./schedule";
import type { Invite } from "./challenge";
import { clock, cupPoints } from "./cup";
import { labels, type Language } from "./language";

async function raster(svg: SVGSVGElement, width: number, height: number) {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.setAttribute("width", String(width));
  copy.setAttribute("height", String(height));
  const image = new Image();
  image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(copy));
  await image.decode();
  return image;
}

// Export at a fixed 4:5 ratio regardless of the viewport, with no external image requests.
export async function saveScorecard(source: HTMLElement, invite: Invite, language: Language) {
  const [pico, qr] = source.querySelectorAll("svg");
  const [mascot, code] = await Promise.all([raster(pico, 445, 454), raster(qr, 312, 312), document.fonts.ready]);
  const t = labels(language);
  const { date, kind, round } = invite;
  const cup = kind === "cup";
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const c = canvas.getContext("2d")!;
  function box(x: number, y: number, width: number, height: number, radius: number, color: string) {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x, y, width, height, radius);
    c.fill();
  }
  function text(value: string, x: number, y: number, size: number, color: string, maxWidth: number, body = false) {
    c.fillStyle = color;
    c.font = body ? '850 ' + size + 'px "Nunito Variable", sans-serif' : '620 ' + size + 'px "Fredoka Variable", sans-serif';
    c.fillText(value, x, y, maxWidth);
  }
  const sky = c.createLinearGradient(0, 0, 920, 1220);
  sky.addColorStop(0, cup ? "#352e87" : "#075975");
  sky.addColorStop(1, cup ? "#8f72ff" : "#02b8a0");
  c.fillStyle = sky;
  c.fillRect(0, 0, 1080, 1350);
  c.fillStyle = "#ffffff12";
  c.beginPath();
  c.moveTo(0, 660);
  c.quadraticCurveTo(220, 520, 530, 643);
  c.quadraticCurveTo(790, 760, 1080, 444);
  c.lineTo(1080, 1350);
  c.lineTo(0, 1350);
  c.fill();
  for (const [x,y,size] of [[552,194,16],[989,236,21],[591,390,12],[704,289,20],[961,652,13],[230,681,16],[489,57,9]]) {
    c.fillStyle = "#fff1ab";
    c.beginPath();
    for (let n = 0; n < 8; n++) {
      const r = n % 2 ? size * .39 : size;
      c.lineTo(x + r * Math.cos(n * Math.PI / 4), y + r * Math.sin(n * Math.PI / 4));
    }
    c.fill();
  }
  text("ChessFive", 76, 125, 68, "#ffffff", 378);
  const when = new Date(date + "T00:00:00Z").toLocaleDateString(language === "it" ? "it-IT" : "en-US",
    {day:"numeric", month:"long", year:"numeric", timeZone:"UTC"});
  c.textAlign = "right";
  text(when, 1004, 117, 37, "#fafaff", 480, true);
  c.textAlign = "left";
  text(cup ? t("Coppa Pico", "Pico Cup") : t("Sfida del giorno", "Daily Five"), 77, 302, 81, "white", 530);
  text(round.hits + "/" + round.marks.length, 65, 531, 226, "#ffe06c", 520);
  text(round.ms ? clock(round.ms) : t("Al primo colpo", "On the first try"), 82, 614, cup ? 66 : 51, "#f5f8ff", 480);
  if (cup && date >= RATED_CUP_START) text(cupPoints(round.marks) + t(" punti", " points"), 82, 684, 50, "white", 480);
  c.fillStyle = "#1915524d";
  c.beginPath();
  c.ellipse(801, 670, 174, 28, 0, 0, 2 * Math.PI);
  c.fill();
  c.drawImage(mascot, 579, 228);
  box(60, 744, 960, 164, 46, "#ffffff30");
  const n = round.marks.length;
  const width = (888 - (n - 1) * 16) / n;
  round.marks.forEach((hit,i) => {
    const x = 96 + i * (width + 16);
    const mid = x + width / 2;
    box(x, 786, width, 90, 24, hit ? "#008b77" : cup ? "#c64361" : "#da931b");
    box(x, 777, width, 90, 24, hit ? "#10d4a0" : cup ? "#fa6f82" : "#ffe06c");
    c.lineCap = c.lineJoin = "round";
    c.lineWidth = 12;
    c.strokeStyle = hit || cup ? "#fff" : "#a6681c";
    c.beginPath();
    if (hit) {
      c.moveTo(mid - 20, 821); c.lineTo(mid - 6, 835); c.lineTo(mid + 21, 806);
    } else if (cup) {
      c.moveTo(mid - 16, 806); c.lineTo(mid + 16, 838);
      c.moveTo(mid + 16, 806); c.lineTo(mid - 16, 838);
    } else {
      c.moveTo(mid - 17, 822); c.lineTo(mid + 17, 822);
    }
    c.stroke();
  });
  box(60, 952, 960, 332, 48, "#ffffff");
  text(t("Mi batti?", "Can you beat me?"), 104, 1083, 69, "#213955", 568);
  text(t("Inquadra il QR e gioca", "Scan to play the same"), 106, 1152, 39, "#516881", 548, true);
  text(t("le stesse posizioni.", "chess puzzles."), 106, 1205, 39, "#516881", 548, true);
  c.drawImage(code, 682, 962);
  const file = await new Promise<Blob>((resolve,reject) =>
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("PNG")), "image/png"));
  if(saveMobile(file))return;
  const url=URL.createObjectURL(file);
  const link = document.createElement("a");
  link.download = "ChessFive-" + kind + "-" + date + ".png";
  link.href = url;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
