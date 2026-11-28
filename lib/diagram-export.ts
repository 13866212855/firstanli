import { saveAs } from 'file-saver';
import { UnitStructureDiagramData, BlackboardDiagramData } from '@/types/case-study';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapChineseText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const lines: string[] = [];
  let current = '';
  for (const char of text) {
    if (char === '\n') {
      lines.push(current);
      current = '';
      continue;
    }
    const test = current + char;
    if (ctx.measureText(test).width > maxWidth && current.length > 0) {
      lines.push(current);
      current = char;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function renderUnitDiagramCanvas(data: UnitStructureDiagramData): HTMLCanvasElement {
  // 2800 x 1560 px (~350-470 dpi at standard A4 embedded width)
  const W = 2800;
  const H = 1560;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Crisp white background for JPEG & print compatibility
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  // Outer subtle border frame
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, 32, 32, W - 64, H - 64, 28);
  ctx.stroke();

  // Header band
  ctx.fillStyle = '#F8FAFC';
  drawRoundedRect(ctx, 36, 36, W - 72, 160, 24);
  ctx.fill();

  ctx.fillStyle = '#0369A1';
  ctx.font = 'bold 42px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('单元内容结构图', W / 2, 102);

  ctx.fillStyle = '#334155';
  ctx.font = '28px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif';
  ctx.fillText(data.coreConcept || '', W / 2, 158);

  // Center Hub Node (Top-Center)
  const hubW = 1040;
  const hubH = 148;
  const hubX = (W - hubW) / 2;
  const hubY = 250;

  ctx.fillStyle = '#0284C7';
  drawRoundedRect(ctx, hubX, hubY, hubW, hubH, 24);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 44px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif';
  ctx.textAlign = 'center';
  const centerLines = wrapChineseText(ctx, data.centerTitle || '单元核心大概念', hubW - 80);
  if (centerLines.length === 1) {
    ctx.fillText(centerLines[0], W / 2, hubY + 88);
  } else {
    ctx.fillText(centerLines[0], W / 2, hubY + 64);
    ctx.fillText(centerLines[1], W / 2, hubY + 114);
  }

  // Branches row
  const branches = data.branches.slice(0, 5);
  const count = Math.max(branches.length, 1);
  const marginX = 90;
  const gap = 44;
  const totalAvailW = W - marginX * 2 - gap * (count - 1);
  const cardW = totalAvailW / count;
  const cardY = 510;
  const cardH = 770;

  const palette = [
    { accent: '#0284C7', tint: '#F0F9FF', border: '#BAE6FD' },
    { accent: '#0D9488', tint: '#F0FDFA', border: '#99F6E4' },
    { accent: '#2563EB', tint: '#EFF6FF', border: '#BFDBFE' },
    { accent: '#4F46E5', tint: '#EEF2FF', border: '#C7D2FE' },
    { accent: '#0369A1', tint: '#F0F9FF', border: '#BAE6FD' },
  ];

  // Connector bus line
  const busY = 448;
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(W / 2, hubY + hubH);
  ctx.lineTo(W / 2, busY);
  ctx.stroke();

  if (count > 1) {
    const firstCenterX = marginX + cardW / 2;
    const lastCenterX = marginX + (count - 1) * (cardW + gap) + cardW / 2;
    ctx.beginPath();
    ctx.moveTo(firstCenterX, busY);
    ctx.lineTo(lastCenterX, busY);
    ctx.stroke();
  }

  branches.forEach((branch, idx) => {
    const x = marginX + idx * (cardW + gap);
    const centerX = x + cardW / 2;
    const color = palette[idx % palette.length];

    // Vertical connector down to card
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(centerX, busY);
    ctx.lineTo(centerX, cardY);
    ctx.stroke();

    // Arrowhead
    ctx.fillStyle = '#64748B';
    ctx.beginPath();
    ctx.moveTo(centerX, cardY);
    ctx.lineTo(centerX - 12, cardY - 20);
    ctx.lineTo(centerX + 12, cardY - 20);
    ctx.closePath();
    ctx.fill();

    // Card body
    ctx.fillStyle = '#FFFFFF';
    drawRoundedRect(ctx, x, cardY, cardW, cardH, 20);
    ctx.fill();
    ctx.strokeStyle = color.border;
    ctx.lineWidth = 4;
    ctx.stroke();

    // Card header bar
    ctx.fillStyle = color.accent;
    drawRoundedRect(ctx, x, cardY, cardW, 92, 20);
    ctx.fill();
    ctx.fillRect(x, cardY + 60, cardW, 32);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 30px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(branch.lessonTag || `第${idx + 1}课`, centerX, cardY + 58);

    // Title
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 34px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif';
    const titleLines = wrapChineseText(ctx, branch.title, cardW - 48);
    let cursorY = cardY + 150;
    titleLines.slice(0, 2).forEach((line) => {
      ctx.fillText(line, centerX, cursorY);
      cursorY += 46;
    });

    // Divider
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 28, cardY + 245);
    ctx.lineTo(x + cardW - 28, cardY + 245);
    ctx.stroke();

    // Key points
    ctx.textAlign = 'left';
    ctx.font = '28px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif';
    let ptY = cardY + 305;
    branch.keyPoints.slice(0, 4).forEach((pt) => {
      ctx.fillStyle = color.accent;
      ctx.beginPath();
      ctx.arc(x + 42, ptY - 10, 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#334155';
      const lines = wrapChineseText(ctx, pt, cardW - 92);
      lines.slice(0, 2).forEach((l) => {
        ctx.fillText(l, x + 64, ptY);
        ptY += 42;
      });
      ptY += 20;
    });

    // Competency footer strip inside card
    ctx.fillStyle = color.tint;
    drawRoundedRect(ctx, x + 22, cardY + cardH - 135, cardW - 44, 108, 14);
    ctx.fill();
    ctx.fillStyle = color.accent;
    ctx.font = 'bold 26px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif';
    ctx.textAlign = 'center';
    const compLines = wrapChineseText(ctx, `素养落点：${branch.competencyTag}`, cardW - 72);
    compLines.slice(0, 2).forEach((l, li) => {
      ctx.fillText(l, centerX, cardY + cardH - 86 + li * 36);
    });

    // Horizontal progression arrow between cards
    if (idx < branches.length - 1) {
      const ax1 = x + cardW + 6;
      const ax2 = x + cardW + gap - 6;
      const ay = cardY + cardH / 2;
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(ax1, ay);
      ctx.lineTo(ax2, ay);
      ctx.stroke();
      ctx.fillStyle = '#94A3B8';
      ctx.beginPath();
      ctx.moveTo(ax2 + 4, ay);
      ctx.lineTo(ax2 - 14, ay - 11);
      ctx.lineTo(ax2 - 14, ay + 11);
      ctx.closePath();
      ctx.fill();
    }
  });

  // Bottom progression footer bar
  ctx.fillStyle = '#F1F5F9';
  drawRoundedRect(ctx, 90, 1340, W - 180, 128, 18);
  ctx.fill();
  ctx.fillStyle = '#1E293B';
  ctx.font = 'bold 30px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif';
  ctx.textAlign = 'center';
  const noteLines = wrapChineseText(
    ctx,
    `进阶逻辑主线：${data.progressionNote || '从情境认知到算法抽象，最终实现迁移创新'}`,
    W - 260
  );
  noteLines.slice(0, 2).forEach((l, i) => {
    ctx.fillText(l, W / 2, 1396 + i * 44);
  });

  return canvas;
}

export function renderBlackboardDiagramCanvas(data: BlackboardDiagramData): HTMLCanvasElement {
  const W = 2800;
  const H = 1560;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // White background for clean A4 print & DOCX integration
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, 32, 32, W - 64, H - 64, 28);
  ctx.stroke();

  // Header
  ctx.fillStyle = '#0F172A';
  drawRoundedRect(ctx, 64, 64, W - 128, 210, 22);
  ctx.fill();

  ctx.fillStyle = '#38BDF8';
  ctx.font = 'bold 28px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('课时板书思维路径图', W / 2, 118);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 46px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif';
  ctx.fillText(data.mainTitle || '课时板书设计', W / 2, 182);

  ctx.fillStyle = '#BAE6FD';
  ctx.font = '28px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif';
  ctx.fillText(`核心驱动问题：${data.drivingQuestion || ''}`, W / 2, 240);

  // Stage columns
  const cols = data.columns.slice(0, 4);
  const count = Math.max(cols.length, 1);
  const marginX = 80;
  const gap = 54;
  const colW = (W - marginX * 2 - gap * (count - 1)) / count;
  const colY = 330;
  const colH = 950;

  const colColors = ['#0284C7', '#0D9488', '#2563EB', '#4F46E5'];

  cols.forEach((col, idx) => {
    const x = marginX + idx * (colW + gap);
    const accent = colColors[idx % colColors.length];

    // Stage container
    ctx.fillStyle = '#F8FAFC';
    drawRoundedRect(ctx, x, colY, colW, colH, 20);
    ctx.fill();
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Stage Title Badge
    ctx.fillStyle = accent;
    drawRoundedRect(ctx, x + 24, colY + 28, colW - 48, 86, 14);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 34px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(col.stageTitle, x + colW / 2, colY + 84);

    // Nodes stack
    const nodes = col.nodes.slice(0, 4);
    const nodeStartY = colY + 160;
    const nodeGap = 40;
    const nodeH = 148;

    nodes.forEach((nodeText, nIdx) => {
      const ny = nodeStartY + nIdx * (nodeH + nodeGap);

      ctx.fillStyle = '#FFFFFF';
      drawRoundedRect(ctx, x + 32, ny, colW - 64, nodeH, 16);
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = '#0F172A';
      ctx.font = '30px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif';
      ctx.textAlign = 'center';
      const lines = wrapChineseText(ctx, nodeText, colW - 110);
      if (lines.length === 1) {
        ctx.fillText(lines[0], x + colW / 2, ny + 86);
      } else {
        ctx.fillText(lines[0], x + colW / 2, ny + 64);
        ctx.fillText(lines[1], x + colW / 2, ny + 106);
      }

      // Down arrow to next node
      if (nIdx < nodes.length - 1) {
        const ax = x + colW / 2;
        const ay1 = ny + nodeH;
        const ay2 = ny + nodeH + nodeGap;
        ctx.strokeStyle = '#64748B';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(ax, ay1);
        ctx.lineTo(ax, ay2 - 8);
        ctx.stroke();
        ctx.fillStyle = '#64748B';
        ctx.beginPath();
        ctx.moveTo(ax, ay2);
        ctx.lineTo(ax - 10, ay2 - 16);
        ctx.lineTo(ax + 10, ay2 - 16);
        ctx.closePath();
        ctx.fill();
      }
    });

    // Right arrow to next stage column
    if (idx < cols.length - 1) {
      const sx1 = x + colW + 8;
      const sx2 = x + colW + gap - 8;
      const sy = colY + colH / 2;
      ctx.strokeStyle = '#0284C7';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(sx1, sy);
      ctx.lineTo(sx2 - 10, sy);
      ctx.stroke();
      ctx.fillStyle = '#0284C7';
      ctx.beginPath();
      ctx.moveTo(sx2 + 2, sy);
      ctx.lineTo(sx2 - 18, sy - 14);
      ctx.lineTo(sx2 - 18, sy + 14);
      ctx.closePath();
      ctx.fill();
    }
  });

  // Core takeaway bar
  ctx.fillStyle = '#EFF6FF';
  drawRoundedRect(ctx, 80, 1332, W - 160, 136, 20);
  ctx.fill();
  ctx.strokeStyle = '#93C5FD';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#1E3A8A';
  ctx.font = 'bold 34px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif';
  ctx.textAlign = 'center';
  const takeawayLines = wrapChineseText(
    ctx,
    `课堂思维凝练：${data.coreTakeaway || ''}`,
    W - 240
  );
  takeawayLines.slice(0, 2).forEach((l, i) => {
    ctx.fillText(l, W / 2, 1390 + i * 46);
  });

  return canvas;
}

export async function canvasToJpgBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('无法导出 JPG 图片'));
      },
      'image/jpeg',
      0.95
    );
  });
}

export async function renderUnitDiagramJpgBytes(
  data: UnitStructureDiagramData
): Promise<Uint8Array> {
  const canvas = renderUnitDiagramCanvas(data);
  const blob = await canvasToJpgBlob(canvas);
  const buf = await blob.arrayBuffer();
  return new Uint8Array(buf);
}

export async function renderBlackboardDiagramJpgBytes(
  data: BlackboardDiagramData
): Promise<Uint8Array> {
  const canvas = renderBlackboardDiagramCanvas(data);
  const blob = await canvasToJpgBlob(canvas);
  const buf = await blob.arrayBuffer();
  return new Uint8Array(buf);
}

export async function downloadUnitDiagramJpg(
  data: UnitStructureDiagramData,
  filename = '单元结构图_300dpi.jpg'
) {
  const canvas = renderUnitDiagramCanvas(data);
  const blob = await canvasToJpgBlob(canvas);
  saveAs(blob, filename);
}

export async function downloadBlackboardDiagramJpg(
  data: BlackboardDiagramData,
  filename = '板书设计图_300dpi.jpg'
) {
  const canvas = renderBlackboardDiagramCanvas(data);
  const blob = await canvasToJpgBlob(canvas);
  saveAs(blob, filename);
}
