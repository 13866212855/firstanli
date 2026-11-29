export type TopicId = '专题一' | '专题二' | '专题三' | '专题四' | '专题五';

export interface TopicOption {
  id: TopicId;
  code: string;
  title: string;
  subtitle: string;
  focus: string;
}

export const TOPIC_OPTIONS: TopicOption[] = [
  {
    id: '专题一',
    code: '专题一',
    title: '专题一：单元主题教学设计',
    subtitle: '以大概念或核心素养为主线的单元结构化重组与整体教学规划',
    focus: '强调整体性、进阶性与课时之间的逻辑递进',
  },
  {
    id: '专题二',
    code: '专题二',
    title: '专题二：跨学科主题教学设计',
    subtitle: '融合数学、物理、科学、劳动等学科真实问题的跨学科项目实践',
    focus: '强调学科交叉融合与真实问题解决能力',
  },
  {
    id: '专题三',
    code: '专题三',
    title: '专题三：任务驱动与项目式课堂的教学设计',
    subtitle: '基于真实生活情境的任务链设计、微项目探究与数字化作品创作',
    focus: '强调学生主体探究、合作学习与成果物化',
  },
  {
    id: '专题四',
    code: '专题四',
    title: '专题四：实验课堂的教学设计',
    subtitle: '围绕开源硬件、传感器、网络协议或科学原理验证的探究性实验课堂',
    focus: '强调实验假设、数据采集、调试验证与科学探究',
  },
  {
    id: '专题五',
    code: '专题五',
    title: '专题五：人工智能教育的教学设计',
    subtitle: '人工智能感知、推理、机器学习体验与伦理安全合规素养培养',
    focus: '强联动要求：教学反思须包含AI伦理风险、合规保障及素养观察',
  },
];

export type GradeLevel =
  | '七年级上册'
  | '七年级下册'
  | '八年级上册'
  | '八年级下册'
  | '九年级全一册';

export const GRADE_OPTIONS: GradeLevel[] = [
  '七年级上册',
  '七年级下册',
  '八年级上册',
  '八年级下册',
  '九年级全一册',
];

export const TEXTBOOK_VERSIONS = [
  '浙教版',
  '人教版',
  '沪科版',
  '粤教版',
  '北师大版',
  '泰山版',
  '苏科版',
  '川教版',
];

export interface TeacherBasicInfo {
  teacherName: string;
  province: string;
  city: string;
  schoolName: string;
  jobTitle: string;
  phone: string;
  email: string;
  postalCode: string;
  address: string;
  hasPublishedBefore: '否' | '是';
  publishedDetail: string;
  coTeachers: string;
  stage: '初中';
  gradeBook: GradeLevel;
  textbookVersion: string;
  topic: TopicId;
}

export interface TeachingInspiration {
  unitName: string;
  lessonName: string;
  caseTitle: string;
  hardwareEnv: string;
  coreIdea: string;
  studentObservation: string;
}

export interface UnitLessonAnalysisRow {
  lessonTitle: string;
  mainContent: string;
  curriculumStandard: string;
  coreCompetencies: string;
}

export interface UnitGoalMappingRow {
  unitGoal: string;
  lessonContent: string;
  lessonGoal: string;
}

export interface UnitStructureDiagramData {
  centerTitle: string;
  coreConcept: string;
  branches: {
    lessonTag: string;
    title: string;
    keyPoints: string[];
    competencyTag: string;
  }[];
  progressionNote: string;
}

export interface UnitPlanData {
  documentTitle: string;
  curriculumAlignment: string;
  textbookAnalysisTable: UnitLessonAnalysisRow[];
  structureSummary: string;
  structureDiagram: UnitStructureDiagramData;
  goalMappingTable: UnitGoalMappingRow[];
  innovations: {
    title: string;
    whatsNew: string;
    painPointSolved: string;
  }[];
}

export interface TeachingProcessRow {
  phaseName: string;
  durationMinutes: number;
  isHandsOn: boolean;
  teachingGoal: string;
  teacherSpeech: string;
  teacherQuestions: string;
  expectedStudentAnswers: string;
  studentActivity: string;
  evaluation: string;
}

export interface RubricRow {
  dimension: string;
  weight: string;
  levelExcellent: string;
  levelGood: string;
  levelNeedsWork: string;
}

export interface BlackboardDiagramData {
  mainTitle: string;
  drivingQuestion: string;
  columns: {
    stageTitle: string;
    nodes: string[];
  }[];
  coreTakeaway: string;
}

export interface LessonDesignData {
  documentTitle: string;
  totalDurationMinutes: number;
  chapterInfo: string;
  section1Curriculum: string;
  section2TextbookAnalysis: {
    unitPosition: string;
    competencyValue: string;
    progression: string;
    techImplementation: string;
    aiComplianceNote: string;
  };
  section3StudentAnalysis: {
    learningExperience: string;
    knowledgeReserve: string;
    abilityLevel: string;
    thinkingStyle: string;
    interestNeeds: string;
    developmentPath: string;
    difficultiesAndStrategies: string;
  };
  section4Objectives: {
    informationAwareness: string;
    computationalThinking: string;
    digitalLearningAndInnovation: string;
    informationSocialResponsibility: string;
  };
  section5KeyDifficulties: {
    keyPoints: string;
    difficultPoints: string;
  };
  section6Innovations: string[];
  section7TeachingProcess: {
    rows: TeachingProcessRow[];
    designIntent: string;
  };
  section8Evaluation: {
    overview: string;
    rubricTable: RubricRow[];
  };
  section9Blackboard: {
    textLayout: string;
    diagram: BlackboardDiagramData;
  };
  section10Resources: {
    physicalEnvironment: string[];
    virtualEnvironment: string[];
  };
  section11Reflection: {
    generalReflection: string;
    improvementPlan: string;
    aiEthicsRiskPoints: string;
    aiGuidanceAndCompliance: string;
    aiLiteracyObservation: string;
  };
  section12Homework: {
    overallIntent: string;
    assessmentIdea: string;
    keyAbilityFocus: string;
    difficultyAndNotes: string;
    mandatoryTasks: string[];
    optionalTasks: string[];
  };
}

export interface PptSlide {
  slideNumber: number;
  layoutType:
    | '封面页'
    | '情境导入页'
    | '目标导航页'
    | '概念图解页'
    | '任务驱动页'
    | '实验调试页'
    | '评价量规页'
    | '总结拓展页';
  title: string;
  subtitle: string;
  bulletPoints: string[];
  visualHint: string;
  imagePlaceholderDesc: string;
  speakerNotes: string;
}

export interface PptDeckData {
  deckTitle: string;
  slides: PptSlide[];
}

export interface WorksheetData {
  title: string;
  scenarioContext: string;
  studentInfoLine: string;
  tasks: {
    stepNumber: string;
    taskTitle: string;
    guidance: string;
    recordPrompt: string;
    tableColumns: string[];
    emptyRowCount: number;
  }[];
  selfAndPeerEval: {
    criterion: string;
    selfCheckPrompt: string;
    peerCommentPrompt: string;
  }[];
  reflectionQuestion: string;
}

export interface ExpertReviewData {
  totalScore: number;
  redLineChecks: {
    name: string;
    passed: boolean;
    finding: string;
  }[];
  dimensions: {
    name: string;
    maxScore: number;
    score: number;
    strengths: string;
    suggestions: string;
    targetTab: 'tab2' | 'tab3' | 'tab4' | 'tab5';
  }[];
  handsOnRatioVerified: boolean;
  handsOnMinutesSummary: string;
  aiEthicsComplianceVerified: boolean;
  overallVerdict: string;
  priorityActions: string[];
}

export interface CaseStudyState {
  basicInfo: TeacherBasicInfo;
  inspiration: TeachingInspiration;
  unitPlan: UnitPlanData | null;
  lessonDesign: LessonDesignData | null;
  pptDeck: PptDeckData | null;
  worksheet: WorksheetData | null;
  expertReview: ExpertReviewData | null;
  /**
   * 生成专家预审时所用材料（unitPlan/lessonDesign/pptDeck）的哈希签名。
   * 与当前材料签名不一致 => 预审已过期，需重新预审。
   * 旧版本地存储中可能缺失，此时视为过期。
   */
  reviewSignature?: string | null;
}

export const DEFAULT_BASIC_INFO: TeacherBasicInfo = {
  teacherName: '',
  province: '安徽省',
  city: '阜阳市',
  schoolName: '安徽省颍上县耿棚中学',
  jobTitle: '中学一级教师',
  phone: '',
  email: '',
  postalCode: '236200',
  address: '安徽省阜阳市颍上县耿棚镇',
  hasPublishedBefore: '否',
  publishedDetail: '',
  coTeachers: '',
  stage: '初中',
  gradeBook: '八年级下册',
  textbookVersion: '浙教版',
  topic: '专题三',
};

export const DEFAULT_INSPIRATION: TeachingInspiration = {
  unitName: '第三单元 智能家居与物联网',
  lessonName: '第2课 室内环境自动调节',
  caseTitle: '基于阈值反馈控制的乡镇教室智慧通风模拟系统',
  hardwareEnv:
    '普通微机室（45台台式机，Python 3.9环境）、每2人1套掌控板+温湿度传感器扩展板（或无硬件时使用开源在线物联网仿真平台）',
  coreIdea:
    '针对农村中学冬季教室门窗紧闭导致二氧化碳及温湿度不适的真实痛点，引导学生经历“传感器数据采集—阈值条件判断—执行器风扇联动—参数对比优化”的完整反馈控制工程过程，用低成本开源硬件搭建教室环境调节原型。',
  studentObservation:
    '八年级学生已掌握Python分支结构（if-else）基础，对温湿度体感有生活经验，但在“连续传感数据如何转化为离散控制信号”以及“阈值设置过高/过低引发频繁启停（抖动）”上存在迷思；试讲时学生对实时监测自己呼出气体导致的湿度变化表现出极高探究热情。',
};

export interface PresetCaseTemplate {
  label: string;
  topic: TopicId;
  gradeBook: GradeLevel;
  textbookVersion: string;
  inspiration: TeachingInspiration;
}

export const PRESET_TEMPLATES: PresetCaseTemplate[] = [
  {
    label: '物联网控制 · 室内环境自动调节',
    topic: '专题三',
    gradeBook: '八年级下册',
    textbookVersion: '浙教版',
    inspiration: DEFAULT_INSPIRATION,
  },
  {
    label: 'AI教育 · 农作物病虫害图像识别助手',
    topic: '专题五',
    gradeBook: '九年级全一册',
    textbookVersion: '人教版',
    inspiration: {
      unitName: '第二单元 人工智能与机器视觉',
      lessonName: '第3课 图像识别模型训练与反思',
      caseTitle: '“乡土农田小卫士”——基于机器学习的叶片病害识别探究',
      hardwareEnv:
        '普通学校微机室（可访问浏览器在线AI训练平台如Teachable Machine/国产图形化AI平台，配普通USB摄像头或教师采集的本地叶片图片数据集）',
      coreIdea:
        '结合乡镇学生熟悉的农作物场景，让学生亲历“数据标注—样本均衡对比—模型训练与混淆测试—误判原因归因”全流程，打破AI神秘感，并重点探讨训练样本偏差带来的农业误判风险。',
      studentObservation:
        '九年级学生经常使用手机识图功能，但普遍认为“AI绝对准确”。试讲中故意混入光线昏暗或背景杂草的图片后，学生惊讶地发现准确率骤降，由此主动提出“清洗数据、增加多角度样本”的改进方案。',
    },
  },
  {
    label: '实验探究 · 网络数据包与路由路径追踪',
    topic: '专题四',
    gradeBook: '七年级下册',
    textbookVersion: '沪科版',
    inspiration: {
      unitName: '第一单元 互联网原理与应用',
      lessonName: '第4课 数据分包与网络传输实验',
      caseTitle: '可视化“快递拆箱”实验：探究TCP/IP数据分包与多路径传输',
      hardwareEnv:
        '学校微机室局域网环境（Windows命令提示符tracert/ping实验工具 + 教室实物信封卡牌模拟教具）',
      coreIdea:
        '将抽象的网络协议具象为“双层实验”：前15分钟用不同颜色纸质信封模拟数据分包、序号丢失与重传；随后在机房用tracert追踪访问省教育资源网的真实跳数与延迟数据，记录实验日志并对比分析。',
      studentObservation:
        '七年级学生每天刷短视频但对“信息如何跨越千里到达手机”毫无概念；试讲中通过分组拔掉模拟路由节点连接线，学生直观理解了“分包重传与动态选路”的容错价值。',
    },
  },
];

export function extractGradeShort(gradeBook: GradeLevel): string {
  return gradeBook.slice(0, 3); // e.g., "七年级", "八年级", "九年级"
}

export function buildOfficialFilenames(info: TeacherBasicInfo, inspiration: TeachingInspiration) {
  const safeName = (info.teacherName || '教师姓名').trim();
  // 案例名截断到 60 字，避免 AI 润色/手工输入的超长标题撑爆 Windows 260 字符路径限制
  const MAX_CASE_LEN = 60;
  const safeCase = (inspiration.caseTitle || '案例名称')
    .trim()
    .replace(/[\\/:*?"<>|]/g, '_')
    .slice(0, MAX_CASE_LEN);
  const gradeShort = extractGradeShort(info.gradeBook);
  const prefix = `信息科技-初中-${gradeShort}-${info.topic}-${safeCase}-${safeName}`;

  return {
    basicInfoDocx: `${safeName}+基本信息表.docx`,
    unitPlanDocx: `${prefix}-单元整体规划.docx`,
    lessonDesignDocx: `${prefix}-课时教学设计.docx`,
    pptPptx: `${prefix}-教学课件.pptx`,
    worksheetDocx: `${prefix}-学习任务单.docx`,
    unitDiagramJpg: `单元结构图_300dpi.jpg`,
    blackboardDiagramJpg: `板书设计图_300dpi.jpg`,
  };
}
