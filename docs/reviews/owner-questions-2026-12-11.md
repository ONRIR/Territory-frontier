# Territory Frontier — أسئلة المالك الثمانية (2026-12-11)

**المصدر:** قسم 11 في `docs/reviews/2026-12-11-two-layer-spec.md`. صياغة أسئلة T-022 منقولة حرفيًا من `loop/tasks/T-022-the-wider-layers/plan.md`، قسم 5.

**حالته:** مقترح مش قرار. لحد ما ترد: T-022 خطة بس ومفيش كود بحري أو جوي، ومعايير T-031 وT-022 زي ما هي.

**الرد:** كلمة أو سطر تحت كل سؤال. السؤال اللي تسيبه فاضي يفضل مفتوح.

---

## Q-1 — الموانئ والإنزال جزء من المشروع؟

**السؤال:** وثيقة التوجه رفضت النقل البحري، وقسم 5 في تصميمك بيوصف سفن غزو وإنزال. أي الاتنين يمشي؟

**الخيارات:** أيوه، البحر والإنزال داخل T-022 بعد المرحلة 6 — ولا لأ، البحر يفضل بره النطاق.

**توصية الملف:** أيوه، داخل T-022 بعد المرحلة 6.

**الإجابة:**

---

## Q-2 — الإنزال بيشتغل إزاي؟

> **T-022 6.** **How a landing works.** A fight from water onto adjacent land with a penalty, or an embark/disembark step that costs a turn and cannot be interrupted? The first reuses `resolveFight`; the second is a new command and a new state.

**الخيارات:** قتال من الماء على سداسي أرض ملاصق بعقوبة (بيعيد استخدام `resolveFight`) — ولا نزول بخطوة كاملة من غير ما ينقطع (أمر وحالة جداد).

**توصية الملف:** حل تالت (بند B6): السفينة لما توصل، سداسي الشاطئ يتملّك فورًا، وبعدها هجوم جبهة عادي بقوات السفينة من هناك. مأخوذ من سلوك OpenFront الفعلي.

**الإجابة:**

---

## Q-3 — الحامية على سداسي الجبهة بتاخده

**السؤال:** لو الجبهة وصلت سداسي فيه حامية، الحامية تعمل إيه؟

**الخيارات:** تزوّد تكلفة السداسي وتنسحب لأقرب سداسي ملكك لما يتاخد — ولا تتدمر.

**توصية الملف:** تزوّد التكلفة، والانسحاب أو التدمير يبقى إعداد تختاره (بند B3).

**الإجابة:**

---

## Q-4 — مصير شراء البلاطة بالفلوس

**السؤال:** نظام التوسع الحالي بيشتري بلاطة بالفلوس. يفضل زي ما هو ولا يتغيّر؟

**الخيارات:** يتشال — ولا يتحول لرأس جسر (شراء مجموعة صغيرة في مكان مقطوع: جزر وشواطئ وموانئ) — ولا يفضل بإعداد.

**توصية الملف:** رأس جسر.

**الإجابة:**

---

## Q-5 — ماء واحد ولا اتنين (ساحل وعمق)؟

> **T-022 5.** **One water or two.** The map generator has a single `water` terrain. Is the sea one domain, or does the layer need coast and open sea as two (which changes map generation, not only a rule)?

**الخيارات:** ماء واحد زي الخريطة الحالية — ولا ساحل وعمق كمجالين، وده بيغيّر توليد الخريطة مش قاعدة بس.

**توصية الملف:** مفيش توصية.

**الإجابة:**

---

## Q-6 — الحصار بيعمل إيه؟

> **T-022 7.** **What a blockade does.** Cut the coastal source's supply entirely, or reduce it by a stated amount? This decides whether `T-010 A1`-`A3` move a little or a lot.

**الخيارات:** يقطع إمداد المصدر الساحلي كله — ولا ينقصه بمقدار محدد.

**توصية الملف:** مفيش توصية.

**الإجابة:**

---

## Q-7 — الاحتلال: مين مالك البلاطة؟

> **T-022 10.** **Who owns the tiles.** Does a client government keep ownership and owe a share (a relation added, the owner of a tile unchanged), or does the occupier own the tiles and the client is a name on the record (`transfer` already moves the tile, as a conquest does; what is new is a relation and a rule about what the client's name means)? **This is the fork in the layer**: the first is a rule over income, the second changes what an owner means to every system that reads one. The cost is in the model, not in a missing export.

**الخيارات:** الحكومة العميلة تفضل مالكة وتدفع نسبة (علاقة بتتضاف، والمالك ما بيتغيّرش) — ولا المحتل يبقى المالك والعميل اسم في السجل.

**توصية الملف:** الأول (علاقة فوق الدخل)، لأن التاني بيغيّر معنى "المالك" لكل نظام بيقرأه.

**الإجابة:**

---

## Q-8 — الجو (١–٤) وباقي الاحتلال (٩، ١١، ١٢)

**توصية الملف:** مفيش. الأسئلة دي ليك انت.

**الجو:**

> **T-022 1.** **Basing or loitering.** Does an aircraft live at a tile with an `airport` and fly a mission that returns, or does it occupy a tile like a tank? Basing keeps `supplyAt` and the stack model untouched; loitering needs an air supply rule of its own.

> **T-022 2.** **Interception, before or during.** Does an interceptor fight the sortie *before* it reaches the target (a step added to the fight), or *during* it (a term added to the power formula)? The first is a new step in `resolveFight`; the second is one term.

> **T-022 3.** **What keeps air from erasing the land game.** `anti-air` already exists as a ground unit with defence 9. Is that the counter, or does air also need a cost the ground game does not pay (fuel, upkeep, a mission limit per turn)?

> **T-022 4.** **Recon.** `recon` is already a land unit with range 4. Is air recon a new aircraft, or the existing `recon` given the air domain?

**الاحتلال:**

> **T-022 9.** **What the occupier gets.** A share of the region's yield, all of it, or nothing until it is administered? This is the source list in `T-008 A4`.

> **T-022 11.** **Resistance, as what.** A rule on the occupier's forces (`attritionFor`), a number on the region (`stabilityOf`), or both? The first reuses the attrition machinery, the second the economy's, both is two changes.

> **T-022 12.** **Annexation.** The backlog records the idea with no task. Does annexation mean the tiles change owner permanently (which `resolveFight` already does), or is it a state between owned and unowned that the engine does not have?

**الإجابة:**

---

**بعد الرد:** T-022 تتحول لتنفيذ بقرارك انت، وأي تغيير في معايير القبول يتعرض عليك الأول.
