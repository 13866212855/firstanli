import {
  AlignmentType,
  BorderStyle,
  Document,
  ImageRun,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from 'docx';
import { saveAs } from 'file-saver';
import {
  LessonDesignData,
  TeacherBasicInfo,
  TeachingInspiration,
  UnitPlanData,
  WorksheetData,
  buildOfficialFilenames,
} from '@/types/case-study';
import {
  renderBlackboardDiagramJpgBytes,
  renderUnitDiagramJpgBytes,
} from '@/lib/diagram-export';

// Official A4 size & Word "常规" margins in twips
const A4_PAGE_CONFIG = {
  page: {
    size: {
      width: 11906,
      height: 16838,
    },
    margin: {
      top: 1440,
      bottom: 1440,
      left: 1800,
      right: 1800,
    },
  },
};

const CONTENT_WIDTH_DXA = 8306; // 11906 - 1800 * 2

const TABLE_BORDERS = {
  top: { style: BorderStyle.SINGLE, size: 6, color: '334155' },
  bottom: { style: BorderStyle.SINGLE, size: 6, color: '334155' },
  left: { style: BorderStyle.SINGLE, size: 6, color: '334155' },
  right: { style: BorderStyle.SINGLE, size: 6, color: '334155' },
  insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: '64748B' },
  insideVertical: { style: BorderStyle.SINGLE, size: 4, color: '64748B' },
};

function makeRun(
  text: string,
  opts: { bold?: boolean; size?: number; color?: string; font?: string } = {}
) {
  return new TextRun({
    text: text || '',
    bold: opts.bold ?? false,
    size: opts.size ?? 22, // 11pt = 22 half-points
    color: opts.color ?? '1E293B',
    font: {
      name: opts.font ?? 'SimSun',
      eastAsia: opts.font ?? 'SimSun',
    },
  });
}

function makeHeading1(text: string) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 120, after: 240, line: 360 },
    children: [
      makeRun(text, {
        bold: true,
        size: 32, // 16pt
        color: '0F172A',
        font: 'SimHei',
      }),
    ],
  });
}

function makeSectionTitle(text: string) {
  return new Paragraph({
    spacing: { before: 240, after: 120, line: 340 },
    children: [
      makeRun(text, {
        bold: true,
        size: 26, // 13pt
        color: '0369A1',
        font: 'SimHei',
      }),
    ],
  });
}

function makeSubTitle(text: string) {
  return new Paragraph({
    spacing: { before: 160, after: 80, line: 320 },
    children: [
      makeRun(text, {
        bold: true,
        size: 23,
        color: '0F172A',
        font: 'SimHei',
      }),
    ],
  });
}

function makeBodyPara(text: string, indent = true) {
  const lines = (text || '').split('\n');
  return lines.map(
    (line) =>
      new Paragraph({
        spacing: { before: 40, after: 80, line: 360 },
        indent: indent ? { firstLine: 440 } : undefined,
        children: [makeRun(line)],
      })
  );
}

function makeLabelPara(label: string, content: string) {
  return new Paragraph({
    spacing: { before: 60, after: 80, line: 360 },
    children: [
      makeRun(label, { bold: true, font: 'SimHei', color: '0F172A' }),
      makeRun(content),
    ],
  });
}

function makeCell(
  content: string | Paragraph[],
  widthDxa: number,
  opts: { header?: boolean; shading?: string; align?: (typeof AlignmentType)[keyof typeof AlignmentType] } = {}
) {
  const paragraphs =
    typeof content === 'string'
      ? content.split('\n').map(
          (line) =>
            new Paragraph({
              alignment: opts.align ?? AlignmentType.LEFT,
              spacing: { before: 40, after: 40, line: 300 },
              children: [
                makeRun(line, {
                  bold: opts.header,
                  size: opts.header ? 21 : 20,
                  color: opts.header ? '0F172A' : '1E293B',
                  font: opts.header ? 'SimHei' : 'SimSun',
                }),
              ],
            })
        )
      : content;

  return new TableCell({
    width: { size: widthDxa, type: WidthType.DXA },
    verticalAlign: VerticalAlign.CENTER,
    margins: { top: 100, bottom: 100, left: 120, right: 120 },
    shading: opts.shading
      ? { fill: opts.shading, type: ShadingType.CLEAR }
      : opts.header
        ? { fill: 'EFF6FF', type: ShadingType.CLEAR }
        : undefined,
    children: paragraphs,
  });
}

// 1. 构建 / 导出《基本信息表》
export async function buildBasicInfoDocxBlob(
  basicInfo: TeacherBasicInfo,
  inspiration: TeachingInspiration
): Promise<{ filename: string; blob: Blob }> {
  const filenames = buildOfficialFilenames(basicInfo, inspiration);

  const col1 = 2100;
  const col2 = 2050;
  const col3 = 1950;
  const col4 = CONTENT_WIDTH_DXA - col1 - col2 - col3;

  const publishedText =
    basicInfo.hasPublishedBefore === '是'
      ? `☑是（活动/刊物名称：${basicInfo.publishedDetail || '未填写'}）   □否`
      : `□是   ☑否`;

  // Build explicit Table with clean columnSpan declarations
  const fixedTable = new Table({
    width: { size: CONTENT_WIDTH_DXA, type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    borders: TABLE_BORDERS,
    rows: [
      new TableRow({
        children: [
          makeCell('教师姓名', col1, { header: true, align: AlignmentType.CENTER }),
          makeCell(basicInfo.teacherName || '（请填写）', col2),
          makeCell('所在地区', col3, { header: true, align: AlignmentType.CENTER }),
          makeCell(`${basicInfo.province} ${basicInfo.city}`, col4),
        ],
      }),
      new TableRow({
        children: [
          makeCell('工作单位', col1, { header: true, align: AlignmentType.CENTER }),
          new TableCell({
            columnSpan: 3,
            width: { size: col2 + col3 + col4, type: WidthType.DXA },
            margins: { top: 100, bottom: 100, left: 120, right: 120 },
            children: [new Paragraph({ children: [makeRun(basicInfo.schoolName)] })],
          }),
        ],
      }),
      new TableRow({
        children: [
          makeCell('职称/职务', col1, { header: true, align: AlignmentType.CENTER }),
          makeCell(basicInfo.jobTitle, col2),
          makeCell('联系电话', col3, { header: true, align: AlignmentType.CENTER }),
          makeCell(basicInfo.phone || ' ', col4),
        ],
      }),
      new TableRow({
        children: [
          makeCell('电子邮箱', col1, { header: true, align: AlignmentType.CENTER }),
          makeCell(basicInfo.email || ' ', col2),
          makeCell('邮政编码', col3, { header: true, align: AlignmentType.CENTER }),
          makeCell(basicInfo.postalCode || ' ', col4),
        ],
      }),
      new TableRow({
        children: [
          makeCell('联系地址', col1, { header: true, align: AlignmentType.CENTER }),
          new TableCell({
            columnSpan: 3,
            width: { size: col2 + col3 + col4, type: WidthType.DXA },
            margins: { top: 100, bottom: 100, left: 120, right: 120 },
            children: [new Paragraph({ children: [makeRun(basicInfo.address || ' ')] })],
          }),
        ],
      }),
      new TableRow({
        children: [
          makeCell('申报学段及学科', col1, { header: true, align: AlignmentType.CENTER }),
          makeCell(`${basicInfo.stage} · 信息科技`, col2),
          makeCell('教材与年级', col3, { header: true, align: AlignmentType.CENTER }),
          makeCell(`${basicInfo.textbookVersion} ${basicInfo.gradeBook}`, col4),
        ],
      }),
      new TableRow({
        children: [
          makeCell('案例名称', col1, { header: true, align: AlignmentType.CENTER }),
          new TableCell({
            columnSpan: 3,
            width: { size: col2 + col3 + col4, type: WidthType.DXA },
            margins: { top: 100, bottom: 100, left: 120, right: 120 },
            children: [
              new Paragraph({ children: [makeRun(inspiration.caseTitle, { bold: true })] }),
            ],
          }),
        ],
      }),
      new TableRow({
        children: [
          makeCell('所属专题', col1, { header: true, align: AlignmentType.CENTER }),
          new TableCell({
            columnSpan: 3,
            width: { size: col2 + col3 + col4, type: WidthType.DXA },
            margins: { top: 100, bottom: 100, left: 120, right: 120 },
            children: [new Paragraph({ children: [makeRun(basicInfo.topic)] })],
          }),
        ],
      }),
      new TableRow({
        children: [
          makeCell('是否曾发表或参加其他遴选活动', col1, {
            header: true,
            align: AlignmentType.CENTER,
          }),
          new TableCell({
            columnSpan: 3,
            width: { size: col2 + col3 + col4, type: WidthType.DXA },
            margins: { top: 100, bottom: 100, left: 120, right: 120 },
            children: [new Paragraph({ children: [makeRun(publishedText)] })],
          }),
        ],
      }),
      new TableRow({
        children: [
          makeCell('其他参与教师及工作单位', col1, {
            header: true,
            align: AlignmentType.CENTER,
          }),
          new TableCell({
            columnSpan: 3,
            width: { size: col2 + col3 + col4, type: WidthType.DXA },
            margins: { top: 100, bottom: 100, left: 120, right: 120 },
            children: [
              new Paragraph({
                children: [
                  makeRun(
                    basicInfo.coTeachers || '无（单人独立申报；如多人合作仅由一人提交）'
                  ),
                ],
              }),
            ],
          }),
        ],
      }),
      new TableRow({
        children: [
          makeCell('学校意见', col1, { header: true, align: AlignmentType.CENTER }),
          new TableCell({
            columnSpan: 3,
            width: { size: col2 + col3 + col4, type: WidthType.DXA },
            margins: { top: 140, bottom: 140, left: 140, right: 140 },
            children: [
              new Paragraph({
                spacing: { after: 200, line: 340 },
                children: [
                  makeRun(
                    '经学校审核，该教学创新案例意识形态导向正确，政治立场坚定，严格遵循国家教育方针；内容源于本校真实教育教学实践，确系作者原创，著作权归属明确且不存在学术不端或侵权问题。同意推荐报送参加“新课程背景下教学创新案例征集（第一批）——信息科技学科”遴选活动。'
                  ),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                spacing: { before: 160, after: 80 },
                children: [makeRun('学校审核人签字：__________________')],
              }),
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                spacing: { before: 80, after: 80 },
                children: [makeRun('单位公章（加盖公章）：                ')],
              }),
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                spacing: { before: 80 },
                children: [makeRun('          年      月      日')],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  const doc = new Document({
    sections: [
      {
        properties: A4_PAGE_CONFIG,
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 80 },
            children: [
              makeRun('新课程背景下教学创新案例征集（第一批）——信息科技学科', {
                size: 22,
                color: '475569',
                font: 'SimHei',
              }),
            ],
          }),
          makeHeading1('申报案例基本信息表'),
          fixedTable,
          new Paragraph({
            spacing: { before: 160 },
            children: [
              makeRun(
                '填表说明：本表须打印并由所在学校审核加盖公章后扫描为 PDF 文件，与其他材料一并实名上传。',
                { size: 19, color: '64748B' }
              ),
            ],
          }),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  return { filename: filenames.basicInfoDocx, blob };
}

export async function exportBasicInfoDocx(
  basicInfo: TeacherBasicInfo,
  inspiration: TeachingInspiration
) {
  const { filename, blob } = await buildBasicInfoDocxBlob(basicInfo, inspiration);
  saveAs(blob, filename);
}

// 2. 构建 / 导出《单元整体规划》（模板 1）
export async function buildUnitPlanDocxBlob(
  basicInfo: TeacherBasicInfo,
  inspiration: TeachingInspiration,
  unitPlan: UnitPlanData
): Promise<{ filename: string; blob: Blob }> {
  const filenames = buildOfficialFilenames(basicInfo, inspiration);
  const jpgBytes = await renderUnitDiagramJpgBytes(unitPlan.structureDiagram);

  const w1 = 1500;
  const w2 = 2200;
  const w3 = 2400;
  const w4 = CONTENT_WIDTH_DXA - w1 - w2 - w3;

  const analysisTable = new Table({
    width: { size: CONTENT_WIDTH_DXA, type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    borders: TABLE_BORDERS,
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          makeCell('课时/题目', w1, { header: true, align: AlignmentType.CENTER }),
          makeCell('主要内容', w2, { header: true, align: AlignmentType.CENTER }),
          makeCell('对应的课标内容要求', w3, { header: true, align: AlignmentType.CENTER }),
          makeCell('落实的核心素养', w4, { header: true, align: AlignmentType.CENTER }),
        ],
      }),
      ...unitPlan.textbookAnalysisTable.map(
        (row) =>
          new TableRow({
            children: [
              makeCell(row.lessonTitle, w1, { header: false }),
              makeCell(row.mainContent, w2),
              makeCell(row.curriculumStandard, w3),
              makeCell(row.coreCompetencies, w4),
            ],
          })
      ),
    ],
  });

  const gw1 = 2600;
  const gw2 = 2500;
  const gw3 = CONTENT_WIDTH_DXA - gw1 - gw2;

  const goalTable = new Table({
    width: { size: CONTENT_WIDTH_DXA, type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    borders: TABLE_BORDERS,
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          makeCell('单元教学目标', gw1, { header: true, align: AlignmentType.CENTER }),
          makeCell('课时内容', gw2, { header: true, align: AlignmentType.CENTER }),
          makeCell('课时教学目标', gw3, { header: true, align: AlignmentType.CENTER }),
        ],
      }),
      ...unitPlan.goalMappingTable.map(
        (row) =>
          new TableRow({
            children: [
              makeCell(row.unitGoal, gw1),
              makeCell(row.lessonContent, gw2),
              makeCell(row.lessonGoal, gw3),
            ],
          })
      ),
    ],
  });

  const doc = new Document({
    sections: [
      {
        properties: A4_PAGE_CONFIG,
        children: [
          makeHeading1(unitPlan.documentTitle),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 200 },
            children: [
              makeRun(
                `${basicInfo.schoolName}  ${basicInfo.teacherName || ''}  |  ${basicInfo.topic}`,
                { size: 20, color: '475569' }
              ),
            ],
          }),
          makeSectionTitle('一、单元内容分析'),
          makeSubTitle('1. 对应课标要求'),
          ...makeBodyPara(unitPlan.curriculumAlignment),
          makeSubTitle('2. 教材呈现内容分析'),
          analysisTable,
          makeSectionTitle('二、单元内容结构'),
          ...makeBodyPara(unitPlan.structureSummary),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 120, after: 80 },
            children: [
              new ImageRun({
                data: jpgBytes,
                transformation: { width: 520, height: 290 },
                type: 'jpg',
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 160 },
            children: [makeRun('图1  单元内容结构图（≥300dpi高清矢量导出）', { size: 19, color: '475569' })],
          }),
          makeSectionTitle('三、单元教学目标与课时教学目标'),
          goalTable,
          makeSectionTitle('四、单元教学设计创新点'),
          ...unitPlan.innovations.flatMap((inn, i) => [
            makeSubTitle(`创新点 ${i + 1}：${inn.title}`),
            makeLabelPara('【“新”在哪里】', inn.whatsNew),
            makeLabelPara('【解决的教学痛点】', inn.painPointSolved),
          ]),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  return { filename: filenames.unitPlanDocx, blob };
}

export async function exportUnitPlanDocx(
  basicInfo: TeacherBasicInfo,
  inspiration: TeachingInspiration,
  unitPlan: UnitPlanData
) {
  const { filename, blob } = await buildUnitPlanDocxBlob(basicInfo, inspiration, unitPlan);
  saveAs(blob, filename);
}

// 3. 构建 / 导出《课时教学设计》（模板 2）
export async function buildLessonDesignDocxBlob(
  basicInfo: TeacherBasicInfo,
  inspiration: TeachingInspiration,
  lesson: LessonDesignData
): Promise<{ filename: string; blob: Blob }> {
  const filenames = buildOfficialFilenames(basicInfo, inspiration);
  const bbJpgBytes = await renderBlackboardDiagramJpgBytes(lesson.section9Blackboard.diagram);

  // 3-col Teaching Process Table
  const pw1 = 1600;
  const pw2 = 4706;
  const pw3 = CONTENT_WIDTH_DXA - pw1 - pw2;

  const processTable = new Table({
    width: { size: CONTENT_WIDTH_DXA, type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    borders: TABLE_BORDERS,
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          makeCell('教学目标', pw1, { header: true, align: AlignmentType.CENTER }),
          makeCell('学习活动（教师话语 / 提问 / 预设回答 / 学生活动）', pw2, {
            header: true,
            align: AlignmentType.CENTER,
          }),
          makeCell('效果评价', pw3, { header: true, align: AlignmentType.CENTER }),
        ],
      }),
      ...lesson.section7TeachingProcess.rows.map((row) => {
        const activityParagraphs: Paragraph[] = [
          new Paragraph({
            spacing: { before: 40, after: 60, line: 300 },
            children: [
              makeRun(
                `${row.phaseName}（${row.durationMinutes}分钟 · ${row.isHandsOn ? '学生动手实践环节' : '引导与展评环节'}）`,
                { bold: true, size: 21, color: '0369A1', font: 'SimHei' }
              ),
            ],
          }),
          new Paragraph({
            spacing: { after: 50, line: 300 },
            children: [
              makeRun('【教师话语】', { bold: true, size: 20, font: 'SimHei' }),
              makeRun(row.teacherSpeech, { size: 20 }),
            ],
          }),
          new Paragraph({
            spacing: { after: 50, line: 300 },
            children: [
              makeRun('【教师提问】', { bold: true, size: 20, font: 'SimHei' }),
              makeRun(row.teacherQuestions, { size: 20 }),
            ],
          }),
          new Paragraph({
            spacing: { after: 50, line: 300 },
            children: [
              makeRun('【预设学生回答】', { bold: true, size: 20, font: 'SimHei' }),
              makeRun(row.expectedStudentAnswers, { size: 20 }),
            ],
          }),
          new Paragraph({
            spacing: { after: 40, line: 300 },
            children: [
              makeRun('【学生活动】', { bold: true, size: 20, font: 'SimHei' }),
              makeRun(row.studentActivity, { size: 20 }),
            ],
          }),
        ];

        return new TableRow({
          children: [
            makeCell(row.teachingGoal, pw1),
            makeCell(activityParagraphs, pw2),
            makeCell(row.evaluation, pw3),
          ],
        });
      }),
    ],
  });

  // Evaluation Rubric Table
  const rw1 = 1500;
  const rw2 = 900;
  const rw3 = 2000;
  const rw4 = 2000;
  const rw5 = CONTENT_WIDTH_DXA - rw1 - rw2 - rw3 - rw4;

  const rubricTable = new Table({
    width: { size: CONTENT_WIDTH_DXA, type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    borders: TABLE_BORDERS,
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          makeCell('评价维度', rw1, { header: true, align: AlignmentType.CENTER }),
          makeCell('权重', rw2, { header: true, align: AlignmentType.CENTER }),
          makeCell('优秀 (A)', rw3, { header: true, align: AlignmentType.CENTER }),
          makeCell('良好 (B)', rw4, { header: true, align: AlignmentType.CENTER }),
          makeCell('待改进 (C)', rw5, { header: true, align: AlignmentType.CENTER }),
        ],
      }),
      ...lesson.section8Evaluation.rubricTable.map(
        (r) =>
          new TableRow({
            children: [
              makeCell(r.dimension, rw1, { header: true }),
              makeCell(r.weight, rw2, { align: AlignmentType.CENTER }),
              makeCell(r.levelExcellent, rw3),
              makeCell(r.levelGood, rw4),
              makeCell(r.levelNeedsWork, rw5),
            ],
          })
      ),
    ],
  });

  const doc = new Document({
    sections: [
      {
        properties: A4_PAGE_CONFIG,
        children: [
          makeHeading1(lesson.documentTitle),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 160 },
            children: [
              makeRun(
                `申报人：${basicInfo.teacherName || '一线教师'}  |  单位：${basicInfo.schoolName}  |  专题：${basicInfo.topic}`,
                { size: 20, color: '475569' }
              ),
            ],
          }),
          makeLabelPara('【教材章节】', lesson.chapterInfo),
          makeLabelPara('【课时时长】', `${lesson.totalDurationMinutes} 分钟`),

          makeSectionTitle('一、对应课标要求'),
          ...makeBodyPara(lesson.section1Curriculum),

          makeSectionTitle('二、教材分析'),
          makeLabelPara('1. 在单元中的位置：', lesson.section2TextbookAnalysis.unitPosition),
          makeLabelPara('2. 核心素养价值：', lesson.section2TextbookAnalysis.competencyValue),
          makeLabelPara('3. 前后课时关联：', lesson.section2TextbookAnalysis.progression),
          makeLabelPara('4. 技术实现路径：', lesson.section2TextbookAnalysis.techImplementation),
          makeLabelPara('5. 规范与安全说明：', lesson.section2TextbookAnalysis.aiComplianceNote),

          makeSectionTitle('三、学情分析'),
          makeLabelPara('1. 学习经验：', lesson.section3StudentAnalysis.learningExperience),
          makeLabelPara('2. 知识储备：', lesson.section3StudentAnalysis.knowledgeReserve),
          makeLabelPara('3. 能力水平：', lesson.section3StudentAnalysis.abilityLevel),
          makeLabelPara('4. 思维特点：', lesson.section3StudentAnalysis.thinkingStyle),
          makeLabelPara('5. 兴趣需求：', lesson.section3StudentAnalysis.interestNeeds),
          makeLabelPara('6. 发展路径：', lesson.section3StudentAnalysis.developmentPath),
          makeLabelPara(
            '7. 学习困难与应对策略：',
            lesson.section3StudentAnalysis.difficultiesAndStrategies
          ),

          makeSectionTitle('四、教学目标'),
          makeLabelPara('【信息意识】', lesson.section4Objectives.informationAwareness),
          makeLabelPara('【计算思维】', lesson.section4Objectives.computationalThinking),
          makeLabelPara(
            '【数字化学习与创新】',
            lesson.section4Objectives.digitalLearningAndInnovation
          ),
          makeLabelPara(
            '【信息社会责任】',
            lesson.section4Objectives.informationSocialResponsibility
          ),

          makeSectionTitle('五、教学重难点'),
          makeLabelPara('【教学重点】', lesson.section5KeyDifficulties.keyPoints),
          makeLabelPara('【教学难点】', lesson.section5KeyDifficulties.difficultPoints),

          makeSectionTitle('六、教学创新点'),
          ...lesson.section6Innovations.flatMap((inn, idx) =>
            makeBodyPara(`${idx + 1}. ${inn}`, false)
          ),

          makeSectionTitle('七、教学过程'),
          processTable,
          makeSubTitle('设计意图'),
          ...makeBodyPara(lesson.section7TeachingProcess.designIntent),

          makeSectionTitle('八、学习评价设计'),
          ...makeBodyPara(lesson.section8Evaluation.overview),
          rubricTable,

          makeSectionTitle('九、板书设计'),
          ...makeBodyPara(lesson.section9Blackboard.textLayout, false),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 120, after: 80 },
            children: [
              new ImageRun({
                data: bbJpgBytes,
                transformation: { width: 520, height: 290 },
                type: 'jpg',
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 140 },
            children: [makeRun('图2  课时板书思维路径图（≥300dpi高清）', { size: 19, color: '475569' })],
          }),

          makeSectionTitle('十、特色学习资源分析、技术手段应用'),
          makeSubTitle('1. 物理环境（实验器材、多媒体、智能终端）'),
          ...lesson.section10Resources.physicalEnvironment.flatMap((item, i) =>
            makeBodyPara(`(${i + 1}) ${item}`, false)
          ),
          makeSubTitle('2. 虚拟环境（数字资源、软件工具、网络平台）'),
          ...lesson.section10Resources.virtualEnvironment.flatMap((item, i) =>
            makeBodyPara(`(${i + 1}) ${item}`, false)
          ),

          makeSectionTitle('十一、教学反思'),
          makeLabelPara('1. 目标达成与课堂对比反思：', lesson.section11Reflection.generalReflection),
          makeLabelPara('2. 后续教学改进设想：', lesson.section11Reflection.improvementPlan),
          makeLabelPara(
            '3. ①人工智能/技术伦理风险点识别：',
            lesson.section11Reflection.aiEthicsRiskPoints
          ),
          makeLabelPara(
            '4. ②教育引导与合规保障措施：',
            lesson.section11Reflection.aiGuidanceAndCompliance
          ),
          makeLabelPara(
            '5. ③学生人工智能与数字素养培育成效观察：',
            lesson.section11Reflection.aiLiteracyObservation
          ),

          makeSectionTitle('十二、作业设计'),
          makeLabelPara('【整体设计意图】', lesson.section12Homework.overallIntent),
          makeLabelPara('【达标检测思路】', lesson.section12Homework.assessmentIdea),
          makeLabelPara('【关键能力考查】', lesson.section12Homework.keyAbilityFocus),
          makeLabelPara('【难度等级与安全提示】', lesson.section12Homework.difficultyAndNotes),
          makeSubTitle('（一）必做作业'),
          ...lesson.section12Homework.mandatoryTasks.flatMap((t, i) =>
            makeBodyPara(`${i + 1}. ${t}`, false)
          ),
          makeSubTitle('（二）选做作业'),
          ...lesson.section12Homework.optionalTasks.flatMap((t, i) =>
            makeBodyPara(`${i + 1}. ${t}`, false)
          ),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  return { filename: filenames.lessonDesignDocx, blob };
}

export async function exportLessonDesignDocx(
  basicInfo: TeacherBasicInfo,
  inspiration: TeachingInspiration,
  lesson: LessonDesignData
) {
  const { filename, blob } = await buildLessonDesignDocxBlob(basicInfo, inspiration, lesson);
  saveAs(blob, filename);
}

// 4. 构建 / 导出《学生课堂学习任务单》
export async function buildWorksheetDocxBlob(
  basicInfo: TeacherBasicInfo,
  inspiration: TeachingInspiration,
  worksheet: WorksheetData
): Promise<{ filename: string; blob: Blob }> {
  const filenames = buildOfficialFilenames(basicInfo, inspiration);

  const taskBlocks = worksheet.tasks.flatMap((task) => {
    const colCount = Math.max(task.tableColumns.length, 2);
    const colW = Math.floor(CONTENT_WIDTH_DXA / colCount);
    const emptyRows = Array.from({ length: Math.max(task.emptyRowCount, 2) }).map(
      () =>
        new TableRow({
          height: { value: 460, rule: 'atLeast' },
          children: task.tableColumns.map(() => makeCell(' ', colW)),
        })
    );

    const recordTable = new Table({
      width: { size: CONTENT_WIDTH_DXA, type: WidthType.DXA },
      layout: TableLayoutType.FIXED,
      borders: TABLE_BORDERS,
      rows: [
        new TableRow({
          tableHeader: true,
          children: task.tableColumns.map((col) =>
            makeCell(col, colW, { header: true, align: AlignmentType.CENTER })
          ),
        }),
        ...emptyRows,
      ],
    });

    return [
      makeSectionTitle(`${task.stepNumber}  ${task.taskTitle}`),
      ...makeBodyPara(task.guidance),
      makeLabelPara('【实验与调试记录】', task.recordPrompt),
      recordTable,
    ];
  });

  const ew1 = 2200;
  const ew2 = 3050;
  const ew3 = CONTENT_WIDTH_DXA - ew1 - ew2;

  const evalTable = new Table({
    width: { size: CONTENT_WIDTH_DXA, type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    borders: TABLE_BORDERS,
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          makeCell('评价项目', ew1, { header: true, align: AlignmentType.CENTER }),
          makeCell('学生自评（达成打√）', ew2, { header: true, align: AlignmentType.CENTER }),
          makeCell('同伴/小组互评', ew3, { header: true, align: AlignmentType.CENTER }),
        ],
      }),
      ...worksheet.selfAndPeerEval.map(
        (item) =>
          new TableRow({
            children: [
              makeCell(item.criterion, ew1, { header: true }),
              makeCell(`□ ${item.selfCheckPrompt}`, ew2),
              makeCell(`□ ${item.peerCommentPrompt}`, ew3),
            ],
          })
      ),
    ],
  });

  const doc = new Document({
    sections: [
      {
        properties: A4_PAGE_CONFIG,
        children: [
          makeHeading1(worksheet.title),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 180 },
            children: [makeRun(worksheet.studentInfoLine, { size: 21, color: '334155' })],
          }),
          makeLabelPara('【真实情境任务】', worksheet.scenarioContext),
          ...taskBlocks,
          makeSectionTitle('课堂学习自评与互评表'),
          evalTable,
          makeSectionTitle('拓展微思考'),
          ...makeBodyPara(worksheet.reflectionQuestion),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  return { filename: filenames.worksheetDocx, blob };
}

export async function exportWorksheetDocx(
  basicInfo: TeacherBasicInfo,
  inspiration: TeachingInspiration,
  worksheet: WorksheetData
) {
  const { filename, blob } = await buildWorksheetDocxBlob(basicInfo, inspiration, worksheet);
  saveAs(blob, filename);
}
