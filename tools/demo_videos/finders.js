// The finders and their filters, part by part (the second video). Run after scenes.js on the same copy, so the
// demo patient of the first video (implants 36 and 46, healing) shows in the searches:
//   node tools/demo_videos/finders.js REC_DIR [part ...]
const path = require('path');
const { Segment, sleep } = require('./recorder');

const OUT = process.argv[2];
const PATIENT = 'محمود سعيد الشربيني';
const seg = (part, name) => new Segment(path.join(OUT, part, name), { readCap: 7.0 });
const link = (p, text) => p.locator('main a', { hasText: text }).first();
const section = (p, text) => p.locator('button.accordion-button', { hasText: text }).first();
const SEARCH = '/surgery/finder/?dentist_kind=candidate&jaw=lower&region=posterior&torque_min=35';

const parts = {
  // 1. The five finders
  async tabs() {
    const s = seg('1-tabs', 'a');
    await s.open('headcia');
    await s.start('/chart/plans/');
    const p = s.page;
    await s.caption('Five finders behind one row of tabs: implant plans, restorative plans, implant cases, restorative cases and complications.',
      'خمس صفحات بحث في صف واحد: خطط الزرع، خطط التركيبات والحشو، حالات الزرع، حالات التركيبات، والمضاعفات.');
    await s.hold(1.2);
    for (const tab of ['Plans: restorative', 'Cases and statistics: implants', 'Cases and statistics: restorative', 'Implant complications']) {
      await s.tap(p.locator('.finder-tab', { hasText: tab }), { nav: true, after: 500 });
    }
    await s.caption('The owner and the head of CIA see all five; the team head sees the plans and the complications.',
      'المدير ورئيس الأكاديمية بيشوفوا الخمسة، ورئيس فريق الأطباء بيشوف الخطط والمضاعفات.');
    await s.stop();
  },

  // 2. The implant finder: ready searches and status chips
  async quick() {
    const s = seg('2-quick', 'a');
    await s.open('headcia');
    await s.start('/surgery/finder/');
    const p = s.page;
    await s.caption('The implant finder: every implant and every surgical site written on a surgery chart.',
      'بحث الزرع: كل زرعة وكل مكان اتعملت فيه جراحة واتكتب في شارت العمليات.');
    await s.hold(1.5);
    await s.caption('Ready searches in one tap. Here: the implants still healing, waiting for the 2nd stage.',
      'بحث جاهز بضغطة: هنا الزرعات اللي لسه بتلتئم ومستنية المرحلة التانية.');
    await s.tap(link(p, 'Healing - waiting 2nd stage'), { nav: true });
    await s.bring(p.locator('.card', { hasText: 'results' }).last(), { block: 'top', force: true });
    await s.caption('Each row: surgery date, patient with age and gender, tooth, procedures, implant and size, operator 1, status.',
      'كل سطر: تاريخ العملية، المريض وسنه ونوعه، السنة، الإجراءات، الزرعة ومقاسها، الجرّاح، والحالة.');
    await s.read();
    await s.bring(p.locator('text=Implant status:').first(), { force: true });
    await s.caption('Status chips add or remove a status. "Uncovered" adds the implants waiting for the impression.',
      'أزرار الحالة بتضيف أو بتشيل حالة: «اتكشفت» بتضيف الزرعات المستنية الطبعة.');
    await s.tap(p.locator('main a', { hasText: 'Uncovered (2nd stage)' }).last(), { nav: true });
    await s.scrollTo(0, 700);
    await s.caption('More ready searches: loaded, failed, sinus lift, GBR or block, immediate, full arch, guided, crowns, bridges, splitting, expansion.',
      'بحث جاهز تاني: المحمّلة، الفاشلة، رفع الجيب، الترقيع، الفوري، الفك الكامل، بالدليل، الطرابيش، الكباري، الشق والتوسيع.');
    await s.stop();
  },

  // 3. Every filter of the implant finder
  async filters() {
    const s = seg('3-filters', 'a');
    await s.open('headcia');
    await s.start('/surgery/finder/');
    const p = s.page;
    await s.bring(p.locator('#filters'), { block: 'top', force: true });
    await s.caption('Or build your own search. The filters are in six parts; tap a part to open it.',
      'أو اعمل البحث بنفسك: الفلاتر في ٦ أجزاء، اضغط على الجزء يفتح.');
    await s.hold(0.8);
    await s.caption('What and when: implants only, or every surgical site (extractions and sinus lifts too), and the surgery dates.',
      'إيه وإمتى: الزرعات بس أو كل مكان جراحة (الخلع ورفع الجيب كمان)، وتواريخ العمليات.');
    await s.choose(p.locator('#id_result'), 'implants');
    await s.read();
    await s.tap(section(p, 'What and when'), { after: 500 });  // fold it to make room
    await s.tap(section(p, 'Patient'), { after: 600 });
    await s.caption('Patient: gender, age from–to, smoker, diabetic (from the exam or what he told the desk), other diseases, governorate, how he heard of us.',
      'المريض: النوع، السن من لحد، مدخن، سكر (من الكشف أو من كلامه للاستقبال)، أمراض تانية، المحافظة، وعرفنا منين.');
    await s.bring(p.locator('#id_referral_source'), { force: true });
    await s.hold(1.0);
    await s.read();
    await s.tap(section(p, 'Patient'), { after: 400 });
    await s.tap(section(p, 'Team'), { after: 600 });
    await s.caption('Team: any dentist of the team, operator 1, the kind of dentist (here: course candidates), the batch, the instructor.',
      'الفريق: أي طبيب في الفريق، الجراح الأول، نوع الطبيب (هنا: الدارسين)، الدفعة، والمشرف.');
    await s.choose(p.locator('#id_dentist_kind'), 'candidate');
    await s.hold(0.8);
    await s.read();
    await s.tap(section(p, 'Team'), { after: 400 });
    await s.tap(section(p, 'Site and procedure'), { after: 600 });
    await s.caption('Site: teeth (36, 46 or 34-37), upper or lower jaw, front or back, tooth type, and the procedures: any of them, or all together.',
      'المكان: الأسنان (٣٦، ٤٦ أو ٣٤-٣٧)، فك علوي أو سفلي، أمامي أو خلفي، نوع السنة، والإجراءات: أي واحد منهم أو كلهم مع بعض.');
    await s.choose(p.locator('#id_jaw'), 'lower');
    await s.choose(p.locator('#id_region'), 'posterior');
    await s.bring(p.locator('#id_procedures_all'), { force: true });
    await s.hold(0.6);
    await s.read();
    await s.tap(section(p, 'Site and procedure'), { after: 400 });
    await s.tap(section(p, 'Implant'), { after: 600 });
    await s.caption('Implant: company, line, diameter and length from–to, torque from–to, subcrestal, status, the prosthesis on it, full-arch case.',
      'الزرعة: الشركة، النوع، القطر والطول من لحد، العزم من لحد، تحت العظم، الحالة، التركيبة اللي عليها، والفك الكامل.');
    await s.type(p.locator('#id_torque_min'), '35');
    await s.bring(p.locator('#id_full_arch'), { force: true });
    await s.hold(0.6);
    await s.read();
    await s.tap(section(p, 'Implant'), { after: 400 });
    await s.tap(section(p, 'Surgery details'), { after: 600 });
    await s.caption('Surgery details: difficulty, bone particle, block graft and its donor site, membrane, soft tissue graft, temporary, suture.',
      'تفاصيل العملية: الصعوبة، نوع العظم، البلوك ومكان أخده، الغشاء، ترقيع اللثة، المؤقت، ونوع الخيط.');
    await s.bring(p.locator('#id_suture_material'), { force: true });
    await s.read();
    await s.tap(p.locator('#filters').locator('xpath=../..').locator('button.btn-primary', { hasText: 'Find' }), { nav: true });
    await s.caption('Found: lower back implants placed by candidates, with a torque of 35 Ncm or more.',
      'النتيجة: زرعات الفك السفلي الخلفية اللي ركّبها الدارسين بعزم ٣٥ أو أكتر.');
    await s.bring(p.locator('.card', { hasText: 'results' }).last(), { block: 'top', force: true });
    await s.stop();
  },

  // 4. The statistics of a search
  async stats() {
    const s = seg('4-stats', 'a');
    await s.open('headcia');
    await s.start(SEARCH);
    const p = s.page;
    await s.bring(p.locator('.stat-card').first(), { block: 'top', force: true });
    await s.caption('Every search counts: patients, surgeries, sites, implants, survival %, failed, loaded, waiting, days to loading, torque.',
      'أي بحث بيتعد: المرضى، العمليات، الأماكن، الزرعات، نسبة النجاح، الفاشل، المحمّل، المستني، أيام التحميل، والعزم.');
    await s.read();
    await s.caption('By procedure: sites, surgeries, patients. Tap a procedure to keep only its cases; tap again to remove it.',
      'حسب الإجراء: الأماكن والعمليات والمرضى. اضغط على إجراء يفضل هو بس، واضغط تاني يرجع.');
    await s.tap(p.locator('main table a', { hasText: 'Flap' }).first(), { nav: true, after: 900 });
    await s.tap(p.locator('main table a', { hasText: 'Flap' }).first(), { nav: true, after: 600 });
    await s.bring(p.locator('.card', { hasText: 'Prostheses on these implants' }).first(), { block: 'top', force: true });
    await s.caption('The prostheses on these implants: crowns, bridges, fixed full arch, overdenture, with units, implants, patients.',
      'التركيبات اللي على الزرعات: طرابيش، كباري، فك كامل ثابت أو متحرك، بالوحدات والزرعات والمرضى.');
    await s.read();
    await s.scrollTo(0, 700);
    await s.caption('Group quickly: one tap gives statistics by implant company, operator, guided or freehand, immediate or delayed, sinus, GBR…',
      'تجميع سريع: ضغطة بتعمل إحصائية حسب الشركة، الجراح، بدليل ولا من غير، فوري ولا متأخر، رفع الجيب، الترقيع…');
    await s.tap(p.locator('.quick-groups a', { hasText: 'Implant company' }), { nav: true });
    await s.bring(p.locator('.card-header', { hasText: 'Statistics by' }).first(), { block: 'top', force: true });
    await s.caption('For each company: sites, implants, patients, failed, survival with its bar, loaded, days to loading, torque and ISQ.',
      'لكل شركة: الأماكن، الزرعات، المرضى، الفاشل، النجاح بشريط، المحمّل، أيام التحميل، العزم والـISQ.');
    await s.read();
    await s.bring(p.locator('#id_group_by_2'), { force: true });
    await s.caption('A second key splits it again: company, then operator; or year, month, tooth, age group… 30 ways to group.',
      'وممكن تقسيم تاني: الشركة وبعدين الجراح، أو السنة، الشهر، السنة، فئة السن… ٣٠ طريقة للتجميع.');
    await s.choose(p.locator('#id_group_by_2'), 'operator');
    await s.tap(p.locator('#filters').locator('xpath=../..').locator('button.btn-primary', { hasText: 'Find' }), { nav: true });
    await s.bring(p.locator('.card-header', { hasText: 'Statistics by' }).first(), { block: 'top', force: true });
    await s.stop();
  },

  // 5. Save, export, and send the patients to the reception
  async send() {
    let s = seg('5-send', 'a');
    await s.open('headcia');
    await s.start('/surgery/finder/?status=placed');
    let p = s.page;
    const save = p.locator('form[action*="finder/save"]');
    await s.bring(save, { force: true });
    await s.caption('Save any search with a name: it becomes a button for every manager.',
      'احفظ أي بحث باسم: يبقى زرار عند كل المديرين.');
    await s.type(save.locator('input[name=name]'), 'Waiting 2nd stage', { delay: 50 });
    await s.tap(save.locator('button'), { nav: true });
    await s.hold(1.4);
    await s.caption('Export to Excel: every row with all its details, for reports and research.',
      'تصدير لإكسل: كل سطر بكل تفاصيله، للتقارير والأبحاث.');
    await s.tap(link(p, 'Export to Excel'), { after: 900 });
    await s.read();
    const send = p.locator('form[action*="to-call/new"]');
    await s.bring(send, { block: 'top', force: true });
    await s.caption('Send these patients to the reception: the title is written in Arabic by itself; add what to tell them.',
      'ابعت المرضى دول للاستقبال: العنوان بيتكتب بالعربي لوحده، واكتب هتقولّهم إيه.');
    await s.type(send.locator('input[name=message]'), 'ميعاد الكشف على الزرعة جه، كلّمنا نحجزلك', { delay: 30 });
    await s.tap(send.locator('summary'), { after: 700 });
    await s.caption('Untick anyone who should not be called, then send.', 'شيل العلامة من أي حد مش عايزه يتكلّم، وبعدين ابعت.');
    await s.tap(send.locator('input[name=patient]').nth(1), { after: 500 });
    await s.tap(send.locator('button', { hasText: 'Send to reception' }), { nav: true });
    await s.caption('The list keeps the reason for each patient (teeth and status) and every answer the reception writes.',
      'القايمة فيها سبب كل مريض (الأسنان والحالة) وكل رد بتكتبه السكرتيرة.');
    await s.stop();

    s = seg('5-send', 'b');
    await s.open('secretary');
    await s.start('/patients/calls-today/');
    p = s.page;
    await s.caption('At the reception the list joins "Calls today", in Arabic, with a button for each answer.',
      'في الاستقبال القايمة بتدخل «مكالمات النهارده» بالعربي، وزرار لكل رد.');
    await s.tap(p.locator('main a[href="?kind=list"]'), { nav: true });
    const row = p.locator('.call-row', { hasText: PATIENT }).filter({ has: p.locator('button[value=no_answer]') }).first();
    await s.bring(row, { force: true });
    await s.caption('Book, no answer, call again later or not interested: one tap, and whoever sent the list sees it.',
      'احجز، مردّش، يتكلم تاني، أو مش مهتم: ضغطة واحدة، واللي بعت القايمة بيشوف الرد.');
    await s.tap(row.locator('button[value=no_answer]'), { nav: true });
    await s.stop();
  },

  // 6. The treatment plan finders
  async plans() {
    const s = seg('6-plans', 'a');
    await s.open('headcia');
    await s.start('/chart/plans/');
    const p = s.page;
    await s.caption('The plan finder searches the treatment plans: what is planned and not done yet.',
      'بحث الخطط بيدوّر في خطط العلاج: على اللي متخطط ولسه متعملش.');
    await s.hold(0.8);
    await s.caption('Filters: plan status (none ticked = open plans), difficulty, planned procedure, the done ones too, phase, teeth, crown, bridge or full arch.',
      'الفلاتر: حالة الخطة (من غير علامة = المفتوحة)، الصعوبة، الإجراء المخطط، واللي اتعمل كمان، المرحلة، الأسنان، طربوش أو كوبري أو فك كامل.');
    await s.pick(p.locator('#id_procedures'), ['15']);
    await s.bring(p.locator('#id_dentist'), { force: true });
    await s.caption('Also who planned it, gender, age, the planning dates, and patients with no upcoming appointment.',
      'وكمان مين خطط، النوع، السن، تاريخ الخطة، والمرضى اللي مالهمش ميعاد جاي.');
    await s.hold(1.0);
    await s.tap(p.locator('main form button.btn-primary', { hasText: 'Find' }), { nav: true });
    await s.bring(p.locator('.card', { hasText: 'results' }).last(), { block: 'top', force: true });
    await s.caption('Every case planned for guided surgery: the plan and its status, difficulty, teeth, dentist and next appointment.',
      'كل الحالات المتخطط لها جراحة بالدليل: الخطة وحالتها، الصعوبة، الأسنان، الطبيب، والميعاد الجاي.');
    await s.read();
    await s.scrollTo(0, 600);
    await s.tap(p.locator('.finder-tab', { hasText: 'Plans: restorative' }), { nav: true });
    await s.caption('The restorative plans have the same filters for crowns, bridges, fillings and root canals; both go to Excel or to the reception.',
      'خطط التركيبات والحشو ليها نفس الفلاتر، والاتنين بيروحوا لإكسل أو للاستقبال.');
    await s.scrollBy(500, 900);
    await s.stop();
  },

  // 7. Restorative cases and statistics
  async restorative() {
    const s = seg('7-restorative', 'a');
    await s.open('headcia');
    await s.start('/clinical/restorative-finder/');
    const p = s.page;
    await s.caption('Restorative cases: every treatment step written in the log, with its statistics.',
      'حالات العلاج والتركيبات: كل خطوة اتكتبت في سجل العلاج، بإحصائياتها.');
    await s.hold(0.8);
    await s.caption('Filters: dates, kind of work, step, crown/bridge/full arch, teeth, jaw, region, material, operator and his kind, checked by a supervisor, gender, age.',
      'الفلاتر: التاريخ، نوع الشغل، الخطوة، طربوش/كوبري/فك كامل، الأسنان، الفك، المنطقة، الخامة، الطبيب ونوعه، راجعه مشرف ولا لأ، النوع، والسن.');
    await s.tap(p.locator('main input[name=groups][value=fixed]'), { after: 500 });
    await s.bring(p.locator('#id_material'), { force: true });
    await s.read();
    await s.tap(p.locator('main form button.btn-primary', { hasText: 'Find' }), { nav: true });
    await s.bring(p.locator('.stat-card').first(), { block: 'top', force: true });
    await s.caption('Fixed prosthodontics: steps done, teeth, patients, and the share checked by a supervisor with the mean grade.',
      'التركيبات الثابتة: الخطوات، الأسنان، المرضى، ونسبة اللي راجعها المشرف ومتوسط الدرجة.');
    await s.read();
    await s.scrollTo(0, 600);
    await s.tap(p.locator('main a', { hasText: 'Material' }).first(), { nav: true });
    await s.bring(p.locator('.card-header', { hasText: 'Statistics by' }).first(), { block: 'top', force: true });
    await s.caption('Grouped by material in one tap, or by step, operator, tooth or month.',
      'تجميع حسب الخامة بضغطة، أو حسب الخطوة أو الطبيب أو السنة أو الشهر.');
    await s.stop();
  },

  // 8. Implant complications
  async complications() {
    const s = seg('8-complications', 'a');
    await s.open('headcia');
    await s.start('/surgery/complications/');
    const p = s.page;
    await s.caption('Implant complications: filter by dates, group, complication, when it showed, outcome, implant type and operator.',
      'مضاعفات الزرع: فلتر بالتاريخ، المجموعة، نوع المضاعفة، ظهرت إمتى، النتيجة، نوع الزرعة، والجراح.');
    await s.hold(1.0);
    await s.bring(p.locator('.stat-card').first(), { block: 'top', force: true });
    await s.caption('The numbers: complications, implants with one out of all, patients, still followed; by group with its %, the most frequent, the tissue checks.',
      'الأرقام: المضاعفات، الزرعات اللي فيها مشكلة من الكل، المرضى، اللي لسه بنتابعه؛ حسب المجموعة بالنسبة، الأكتر حصولًا، وكشف الأنسجة.');
    await s.read();
    await s.bring(p.locator('main table').last(), { block: 'top', force: true });
    await s.caption('Each one: months after the surgery, tooth, implant, when, severity, treatment and outcome (resolved in days, improving, lost).',
      'كل حالة: بعد كام شهر من العملية، السنة، الزرعة، إمتى، الشدة، العلاج، والنتيجة (اتحلت في كام يوم، بتتحسن، اتشالت).');
    await s.read();
    await s.scrollTo(0, 600);
    await s.choose(p.locator('main select[name=outcome]'), 'open');
    await s.tap(p.locator('main form button', { hasText: 'Filter' }).first(), { nav: true });
    await s.caption('Here: the ones still being followed. "Excel (for papers)" gives every detail for a research paper.',
      'هنا: اللي لسه بنتابعها. و«إكسل للأبحاث» بيطلّع كل التفاصيل للورق العلمي.');
    await s.stop();
  },
};

(async () => {
  const names = process.argv.slice(3);
  for (const name of (names.length ? names : Object.keys(parts))) {
    const t = Date.now();
    await parts[name]();
    console.log(name, 'recorded in', ((Date.now() - t) / 1000).toFixed(1), 's');
  }
})().catch(e => { console.error(e); process.exit(1); });
