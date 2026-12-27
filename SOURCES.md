# المصادر والتراخيص

## الفيديوهات المرفقة
لم يصل أي فيديو تدريبي مع الطلب، فلم يُستخرج منها شيء. قائمة التمارين مأخوذة من نص المشروع.

## مصادر صحية ورياضية (روجعت في 2026-12-27)
| المصدر | استُخدم في |
|---|---|
| [CDC: Measuring Physical Activity Intensity](https://www.cdc.gov/physical-activity-basics/measuring/index.html) | مقياس 0–10 واختبار الكلام (المتوسط 5–6، والشديد من 7–8) |
| [AHA: Target Heart Rates](https://www.heart.org/en/healthy-living/fitness/fitness-basics/target-heart-rates) | 220 − العمر، و50–70% متوسط، و70–85% شديد |
| [NHS: Heart attack symptoms](https://www.nhs.uk/conditions/heart-attack/symptoms/) | أعراض التوقف الفوري |
| [NHS: Heat exhaustion and heatstroke](https://www.nhs.uk/conditions/heat-exhaustion-heatstroke/) | الارتباك وتوقف التعرق مع السخونة |
| [NHS: How to warm up](https://www.nhs.uk/live-well/exercise/how-to-warm-up-before-exercising/) | إحماء 6 دقائق على الأقل قبل السباق |
| [NHS: Couch to 5K](https://www.nhs.uk/better-health/get-active/get-running-with-couch-to-5k/) | 9 أسابيع لـ 5 كم: دليل أن خمسة أيام لا تكفي |
| [Nuffield Health: 8-week 10K plan](https://nuffieldhealth.com/article/8-week-10km-training-plan) | خطة مبتدئ 8 أسابيع تفترض القدرة على 5 كم أصلًا |

أوصاف التمارين والأخطاء الشائعة صياغة أصلية لهذا المشروع ولم يراجعها مختص. حدود المحرك (مثل تقصير 70%) قرارات تصميم محافظة.

## مكتبات التمارين التي فُحصت
| المشروع | الترخيص | القرار |
|---|---|---|
| [free-exercise-db](https://github.com/yuhonas/free-exercise-db) | البيانات Unlicense. الصور: المستودع نفسه ينبّه إلى عدم افتراض أنها ملك عام | لم يُستخدم |
| [wger](https://github.com/wger-project/wger) | الكود AGPL-3.0، والبيانات Creative Commons تختلف لكل تمرين | لم يُستخدم |

**البديل:** كل الرسوم المتحركة أصلية ومولّدة بالكود في `src/ui/rig.ts`، وكذلك الأيقونة. لا توجد صور أو فيديوهات من طرف ثالث.

## الحزم المستخدمة في التطبيق
| الحزمة | الترخيص |
|---|---|
| React, Framer Motion, Recharts, Tailwind CSS, Vite | MIT |
| Capacitor وإضافاته الرسمية | MIT |
| @capacitor-community/background-geolocation, keep-awake | MIT |
| idb | ISC |
| خط Readex Pro (Fontsource) | OFL-1.1 |

فُحصت تراخيص كل حزم الإنتاج في `package-lock.json`: MIT وISC وBSD-3-Clause و0BSD وOFL-1.1 فقط.
