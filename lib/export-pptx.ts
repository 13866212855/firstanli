import PptxGenJS from 'pptxgenjs';
import { saveAs } from 'file-saver';
import {
  PptDeckData,
  TeacherBasicInfo,
  TeachingInspiration,
  buildOfficialFilenames,
} from '@/types/case-study';

export async function buildPptxDeckBlob(
  basicInfo: TeacherBasicInfo,
  inspiration: TeachingInspiration,
  deck: PptDeckData
): Promise<{ filename: string; blob: Blob }> {
  const filenames = buildOfficialFilenames(basicInfo, inspiration);
  const pptx = new PptxGenJS();

  pptx.layout = 'LAYOUT_WIDE'; // 13.333 x 7.5 inches (16:9)
  pptx.author = basicInfo.teacherName || '初中信息科技教师';
  pptx.company = basicInfo.schoolName;
  pptx.title = deck.deckTitle || inspiration.caseTitle;

  const THEME = {
    navy: '0F172A',
    sky: '0284C7',
    skyLight: 'E0F2FE',
    slateBg: 'F8FAFC',
    border: 'CBD5E1',
    textMain: '1E293B',
    textMuted: '475569',
    teal: '0D9488',
    white: 'FFFFFF',
  };

  deck.slides.forEach((slideData, idx) => {
    const slide = pptx.addSlide();

    if (idx === 0 || slideData.layoutType === '封面页') {
      // High-contrast EdTech Cover Slide
      slide.background = { color: THEME.navy };
      slide.addShape(pptx.ShapeType.rect, {
        x: 0,
        y: 0,
        w: 0.35,
        h: 7.5,
        fill: { color: THEME.sky },
      });

      slide.addText(
        `${basicInfo.textbookVersion} ${basicInfo.gradeBook} · ${basicInfo.topic}`,
        {
          x: 0.9,
          y: 1.2,
          w: 11,
          h: 0.5,
          fontSize: 16,
          color: '38BDF8',
          bold: true,
          fontFace: 'Microsoft YaHei',
        }
      );

      slide.addText(slideData.title || inspiration.caseTitle, {
        x: 0.9,
        y: 1.9,
        w: 11.2,
        h: 1.8,
        fontSize: 34,
        color: THEME.white,
        bold: true,
        fontFace: 'Microsoft YaHei',
        valign: 'top',
      });

      slide.addText(slideData.subtitle || inspiration.lessonName, {
        x: 0.9,
        y: 3.9,
        w: 10.5,
        h: 0.8,
        fontSize: 20,
        color: 'CBD5E1',
        fontFace: 'Microsoft YaHei',
      });

      slide.addShape(pptx.ShapeType.line, {
        x: 0.9,
        y: 5.1,
        w: 4.5,
        h: 0,
        line: { color: THEME.sky, width: 2.5 },
      });

      slide.addText(
        `授课教师：${basicInfo.teacherName || '教师姓名'}    工作单位：${basicInfo.schoolName}`,
        {
          x: 0.9,
          y: 5.45,
          w: 11,
          h: 0.6,
          fontSize: 16,
          color: 'E2E8F0',
          fontFace: 'Microsoft YaHei',
        }
      );
    } else {
      // Clean Content Slide
      slide.background = { color: THEME.slateBg };

      // Top Header Bar
      slide.addShape(pptx.ShapeType.rect, {
        x: 0,
        y: 0,
        w: 13.333,
        h: 1.05,
        fill: { color: THEME.white },
        line: { color: THEME.border, width: 1 },
      });

      slide.addShape(pptx.ShapeType.rect, {
        x: 0,
        y: 0,
        w: 0.18,
        h: 1.05,
        fill: { color: THEME.sky },
      });

      slide.addText(`${slideData.layoutType}`, {
        x: 0.5,
        y: 0.14,
        w: 3.5,
        h: 0.28,
        fontSize: 11,
        color: THEME.sky,
        bold: true,
        fontFace: 'Microsoft YaHei',
      });

      slide.addText(slideData.title, {
        x: 0.5,
        y: 0.4,
        w: 10.8,
        h: 0.55,
        fontSize: 22,
        color: THEME.navy,
        bold: true,
        fontFace: 'Microsoft YaHei',
      });

      slide.addText(`${slideData.slideNumber} / ${deck.slides.length}`, {
        x: 11.8,
        y: 0.35,
        w: 1.1,
        h: 0.4,
        fontSize: 12,
        color: THEME.textMuted,
        align: 'right',
        fontFace: 'Microsoft YaHei',
      });

      // Subtitle banner if present
      if (slideData.subtitle) {
        slide.addText(slideData.subtitle, {
          x: 0.6,
          y: 1.25,
          w: 12.1,
          h: 0.45,
          fontSize: 15,
          color: THEME.teal,
          bold: true,
          fontFace: 'Microsoft YaHei',
        });
      }

      // Left Zone: Concise Bullet Cards (no wall of text)
      const bulletStartY = slideData.subtitle ? 1.85 : 1.4;
      const cardCount = Math.max(slideData.bulletPoints.length, 1);
      const cardGap = 0.18;
      const availH = 6.75 - bulletStartY;
      const cardH = Math.min(1.1, (availH - (cardCount - 1) * cardGap) / cardCount);

      slideData.bulletPoints.slice(0, 5).forEach((bp, bIdx) => {
        const y = bulletStartY + bIdx * (cardH + cardGap);
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 0.6,
          y,
          w: 7.1,
          h: cardH,
          fill: { color: THEME.white },
          line: { color: THEME.border, width: 1 },
          rectRadius: 0.08,
        });
        slide.addShape(pptx.ShapeType.roundRect, {
          x: 0.78,
          y: y + cardH / 2 - 0.18,
          w: 0.36,
          h: 0.36,
          fill: { color: THEME.skyLight },
          rectRadius: 0.06,
        });
        slide.addText(`${bIdx + 1}`, {
          x: 0.78,
          y: y + cardH / 2 - 0.18,
          w: 0.36,
          h: 0.36,
          fontSize: 13,
          color: THEME.sky,
          bold: true,
          align: 'center',
          valign: 'middle',
          fontFace: 'Microsoft YaHei',
        });
        slide.addText(bp, {
          x: 1.28,
          y: y + 0.06,
          w: 6.25,
          h: cardH - 0.12,
          fontSize: 16,
          color: THEME.textMain,
          valign: 'middle',
          fontFace: 'Microsoft YaHei',
        });
      });

      // Right Zone: Visual Layout Hint + Image Placeholder Box
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 8.05,
        y: bulletStartY,
        w: 4.68,
        h: 2.1,
        fill: { color: THEME.white },
        line: { color: THEME.sky, width: 1.2 },
        rectRadius: 0.1,
      });
      slide.addText('【图示 / 任务布局提示】', {
        x: 8.25,
        y: bulletStartY + 0.15,
        w: 4.3,
        h: 0.35,
        fontSize: 13,
        color: THEME.sky,
        bold: true,
        fontFace: 'Microsoft YaHei',
      });
      slide.addText(slideData.visualHint || '结合课堂流程图与学生任务卡片展示', {
        x: 8.25,
        y: bulletStartY + 0.55,
        w: 4.3,
        h: 1.4,
        fontSize: 14,
        color: THEME.textMain,
        valign: 'top',
        fontFace: 'Microsoft YaHei',
      });

      const imgBoxY = bulletStartY + 2.3;
      const imgBoxH = Math.max(2.1, 6.75 - imgBoxY);
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 8.05,
        y: imgBoxY,
        w: 4.68,
        h: imgBoxH,
        fill: { color: 'EFF6FF' },
        line: { color: '93C5FD', width: 1.5, dashType: 'dash' },
        rectRadius: 0.1,
      });
      slide.addText('【配图建议占位框】', {
        x: 8.25,
        y: imgBoxY + 0.2,
        w: 4.3,
        h: 0.35,
        fontSize: 13,
        color: '1D4ED8',
        bold: true,
        align: 'center',
        fontFace: 'Microsoft YaHei',
      });
      slide.addText(slideData.imagePlaceholderDesc || '建议插入真实课堂实践或硬件连接高清图（JPG）', {
        x: 8.3,
        y: imgBoxY + 0.65,
        w: 4.2,
        h: imgBoxH - 0.85,
        fontSize: 13,
        color: THEME.textMuted,
        align: 'center',
        valign: 'middle',
        fontFace: 'Microsoft YaHei',
      });

      // Footer
      slide.addText(`${inspiration.caseTitle} · ${basicInfo.schoolName}`, {
        x: 0.6,
        y: 7.02,
        w: 12.1,
        h: 0.32,
        fontSize: 10,
        color: '94A3B8',
        fontFace: 'Microsoft YaHei',
      });
    }

    // Speaker Notes (mandatory on every slide)
    if (slideData.speakerNotes) {
      slide.addNotes(`【教师演讲者备注与课堂引导语】\n${slideData.speakerNotes}`);
    }
  });

  const blob = (await pptx.write({ outputType: 'blob' })) as Blob;
  return { filename: filenames.pptPptx, blob };
}

export async function exportPptxDeck(
  basicInfo: TeacherBasicInfo,
  inspiration: TeachingInspiration,
  deck: PptDeckData
) {
  const { filename, blob } = await buildPptxDeckBlob(basicInfo, inspiration, deck);
  saveAs(blob, filename);
}
