// 账单分享图共用画布助手：详情页与未结清页共用，
// 字体/基线/默认颜色由调用方传入，保持各自原有绘制效果。

export type BillCanvasContext = {
  font: unknown;
  fillStyle: unknown;
  strokeStyle: unknown;
  textAlign: unknown;
  textBaseline: unknown;
  lineWidth: unknown;
  fillText: (text: string, x: number, y: number) => void;
  beginPath: () => void;
  moveTo: (x: number, y: number) => void;
  lineTo: (x: number, y: number) => void;
  arcTo: (x1: number, y1: number, x2: number, y2: number, radius: number) => void;
  closePath: () => void;
  fill: () => void;
  stroke: () => void;
  scale: (x: number, y: number) => void;
  fillRect: (x: number, y: number, width: number, height: number) => void;
};

export type BillCanvasNode = {
  width: number;
  height: number;
  getContext: (type: "2d") => BillCanvasContext;
};

export function createBillCanvas(
  ctx: BillCanvasContext,
  options: {
    textColor: string;
    lineColor: string;
    fontFamily: string;
    textBaseline: string;
  },
) {
  const { textColor, lineColor, fontFamily, textBaseline } = options;

  function drawLine(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color = lineColor,
    lineWidth = 1,
  ) {
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function drawText(
    text: string,
    x: number,
    y: number,
    size: number,
    color = textColor,
    weight = "normal",
    align: CanvasTextAlign = "left",
  ) {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px ${fontFamily}`;
    ctx.textAlign = align;
    ctx.textBaseline = textBaseline;
    ctx.fillText(String(text), x, y);
  }

  function drawRoundRect(
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    fill: string,
  ) {
    ctx.fillStyle = fill;
    ctx.beginPath();

    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);

    ctx.closePath();
    ctx.fill();
  }

  return { drawText, drawLine, drawRoundRect };
}
