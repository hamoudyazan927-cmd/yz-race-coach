export type Category = 'endurance' | 'strength' | 'plyo' | 'mobility';
export type Focus = 'fitness' | 'endurance' | 'speed' | 'strength' | 'recovery';
export interface Exercise {
  id: string; ar: string; en: string; category: Category; focus: Focus[]; level: 1 | 2 | 3;
  dose: string; muscles: string[]; how: string[]; mistakes: string[];
  /** Low-impact alternatives (exercise ids). */
  alternatives: string[];
  /** Used in the five-day plan? If not, `why` explains. */
  inPlan: boolean; why?: string;
}
export const CATEGORY: Record<Category, { ar: string; en: string }> = {
  endurance: { ar: 'لياقة وتحمل', en: 'Cardio & Endurance' }, strength: { ar: 'قوة', en: 'Strength' },
  plyo: { ar: 'قفز وانفجار', en: 'Plyometrics' }, mobility: { ar: 'مرونة واستشفاء', en: 'Mobility & Recovery' },
};
export const FOCUS: Record<Focus, string> = { fitness: 'لياقة', endurance: 'تحمل', speed: 'سرعة', strength: 'قوة', recovery: 'استشفاء' };
export const LEVEL = { 1: 'سهل', 2: 'متوسط', 3: 'متقدم' } as const;

const NEW_LOAD = 'حمل غير معتاد قد يسبب ألم عضلات يستمر أيامًا، فأجّله لبعد السباق.';
const IMPACT = 'قفز عالي التأثير على المفاصل، وغير مناسب لمبتدئ قبل السباق بأيام.';

export const EXERCISES: Exercise[] = [
  { id: 'interval-walking', ar: 'المشي بفترات', en: 'Interval Walking', category: 'endurance', focus: ['fitness', 'endurance'], level: 1, inPlan: true,
    dose: 'دقيقتان بإيقاع مريح ثم دقيقة هادئة، وتتكرر حسب قدرتك', muscles: ['الساق', 'الفخذ', 'الأرداف', 'القلب'],
    how: ['قف مستقيمًا وانظر للأمام.', 'امشِ دقيقتين بخطوة نشيطة تقدر تتكلم معها.', 'أبطئ دقيقة كاملة حتى يهدأ نفسك.', 'كرر بدون زيادة السرعة.'],
    mistakes: ['البداية السريعة', 'تطويل الخطوة بدل زيادة عددها', 'حذف الدقيقة الهادئة'], alternatives: ['recovery-walking', 'marching-in-place'] },
  { id: 'marching-in-place', ar: 'المشي في المكان', en: 'Marching in Place', category: 'endurance', focus: ['fitness', 'endurance'], level: 1, inPlan: true,
    dose: '2 إلى 3 دقائق', muscles: ['ثني الورك', 'الفخذ', 'البطن'],
    how: ['قف والقدمان بعرض الورك.', 'ارفع ركبة لارتفاع مريح، ثم بدّل.', 'حرّك الذراع المعاكسة مع كل رفعة.', 'أنزل قدمك بهدوء.'],
    mistakes: ['ضرب القدم بالأرض', 'الميل للخلف عند رفع الركبة', 'حبس النفس'], alternatives: ['recovery-walking'] },
  { id: 'side-steps', ar: 'خطوات جانبية', en: 'Side Steps', category: 'endurance', focus: ['fitness'], level: 1, inPlan: true,
    dose: '30 إلى 45 ثانية ثم راحة 30 ثانية', muscles: ['جانب الورك', 'الأرداف', 'الفخذ'],
    how: ['قف والركبتان لينتان.', 'خذ خطوة جانبية صغيرة.', 'اضم القدم الثانية بهدوء.', 'كرر للجهتين.'],
    mistakes: ['ميل الركبة للداخل', 'خطوة أوسع من اللازم', 'جر القدم'], alternatives: ['marching-in-place'] },
  { id: 'calf-raises', ar: 'رفع السمانة', en: 'Calf Raises', category: 'strength', focus: ['strength'], level: 1, inPlan: false, why: NEW_LOAD,
    dose: 'مجموعتان × 10 تكرارات، راحة 60 ثانية', muscles: ['السمانة', 'الكاحل'],
    how: ['قف قرب جدار واستند بأصابعك.', 'ارتفع على مقدمة القدمين ببطء.', 'توقف ثانية.', 'انزل في ثلاث ثوانٍ.'],
    mistakes: ['النزول السريع', 'ميل الكاحل للخارج', 'دفع الجسم للأمام'], alternatives: ['ankle-mobility'] },
  { id: 'bodyweight-squats', ar: 'السكوات بوزن الجسم', en: 'Bodyweight Squats', category: 'strength', focus: ['strength'], level: 2, inPlan: false, why: NEW_LOAD,
    dose: 'مجموعتان × 8 تكرارات، راحة 90 ثانية', muscles: ['الفخذ الأمامي', 'الأرداف', 'البطن'],
    how: ['القدمان بعرض الكتفين.', 'ادفع الورك للخلف كأنك تجلس على كرسي.', 'انزل لعمق مريح بلا ألم.', 'ادفع الأرض وارجع واقفًا.'],
    mistakes: ['رفع الكعب', 'دخول الركبتين للداخل', 'تقويس الظهر'], alternatives: ['marching-in-place', 'hip-mobility'] },
  { id: 'step-ups', ar: 'الصعود على درجة', en: 'Step Ups', category: 'strength', focus: ['strength', 'endurance'], level: 2, inPlan: false, why: NEW_LOAD,
    dose: 'مجموعتان × 8 لكل رجل، راحة 90 ثانية', muscles: ['الفخذ الأمامي', 'الأرداف', 'السمانة'],
    how: ['استخدم درجة ثابتة ومنخفضة.', 'ضع القدم كاملة فوقها.', 'ادفع بالرجل العليا واصعد.', 'انزل ببطء وتحكم.'],
    mistakes: ['درجة مهتزة أو عالية', 'الدفع بالرجل السفلى', 'النزول المفاجئ'], alternatives: ['marching-in-place'] },
  { id: 'single-leg-deadlift', ar: 'الرفعة المميتة برجل واحدة', en: 'Single Leg Deadlift', category: 'strength', focus: ['strength'], level: 3, inPlan: false, why: NEW_LOAD,
    dose: 'مجموعتان × 6 لكل رجل، راحة 90 ثانية', muscles: ['خلف الفخذ', 'الأرداف', 'أسفل الظهر'],
    how: ['قف على رجل واحدة قرب جدار.', 'اثنِ الركبة الثابتة قليلًا.', 'مِل من الورك وأرجع الرجل الثانية.', 'ارجع واقفًا بظهر مستقيم.'],
    mistakes: ['تقويس الظهر', 'دوران الحوض', 'قفل الركبة الثابتة'], alternatives: ['hip-mobility'] },
  { id: 'lunges', ar: 'الطعنات', en: 'Lunges', category: 'strength', focus: ['strength'], level: 2, inPlan: false, why: NEW_LOAD,
    dose: 'مجموعتان × 6 لكل رجل، راحة 90 ثانية', muscles: ['الفخذ الأمامي', 'الأرداف', 'خلف الفخذ'],
    how: ['خذ خطوة للأمام.', 'انزل عموديًا لعمق مريح.', 'وزّع وزنك على القدم الأمامية.', 'ادفع وارجع.'],
    mistakes: ['خطوة قصيرة جدًا', 'ميل الجذع للأمام', 'ارتطام الركبة بالأرض'], alternatives: ['marching-in-place', 'hip-mobility'] },
  { id: 'pogo-jumps', ar: 'قفزات البوقو', en: 'Pogo Jumps', category: 'plyo', focus: ['speed'], level: 3, inPlan: false, why: IMPACT,
    dose: 'للمتمرنين: 3 × 10 قفزات صغيرة', muscles: ['السمانة', 'الكاحل'],
    how: ['قف منتصبًا والركبة شبه ممدودة.', 'اقفز قفزات صغيرة من الكاحل.', 'المس الأرض لحظة قصيرة.', 'توقف عند أول تعب.'],
    mistakes: ['ثني الركبة كثيرًا', 'الهبوط على الكعب', 'قفز عالٍ'], alternatives: ['calf-raises', 'ankle-mobility'] },
  { id: 'side-to-side-jumps', ar: 'قفز جانبي', en: 'Side-to-Side Jumps', category: 'plyo', focus: ['speed'], level: 3, inPlan: false, why: IMPACT,
    dose: 'للمتمرنين: 3 × 8 لكل جهة', muscles: ['السمانة', 'جانب الورك', 'الفخذ'],
    how: ['القدمان متقاربتان.', 'اقفز قفزة قصيرة للجانب.', 'اهبط بركبة لينة.', 'ثبّت ثم ارجع.'],
    mistakes: ['دخول الركبتين للداخل', 'مسافة كبيرة', 'هبوط بصوت عالٍ'], alternatives: ['side-steps'] },
  { id: 'skater-jumps', ar: 'قفزة المتزلج', en: 'Skater Jumps', category: 'plyo', focus: ['speed', 'strength'], level: 3, inPlan: false, why: IMPACT,
    dose: 'للمتمرنين: 3 × 6 لكل جهة', muscles: ['الأرداف', 'الفخذ', 'جانب الورك'],
    how: ['ابدأ على رجل واحدة.', 'ادفع للجانب واهبط على الأخرى.', 'اثنِ الركبة لامتصاص الهبوط.', 'ثبّت قبل القفزة التالية.'],
    mistakes: ['الاستعجال بدون ثبات', 'انهيار الركبة للداخل', 'لف الجذع'], alternatives: ['side-steps'] },
  { id: 'lunge-jumps', ar: 'قفز الطعنات', en: 'Lunge Jumps', category: 'plyo', focus: ['speed', 'strength'], level: 3, inPlan: false, why: IMPACT,
    dose: 'للمتمرنين: 3 × 5 لكل رجل', muscles: ['الفخذ', 'الأرداف', 'السمانة'],
    how: ['انزل لوضع الطعنة.', 'اقفز وبدّل الرجلين في الهواء.', 'اهبط بهدوء بركبتين مثنيتين.', 'ثبّت ثم كرر.'],
    mistakes: ['هبوط على ركبة ممدودة', 'فقد التوازن', 'التكرار مع التعب'], alternatives: ['marching-in-place'] },
  { id: 'box-jumps', ar: 'القفز على الصندوق', en: 'Box Jumps', category: 'plyo', focus: ['speed', 'strength'], level: 3, inPlan: false, why: IMPACT,
    dose: 'للمتمرنين: 3 × 5 مع نزول بالخطوة', muscles: ['الفخذ', 'الأرداف', 'السمانة'],
    how: ['قف أمام صندوق ثابت ومنخفض.', 'انزل قليلًا وأرجع ذراعيك.', 'اقفز واهبط بكامل القدمين.', 'انزل خطوة خطوة.'],
    mistakes: ['النزول بالقفز', 'صندوق أعلى من قدرتك', 'هبوط على الحافة'], alternatives: ['step-ups', 'marching-in-place'] },
  { id: 'ankle-mobility', ar: 'مرونة الكاحل', en: 'Ankle Mobility', category: 'mobility', focus: ['recovery'], level: 1, inPlan: true,
    dose: '30 ثانية لكل قدم، مرة أو مرتين', muscles: ['الكاحل', 'السمانة'],
    how: ['استند على جدار أو كرسي.', 'ارفع قدمًا عن الأرض.', 'ارسم دوائر بطيئة بمشط القدم.', 'اعكس الاتجاه ثم بدّل القدم.'],
    mistakes: ['حركة سريعة', 'تحريك الركبة بدل الكاحل', 'الاستمرار مع الألم'], alternatives: ['recovery-walking'] },
  { id: 'hip-mobility', ar: 'مرونة الورك', en: 'Hip Mobility', category: 'mobility', focus: ['recovery'], level: 1, inPlan: true,
    dose: '30 ثانية لكل جهة، مرة أو مرتين', muscles: ['ثني الورك', 'الأرداف'],
    how: ['استند على جدار.', 'أرجح رجلك للأمام والخلف بمدى صغير.', 'ابقِ الجذع ثابتًا.', 'بدّل بعد نصف المدة.'],
    mistakes: ['أرجحة قوية', 'تقويس أسفل الظهر', 'الوقوف بلا سند'], alternatives: ['recovery-walking'] },
  { id: 'dynamic-warmup', ar: 'إحماء حركي', en: 'Dynamic Warm-up', category: 'mobility', focus: ['fitness', 'recovery'], level: 1, inPlan: true,
    dose: '6 دقائق أو أكثر قبل المشي، مع المشي في المكان', muscles: ['الجسم كامل'],
    how: ['ابدأ بخطوات في المكان.', 'أضف رفع ركبة خفيفًا.', 'حرّك الذراعين مع الخطوة.', 'زد المدى تدريجيًا بدون شد.'],
    mistakes: ['تجاوز الإحماء', 'شد ثابت وطويل قبل التمرين', 'بداية قوية'], alternatives: ['marching-in-place'] },
  { id: 'recovery-walking', ar: 'مشي الاستشفاء', en: 'Recovery Walking', category: 'mobility', focus: ['recovery', 'endurance'], level: 1, inPlan: true,
    dose: '5 إلى 10 دقائق ببطء', muscles: ['الساق', 'الفخذ', 'القلب'],
    how: ['امشِ أبطأ من مشيك المعتاد.', 'أرخِ كتفيك.', 'تنفس من الأنف براحة.', 'توقف متى احتجت.'],
    mistakes: ['تحويله لتمرين سريع', 'المشي مع ألم حاد', 'مشي طويل في الحر'], alternatives: ['ankle-mobility'] },
];
export const byId = (id: string) => EXERCISES.find((e) => e.id === id);
export const nameOf = (id: string) => byId(id)?.ar ?? id;
