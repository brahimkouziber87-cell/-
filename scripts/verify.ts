import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ANNUAL_SOURCES,
  CURRICULA,
  SEMESTER_CURRICULA,
  getBuiltCurriculum,
} from '../src/data/curricula';
import { getLessonDidactics } from '../src/data/lessonDidactics';
import { OFFICIAL_MATH_NORMS } from '../src/data/norms';
import { getOfficialTextbooksForTrack } from '../src/data/textbookRefs';
import { buildDsScheduleRows } from '../src/utils/dsSchedule';
import { buildStandalonePairTex } from '../src/utils/latexExport';
import {
  buildAllLessonPrepsTex,
  buildLessonPrepTex,
  generateLessonPrepSheet,
} from '../src/utils/lessonPrep';
import { latexTextToPlain } from '../src/utils/massarText';
import { computeClassRemediationImpact } from '../src/utils/remediationImpact';
import { sanitizeState } from '../src/utils/sanitize';
import { computeClassSlots, computeProgress } from '../src/utils/schedule';
import { createDefaultState } from '../src/utils/storage';
import {
  parseAssignedClassesInput,
  recognizeTrackFromClassName,
} from '../src/utils/classMatcher';

// 1. Norms and curriculum registry alignment
const semKeys = Object.keys(SEMESTER_CURRICULA);
const annKeys = Object.keys(CURRICULA);
assert.equal(OFFICIAL_MATH_NORMS.length, 15, 'Expected 15 official math norms');
assert.equal(annKeys.length, 15, 'Expected 15 annual curricula');
assert.equal(semKeys.length, 30, 'Expected 30 semester curricula');

const trackCodesInCurricula = new Set(annKeys.map((k) => CURRICULA[k].trackCode));
for (const norm of OFFICIAL_MATH_NORMS) {
  assert(
    trackCodesInCurricula.has(norm.trackCode),
    `Missing track ${norm.trackCode} from CURRICULA`
  );
}

// 2. Semester hour integrity (chapters.h vs weeks schedule)
for (const k of semKeys) {
  const lv = SEMESTER_CURRICULA[k];
  const chHours = lv.chapters.reduce((a, c) => a + c.h, 0);
  const weekChHours = lv.weeks
    .flat()
    .filter(([id]) => id.startsWith('L'))
    .reduce((a, [, h]) => a + h, 0);
  assert.equal(
    chHours,
    weekChHours,
    `${k}: chapter hours (${chHours}) != scheduled week hours (${weekChHours})`
  );
  for (const c of lv.chapters) {
    const wh = lv.weeks
      .flat()
      .filter(([id]) => id === c.id)
      .reduce((a, [, h]) => a + h, 0);
    assert.equal(wh, c.h, `${k}|${c.id}: c.h (${c.h}) != scheduled hours (${wh})`);
  }
}

// 3. 2BSE Complex Numbers S1/S2 continuity check (10h in S1 + 10h in S2)
const bseY = getBuiltCurriculum('2BSE_Y');
assert.equal(bseY.chapters[6]?.ar, 'الأعداد العقدية (الجزء الأول)');
assert.equal(bseY.chapters[6]?.h, 10);
assert.equal(bseY.chapters[8]?.ar, 'الأعداد العقدية (الجزء الثاني)');
assert.equal(bseY.chapters[8]?.h, 10);
assert.equal(ANNUAL_SOURCES['2BSE_Y'].chapterMap['L2'], 'L9');

// 4. All 15 annual tracks: didactics, granularity, نشاط بنائي, durations, BIOF & core engines
// Detects accidental JS escapes ('\f' from \forall, '\v' from \varepsilon...) in curricular strings
const controlCharRegex = /[\x00-\x08\x0B\x0C\x0E-\x1F]/;
function assertNoControlChars(value: unknown, where: string): void {
  if (typeof value === 'string') {
    assert(!controlCharRegex.test(value), `Control char (bad backslash escape) in ${where}: ${value.slice(0, 80)}`);
  } else if (Array.isArray(value)) {
    value.forEach((v) => assertNoControlChars(v, where));
  } else if (value && typeof value === 'object') {
    Object.values(value).forEach((v) => assertNoControlChars(v, where));
  }
}

const arabicBadgeRegex = /\[(تذكير|نشاط بنائي|تعريف|خاصية|مبرهنة|طريقة|تطبيق)\]/;
const arabicCharRegex = /[\u0600-\u06FF]/;
for (const k of annKeys) {
  const built = getBuiltCurriculum(k);
  const state = createDefaultState(k);
  const tbBi = getOfficialTextbooksForTrack(built.level.trackCode, 'bilingual');
  const tbBiof = getOfficialTextbooksForTrack(built.level.trackCode, 'biof');
  assert(tbBi.length > 0, `Missing bilingual textbook refs for ${k}`);
  assert(tbBiof.length > 0, `Missing BIOF textbook refs for ${k}`);

  for (const ch of built.chapters) {
    const did = getLessonDidactics(k, ch.id);
    assert(did, `Missing Arabic didactics for ${k}|${ch.id}`);
    assertNoControlChars(ch, `${k}|${ch.id}`);
    assertNoControlChars(did, `${k}|${ch.id} didactics`);
    assert(
      did.prerequisites.length > 0 && did.orientations.length > 0,
      `Empty didactics sections for ${k}|${ch.id}`
    );

    const allDidText = [
      ...did.prerequisites,
      ...did.orientations,
      ...did.extensions,
      ...did.difficulties,
      ...did.remediation,
    ].join('\n');
    const outsideMath = allDidText.replace(/\$[^$]+\$/g, '');
    assert(
      !/[ℕℤ𝔻ℚℝℂ∞]/.test(outsideMath),
      `Bare Unicode math symbol outside $...$ in didactics ${k}|${ch.id}`
    );

    const isBacRevisionChapter = (k === '2BSE_Y' || k === '2BSTE_Y') && ch.id === 'L14';
    if (!isBacRevisionChapter) {
      assert(
        ch.sections.some((s) => s.items.some((it) => it.badge === 'نشاط بنائي')),
        `Missing نشاط بنائي in ${k}|${ch.id} (${ch.ar})`
      );
    }

    const shBi = generateLessonPrepSheet(state, built, ch.id, 'ALL', 'bilingual');
    assert(
      shBi.tools.includes(tbBi),
      `Missing official bilingual textbook ref in tools on ${k}|${ch.id}`
    );
    const sumBi = shBi.phases.reduce((a, p) => a + p.durationMin, 0);
    assert.equal(
      sumBi,
      Math.round(ch.h * 60),
      `Bilingual duration mismatch on ${k}|${ch.id}: ${sumBi} !== ${Math.round(ch.h * 60)}`
    );

    const maxPhase = Math.max(0, ...shBi.phases.map((p) => p.durationMin));
    assert(
      maxPhase <= 105,
      `Phase too long on ${k}|${ch.id}: ${maxPhase} min > 105 min`
    );

    const shBiof = generateLessonPrepSheet(state, built, ch.id, 'ALL', 'biof');
    assert(
      shBiof.tools.includes(tbBiof),
      `Missing official BIOF textbook ref in tools on ${k}|${ch.id}`
    );
    const sumBiof = shBiof.phases.reduce((a, p) => a + p.durationMin, 0);
    assert.equal(
      sumBiof,
      Math.round(ch.h * 60),
      `BIOF duration mismatch on ${k}|${ch.id}: ${sumBiof} !== ${Math.round(ch.h * 60)}`
    );
    for (const row of shBiof.phases) {
      assert(!arabicBadgeRegex.test(row.phase), `Arabic badge leaked in BIOF: ${row.phase}`);
      assert(!arabicCharRegex.test(row.phase), `Arabic char in BIOF phase: ${row.phase}`);
      assert(!arabicCharRegex.test(row.content), `Arabic char in BIOF content: ${row.content}`);
    }
    assert(
      !arabicCharRegex.test(shBiof.durationLabel),
      `Arabic char in BIOF durationLabel on ${k}|${ch.id}`
    );

    const texBiof = buildLessonPrepTex(shBiof, state, built);
    assert(texBiof.includes('\\setdefaultlanguage{french}'), `BIOF TeX missing french primary on ${k}|${ch.id}`);
    assert(!texBiof.includes('\\setRL'), `BIOF TeX leaked \\setRL on ${k}|${ch.id}`);
    assert(!texBiof.includes('RTLdocument'), `BIOF TeX leaked RTLdocument on ${k}|${ch.id}`);
    assert(!texBiof.includes('المقطع'), `BIOF TeX leaked Arabic column header on ${k}|${ch.id}`);
  }

  // Core runtime engines smoke check per track
  const cls = state.config.classes[0];
  assert(cls, `Expected default class for ${k}`);
  const slots = computeClassSlots(state, cls.id);
  assert(slots.length > 0, `Expected non-empty scheduled slots for ${k}`);
  const prog = computeProgress(state, built, cls.id);
  assert(prog.totalItems > 0, `Expected curriculum items for ${k}`);
  const dsRows = buildDsScheduleRows([{ state, curriculum: built }], 'all');
  assert(dsRows.length >= 2, `Expected DS schedule rows for ${k}`);
  const impact = computeClassRemediationImpact(state, built, cls.id);
  assert(impact && typeof impact === 'object');
  const sanitized = sanitizeState(state, state);
  assert.equal(sanitized.config.classes.length, state.config.classes.length);
  const fullTex = buildStandalonePairTex(state, built, [cls.id]);
  assert(fullTex.includes('\\begin{document}') && fullTex.includes('\\end{document}'));
  const allPrepsBi = buildAllLessonPrepsTex(state, built, 'bilingual');
  assert(
    allPrepsBi.includes('\\begin{document}') &&
      allPrepsBi.includes('\\end{document}') &&
      allPrepsBi.includes('\\newpage'),
    `Invalid bilingual all-preps TeX on ${k}`
  );
  const allPrepsBiof = buildAllLessonPrepsTex(state, built, 'biof');
  assert(
    allPrepsBiof.includes('\\begin{document}') &&
      allPrepsBiof.includes('\\end{document}') &&
      allPrepsBiof.includes('\\newpage') &&
      allPrepsBiof.includes('\\setdefaultlanguage{french}'),
    `Invalid BIOF all-preps TeX on ${k}`
  );
  assert(!allPrepsBiof.includes('\\setRL'), `BIOF all-preps TeX leaked \\setRL on ${k}`);
  assert(!allPrepsBiof.includes('RTLdocument'), `BIOF all-preps TeX leaked RTLdocument on ${k}`);
  assert(!allPrepsBiof.includes('المقطع'), `BIOF all-preps TeX leaked Arabic column header on ${k}`);
}

const massarSample = latexTextToPlain('حساب $\\lim_{x\\to +\\infty} \\frac{\\ln x}{x} = 0$ و $\\mathbb{R}$');
assert(massarSample.includes('ℝ') && !massarSample.includes('$'), `Unexpected Massar output: ${massarSample}`);

// 5. Source-level regressions
const root = process.cwd();
const readSrc = (rel: string) => fs.readFileSync(path.join(root, rel), 'utf8');
const curricula1Bac = readSrc('src/data/curricula_1bac_tc.ts');
const didacticsMain = readSrc('src/data/lessonDidactics.ts');
const didactics2Bse = readSrc('src/data/didactics/didactics_2bse.ts');
const didactics1Bse = readSrc('src/data/didactics/didactics_1bse.ts');
const didacticsLsh = readSrc('src/data/didactics/didactics_lsh.ts');
const didacticsTcs = readSrc('src/data/didactics/didactics_tcs.ts');

assert(!curricula1Bac.includes("CURRICULA_1BAC_TC['1BLSH_S1']"), 'Dead 1BLSH_S1 duplicate detected');
assert(!curricula1Bac.includes("CURRICULA_1BAC_TC['TCLSH_S1']"), 'Dead TCLSH_S1 duplicate detected');
assert(!curricula1Bac.includes('سقف السقف'), 'Typo سقف السقف detected');
assert(!didacticsMain.includes('الخطاطة'), 'Typo الخطاطة detected');
assert(!didactics2Bse.includes('التعداد: المبدأ الأساسي، الترتيبات، التأليفات، العاملي (السنة الأولى باكالوريا)'), 'False 1BAC dénombrement prerequisite detected');
assert(!didactics1Bse.includes('والدالة المتخذة'), 'Typo المتخذة detected');
assert(!didacticsLsh.includes('المتتاليات العددية (الأسدس الثاني)'), 'Stale S2 suites ref detected');
assert(!didacticsLsh.includes('التكلفة الحدية'), 'Economics leak detected in didactics_lsh');
assert(!didacticsLsh.includes('الاقتصاد: الأمثلة'), 'Economics typo leak detected in didactics_lsh');
assert(!didacticsTcs.includes('الصيغة التحليلية في معلم متعامد ممنظم'), '1BAC analytical scalar product leak in TCS');

// 6. Auto-recognition of assigned classes -> official tracks (all 15 tracks + BIOF/Arabic/Massar forms)
const matcherCases: Array<[string, string, boolean?]> = [
  ['2BAC PC 1', '2BSE_Y'],
  ['2BAC SVT BIOF 2', '2BSE_Y', true],
  ['ثانية باك علوم فيزيائية 1', '2BSE_Y'],
  ['2BSM-1', '2BSM_Y'],
  ['ثانية باك علوم رياضية أ', '2BSM_Y'],
  ['2BAC STE 1', '2BSTE_Y'],
  ['2BSTM-2', '2BSTE_Y'],
  ['2BAC ECO 1', '2BECO_Y'],
  ['2BSGC-1', '2BSGC_Y'],
  ['ثانية باك تدبير محاسباتي 2', '2BSGC_Y'],
  ['2BAC LSH 1', '2BLSH_Y'],
  ['1BAC SM BIOF 1', '1BSM_Y', true],
  ['أولى باك علوم تجريبية 2', '1BSE_Y'],
  ['1BSTE-1', '1BSTE_Y'],
  ['1BAC ÉCO 1', '1BECO_Y'],
  ['1BAC LSH 1', '1BLSH_Y'],
  ['TCSF 1', 'TCS_Y', true],
  ['جذع مشترك علمي 3', 'TCS_Y'],
  ['TCT 1', 'TCT_Y'],
  ['TC LSH 2', 'TCLSH_Y'],
  ['TCO 1', 'TCO_Y'],
];
for (const [sample, expectedKey, expectedBiof] of matcherCases) {
  const res = recognizeTrackFromClassName(sample);
  assert.equal(
    res.levelKey,
    expectedKey,
    `Expected "${sample}" to map to ${expectedKey}, got ${res.levelKey}`
  );
  if (expectedBiof !== undefined) {
    assert.equal(res.isBiofHint, expectedBiof, `Expected BIOF=${expectedBiof} on "${sample}"`);
  }
}
const parsedBatch = parseAssignedClassesInput('2BAC PC 1\n2BAC SVT 2، 1BAC SM 1; TCS 1\n2BAC PC 1');
assert.equal(parsedBatch.length, 4, 'Expected deduplicated 4 parsed assigned classes');

console.log('ALL_15_TRACKS_VERIFIED_OK');

