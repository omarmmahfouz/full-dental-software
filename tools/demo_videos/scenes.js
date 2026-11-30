// The demo case, chapter by chapter. Run on a fresh copy (tools/demo_videos/reset.sh), every chapter in order:
//   node tools/demo_videos/scenes.js REC_DIR [chapter ...]
// The chapters pass the new patient and visit to each other through REC_DIR/state.json, so a chapter cannot be
// recorded again alone: reset the copy and record them all.
const fs = require('fs');
const path = require('path');
const { Segment, sleep } = require('./recorder');

const OUT = process.argv[2];
const PATIENT = 'محمود سعيد الشربيني';
const statePath = path.join(OUT, 'state.json');
const state = fs.existsSync(statePath) ? JSON.parse(fs.readFileSync(statePath)) : {};
const save = () => fs.writeFileSync(statePath, JSON.stringify(state, null, 1));

function seg(chapter, name) { return new Segment(path.join(OUT, chapter, name)); }
const row = (s, text) => s.page.locator('tr', { hasText: text }).first();

const chapters = {
  // 1. Logging in on the tablet, the bottom bar and the menu
  async login() {
    const s = seg('1-login', 'a');
    await s.open('secretary', 'CIA', { login: false });
    await s.start('/login/?place=CIA');
    await s.caption('One login page for every place: tap the place, then log in.',
      'صفحة دخول واحدة لكل الأماكن: اضغط على المكان وادخل.');
    await s.hold(1.6);
    await s.tap(s.page.locator('.place-tile.place-CIA'), { nav: true });
    await s.type(s.page.locator('#id_username'), 'secretary', { delay: 70 });
    await s.type(s.page.locator('#id_password'), process.env.VIDEO_PASSWORD || 'Tablet#Cia2026', { delay: 40 });
    await s.tap(s.page.locator('form button.btn-primary'), { nav: true });
    await s.caption('The reception works in Arabic; the dentists and the owner in English.',
      'الاستقبال شغال بالعربي، والأطباء والمدير بالإنجليزي.');
    await s.hold(3.2);
    await s.caption('Big buttons for fingers, and a bar at the bottom with the main pages.',
      'زراير كبيرة للصوابع، وشريط تحت فيه أهم الصفحات.');
    await s.hold(2.4);
    await s.tap(s.page.locator('.bottom-bar button[data-bs-target="#mainNav"]'), { after: 900 });
    await s.caption('"Menu" slides the whole menu in from the side.', '«القائمة» بتفتح كل الصفحات من الجنب.');
    await s.hold(2.4);
    await s.tap(s.page.locator('#mainNav .btn-close'), { after: 700, bring: false });
    await s.stop();
  },

  // 2. The first phone call, then the booking
  async booking() {
    const s = seg('2-booking', 'a');
    await s.open('secretary');
    await s.start('/patients/calls/new/');
    await s.caption('Demo case: a man calls, asking for implants.', 'حالة تجريبية: مريض بيتصل عايز يركّب زرعات.');
    await s.hold(1.2);
    const p = s.page;
    await s.type(p.locator('#id_full_name'), PATIENT, { delay: 55 });
    await s.type(p.locator('#id_phone_primary'), '01012345678', { delay: 45 });
    await s.type(p.locator('#id_age'), '52');
    await s.choose(p.locator('#id_gender'), 'M');
    await s.caption('The call is written in seconds: mobile, missing teeth, health, how he heard of us.',
      'المكالمة بتتكتب في ثواني: الموبايل، الأسنان الناقصة، الحالة الصحية، وعرفنا منين.');
    await s.choose(p.locator('#id_missing_teeth'), 'multiple');
    await s.type(p.locator('#id_missing_teeth_notes'), '36, 46');
    await s.tap(p.locator('input[name=medical_conditions][value="2"]'));
    await s.choose(p.locator('#id_referral_source'), '2');
    await s.tap(p.locator('form button.btn-primary').filter({ hasText: /حفظ/ }), { nav: true, bring: false });
    await s.caption('He wants an appointment: one tap on "Book".', 'عايز ميعاد؟ ضغطة واحدة على «احجزي معاد».');
    await s.hold(1.6);
    await s.tap(p.locator('form[action*="/book/"] button'), { nav: true });
    state.patient = Number(new URL(p.url()).searchParams.get('patient'));
    await p.waitForSelector('.free-time');
    await sleep(600);
    await s.scrollTo(0, 600);
    await s.caption('The nearest free times are ready: one tap fills the day, time, room and dentist.',
      'أقرب المواعيد الفاضية جاهزة: ضغطة بتملا اليوم والساعة والغرفة والطبيب.');
    await s.hold(1.8);
    await s.tap(p.locator('.free-time', { hasText: 'منى رفعت' }).first(), { after: 700 });
    await s.choose(p.locator('#id_procedure'), '1');
    await s.tap(p.locator('#appointment-form button.btn-primary'), { nav: true });
    state.appointment = Number(p.url().match(/appointments\/(\d+)/)[1]);
    save();
    await s.caption('Booked with Dr. Mona. The WhatsApp confirmation is ready to send.',
      'اتحجز مع د. منى، ورسالة التأكيد على واتساب جاهزة.');
    await s.hold(1.2);
    await s.bring(p.locator('.card', { hasText: 'واتساب' }).last(), { block: 'top', force: true });
    await s.hold(2.4);
    await s.stop();
  },

  // 3. The day of the visit at the reception
  async reception() {
    const s = seg('3-reception', 'a');
    await s.open('secretary');
    await s.start('/');
    const p = s.page;
    await s.caption('On the day, the reception board follows the clock.', 'يوم الزيارة: شاشة الاستقبال ماشية بالساعة.');
    await s.hold(1.2);
    await s.tap(p.locator('.bottom-bar a[href="/schedule/today/"]'), { nav: true });
    await s.hold(1.4);
    await s.bring(p.locator('.card', { hasText: 'الآن' }).first(), { block: 'top', force: true });
    await s.hold(1.8);
    await s.caption('He arrived: tap "Arrived", then "Entered room".', 'المريض وصل: «وصل» وبعدين «دخل الغرفة».');
    await s.tap(row(s, PATIENT).locator('button[value=arrive]'), { nav: true });
    await s.hold(0.6);
    await s.tap(row(s, PATIENT).locator('button[value=enter]'), { nav: true });
    await s.bring(row(s, PATIENT), { force: true });
    await s.caption('The times are kept, and Dr. Mona is told at once, with a sound.',
      'الأوقات بتتسجل، والدكتورة بيوصلها تنبيه فورًا بصوت.');
    await s.hold(3.2);
    await s.stop();
  },

  // 4. The dentist: the visit page, the examination and the chart
  async exam() {
    const s = seg('4-exam', 'a');
    await s.open('dentist1');
    await s.start('/');
    const p = s.page;
    await s.caption("Dr. Mona's tablet, in English: her day, and the patient in the room.",
      'تابلت د. منى بالإنجليزي: يومها، والمريض اللي في الغرفة.');
    await s.hold(2.6);
    await s.goto(`/schedule/visit/${state.appointment}/`);
    await s.caption('The visit page leads the dentist step by step, with the medical alerts on top.',
      'صفحة الزيارة بتمشي مع الطبيب خطوة بخطوة، والتنبيهات الطبية فوق.');
    await s.hold(2.6);
    await s.tap(p.locator('main a', { hasText: 'Dental chart' }).first(), { nav: true });
    await s.hold(0.8);
    await s.tap(p.locator('main a', { hasText: 'Examination & history' }).first(), { nav: true });
    await s.type(p.locator('#id_chief_complaint'), 'Missing lower molars, wants fixed teeth', { delay: 28 });
    await s.caption('Tap the teeth instead of typing them: 36 and 46 are missing.',
      'بدل الكتابة: اضغط على الأسنان، ٣٦ و٤٦ ناقصين.');
    await s.tap(p.locator('#id_teeth_missing').locator('xpath=..').locator('.teeth-picker-open'), { after: 700 });
    await s.tap(p.locator('#teeth-picker [data-tooth="36"]'), { bring: false, after: 300 });
    await s.tap(p.locator('#teeth-picker [data-tooth="46"]'), { bring: false, after: 500 });
    await s.tap(p.locator('#teeth-picker [data-pick="done"]'), { bring: false, after: 700 });
    const chart = p.locator('text=The dental chart (it changes as you write the teeth below)');
    await s.bring(chart, { block: 'top', force: true });
    await s.scrollBy(170, 600);
    await s.caption('The chart is drawn like real teeth and changes while she writes.',
      'الشارت مرسوم زي الأسنان الحقيقية، وبيتغيّر وهي بتكتب.');
    await s.hold(3.0);
    await s.type(p.locator('#id_bp_clinic_systolic'), '135');
    await s.type(p.locator('#id_bp_clinic_diastolic'), '85');
    await s.caption('Blood pressure and sugar are read in the clinic; high readings are flagged.',
      'الضغط والسكر بيتقاسوا في العيادة، والقراءة العالية بتتعلّم.');
    await s.hold(1.4);
    await s.tap(p.locator('form button.btn-primary', { hasText: 'Save' }).first(), { nav: true, bring: false });
    await s.caption('Saved: the examination is kept like the CIA paper chart, ready to print.',
      'اتحفظ: الكشف محفوظ زي ورقة شارت الأكاديمية، وجاهز للطباعة.');
    await s.hold(1.6);
    await s.tap(p.locator('main a', { hasText: 'Dental chart' }).first(), { nav: true });
    await s.hold(0.8);
    await s.tap(p.locator('main a', { hasText: 'Treatment plan' }).first(), { nav: true });
    await s.caption('"The file, step by step": what is done is ticked, and the plan comes next.',
      '«الملف خطوة بخطوة»: اللي خلص عليه علامة، والخطة هي اللي جاية.');
    await s.hold(1.0);
    await s.caption('The plan: choose the implant, then "All missing teeth" picks 36 and 46 at once.',
      'خطة العلاج: اختار الزرعة، و«كل الأسنان الناقصة» بتختار ٣٦ و٤٦ مرة واحدة.');
    await s.choose(p.locator('#id_difficulty'), 'simple');
    await s.choose(p.locator('#id_approved_by'), '1');
    await s.choose(p.locator('[name="items-0-step_type"]'), '14');
    await s.tap(p.locator('[name="items-0-teeth"]').locator('xpath=..').locator('.teeth-picker-open'), { after: 800 });
    await s.tap(p.locator('#teeth-picker [data-pick="missing"]'), { bring: false, after: 900 });
    await s.tap(p.locator('#teeth-picker [data-pick="done"]'), { bring: false, after: 600 });
    await s.type(p.locator('[name="items-0-fee"]'), '16000');
    await s.tap(p.locator('form button.btn-primary', { hasText: 'Save' }).first(), { nav: true, bring: false });
    await s.caption('Saved and approved: the planned implants show on the chart, and the plan prints for the patient.',
      'اتحفظت واتعتمدت: الزرعات المخططة بتظهر على الشارت، والخطة بتتطبع للمريض.');
    await s.hold(1.5);
    await s.scrollBy(260, 700);
    await s.stop();
  },

  // 5. The implant surgery chart, the prescription and the instructions
  async surgery() {
    const s = seg('5-surgery', 'a');
    await s.open('dentist1');
    await s.start(`/schedule/visit/${state.appointment}/`);
    const p = s.page;
    await s.caption('Surgery: the surgery chart opens from the visit.', 'العملية: شارت الجراحة بيتفتح من صفحة الزيارة.');
    await s.hold(1.4);
    await s.tap(p.locator('main a', { hasText: 'Surgery chart' }).first(), { nav: true });
    await s.caption('The team: the supervisor, the candidate who operates, and the assistant.',
      'الفريق: المشرف، والدارس اللي بيركّب، والمساعد.');
    await s.choose(p.locator('#id_main_supervisor'), '1');
    await s.choose(p.locator('#id_instructor'), '1');
    await s.choose(p.locator('#id_operator_1'), '5');
    await s.choose(p.locator('#id_assistant'), '8');
    await s.bring(p.locator('[data-arch-designer]'), { block: 'top', force: true });
    await s.caption('The design works like a scanner: choose a tool, then tap the teeth.',
      'التصميم زي السكانر: اختار الأداة، واضغط على الأسنان.');
    await s.hold(1.0);
    await s.tap(p.locator('[data-arch-designer] [data-tooth="36"]'), { after: 450 });
    await s.tap(p.locator('[data-arch-designer] [data-tooth="46"]'), { after: 450 });
    await s.choose(p.locator('[data-arch-system]'), '1');
    await s.tap(p.locator('[data-arch-sequence]'), { after: 900 });
    const m = p.locator('.modal.show');
    await s.caption('Sizes by tap. The implant is taken from stock by its lot.',
      'المقاس بضغطة، والزرعة بتتخصم من المخزن برقم اللوط.');
    await s.tap(m.locator('[data-seq-chips="implant_diameter"] [data-value="4.0"]'));
    await s.tap(m.locator('[data-seq-chips="implant_length"] [data-value="10"]'), { after: 700 });
    await s.tap(m.locator('.seq-lot').first());
    await s.type(m.locator('#seq-torque'), '35');
    await s.tap(m.locator('[data-seq-next]'), { after: 600 });
    await s.tap(m.locator('[data-seq-same]'), { after: 800 });
    await s.tap(m.locator('.seq-lot').first());
    await s.tap(m.locator('[data-seq-next]'), { after: 900 });
    await s.hold(0.6);
    await s.tap(p.locator('button', { hasText: 'Save surgery chart' }), { nav: true, bring: false });
    state.surgery = Number(new URL(p.url()).searchParams.get('surgery'));
    save();
    await s.caption('The suggested prescription opens by itself; any brand of the group can replace another.',
      'الروشتة المقترحة بتفتح لوحدها، وأي اسم تجاري من نفس المجموعة ممكن يتبدل.');
    await s.hold(2.6);
    await s.tap(p.locator('button', { hasText: 'Save and print' }), { nav: true });
    await s.hold(1.6);
    await s.tap(p.locator('main a', { hasText: 'Next: post-op instructions' }).first(), { nav: true });
    await s.caption('Then the post-op instructions in Arabic, and the date of the next visit.',
      'وبعدها تعليمات ما بعد العملية بالعربي، وميعاد الزيارة الجاية.');
    await s.hold(1.6);
    await s.scrollBy(380, 900);
    await s.hold(2.2);
    await s.goto(`/chart/patient/${state.patient}/`);
    await s.caption('The dental chart now shows the two implants.', 'والشارت دلوقتي فيه الزرعتين.');
    await s.scrollBy(140, 500);
    await s.hold(2.8);
    await s.stop();
  },

  // 6. The bill, the checkout and the payment
  async checkout() {
    let s = seg('6-checkout', 'a');
    await s.open('dentist1');
    await s.start(`/schedule/visit/${state.appointment}/`);
    let p = s.page;
    await s.caption('Dr. Mona writes the bill and sends it to the reception.',
      'الدكتورة بتكتب الفاتورة وتبعتها للاستقبال.');
    await s.tap(p.locator('main a', { hasText: 'Write the bill' }).first(), { nav: true });
    await s.tap(p.locator('button', { hasText: 'Consultation — 200' }).first(), { after: 500 });
    await s.choose(p.locator('[name="lines-1-service"]'), '9');
    await s.type(p.locator('[name="lines-1-teeth"]'), '36, 46');
    await s.type(p.locator('[name="lines-1-price"]'), '16000');
    await s.tap(p.locator('button', { hasText: 'Send the bill to the reception' }), { nav: true });
    await s.hold(1.0);
    await s.stop();

    s = seg('6-checkout', 'b');
    await s.open('secretary');
    await s.start('/schedule/today/');
    p = s.page;
    await s.caption('He leaves: tap "Left" and the checkout opens.', 'المريض ماشي: «انصرف» وصفحة الخروج بتفتح.');
    await s.tap(row(s, PATIENT).locator('button[value=leave]'), { nav: true });
    await s.caption('Everything for the desk on one page: the bill, the prescription, the next visit.',
      'كل اللي محتاجاه السكرتيرة في صفحة واحدة: الفاتورة، والروشتة، والزيارة الجاية.');
    await s.hold(2.6);
    const pay = p.locator('form.checkout-pay').first();
    await s.caption('He pays part now, in cash, card, Fawry, InstaPay or a wallet.',
      'بيدفع جزء دلوقتي: كاش أو كارت أو فوري أو إنستاباي أو محفظة.');
    await s.type(pay.locator('input[name$="amount"]'), '10000', { clear: true });
    const cash = pay.locator('input[value="cash"]');
    const cashLabel = pay.locator(`label[for="${await cash.getAttribute('id')}"]`);
    if (await cashLabel.count()) await s.tap(cashLabel, { after: 400 });
    await s.tap(pay.locator('button.btn-success'), { nav: true });
    await s.caption('The receipt is saved; what is left stays on his account.',
      'الإيصال اتسجل، والباقي على حسابه.');
    await s.hold(2.6);
    await s.stop();
  },

  // 7. The academy: the supervisor's grades, the candidate's file, the installments
  async academy() {
    let s = seg('7-academy', 'a');
    await s.open('supervisor');
    await s.start('/clinical/approve/');
    let p = s.page;
    await s.caption("The supervisor grades his day's work on the tablet.", 'المشرف بيقيّم شغل يومه من التابلت.');
    await s.hold(1.2);
    const item = p.locator('.grade-item', { hasText: PATIENT }).first();
    await s.bring(item, { force: true });
    await s.hold(0.6);
    await s.tap(item.locator('input[name=grade_operator_1][value="4"] + span'));
    await s.tap(item.locator('input[name=grade_assistant][value="5"] + span'));
    await s.type(item.locator('input[name=notes]'), 'Good parallel implants', { delay: 35 });
    await s.tap(item.locator('button.btn-success'), { nav: true });
    await s.hold(1.0);
    await s.stop();

    s = seg('7-academy', 'b');
    await s.open('headcia');
    await s.start('/dentists/5/');
    p = s.page;
    await s.caption("Each candidate's file: implants placed and still needed, payments and grades.",
      'ملف كل دارس: الزرعات اللي ركّبها واللي فاضلة، والمدفوع، والتقييم.');
    await s.hold(3.4);
    await s.goto('/academy/installments/');
    await s.caption("The month's installments, with a WhatsApp reminder in one tap.",
      'أقساط الشهر، والتذكير على واتساب بضغطة واحدة.');
    await s.hold(3.0);
    await s.stop();
  },

  // 8. The owner
  async owner() {
    const s = seg('8-owner', 'a');
    await s.open('owner');
    await s.start('/');
    const p = s.page;
    await s.caption('The owner sees the four places side by side: CIA, El Khadem, CIC and the lab.',
      'المدير بيشوف الأماكن الأربعة جنب بعض: الأكاديمية والخادم وCIC والمعمل.');
    await s.hold(2.4);
    await s.scrollBy(420, 1200);
    await s.hold(1.4);
    await s.tap(p.locator('.bottom-bar a', { hasText: 'Dashboard' }), { nav: true });
    await s.caption('...and the dashboard, the reports and every setting.', '...ولوحة المتابعة، والتقارير، وكل الإعدادات.');
    await s.hold(3.2);
    await s.stop();
  },
};

(async () => {
  const names = process.argv.slice(3);
  for (const name of (names.length ? names : Object.keys(chapters))) {
    const t = Date.now();
    await chapters[name]();
    console.log(name, 'recorded in', ((Date.now() - t) / 1000).toFixed(1), 's');
  }
})().catch(e => { console.error(e); process.exit(1); });
