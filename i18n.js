// Hebrew / English. The app is written in English; in Hebrew mode this file translates what is on screen as it appears.
// It watches the page and swaps each known English text for its Hebrew version, so app.js needs no changes per string.
// Keys: '#' = a number (kept as is), '@M' = a month name, '@W' = a weekday (both translated). Coach-written text is not translated.
(() => {
  const KEY = 'im_lang';
  const MON = { January: 'ינואר', February: 'פברואר', March: 'מרץ', April: 'אפריל', June: 'יוני', July: 'יולי', August: 'אוגוסט', September: 'ספטמבר', October: 'אוקטובר', November: 'נובמבר', December: 'דצמבר',
    Jan: 'ינו׳', Feb: 'פבר׳', Mar: 'מרץ', Apr: 'אפר׳', May: 'מאי', Jun: 'יוני', Jul: 'יולי', Aug: 'אוג׳', Sep: 'ספט׳', Sept: 'ספט׳', Oct: 'אוק׳', Nov: 'נוב׳', Dec: 'דצמ׳' };
  const DAY = { Sunday: 'יום ראשון', Monday: 'יום שני', Tuesday: 'יום שלישי', Wednesday: 'יום רביעי', Thursday: 'יום חמישי', Friday: 'יום שישי', Saturday: 'שבת',
    Sun: 'א׳', Mon: 'ב׳', Tue: 'ג׳', Wed: 'ד׳', Thu: 'ה׳', Fri: 'ו׳', Sat: 'ש׳' };
  const TOK = /([−+-]?\d+(?:[.:,]\d+)*)|\b(January|February|March|April|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sept|Sep|Oct|Nov|Dec)\b|\b(Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sun|Mon|Tue|Wed|Thu|Fri|Sat)\b/g;

  const HE = {
    // header, tabs, general
    'Road to Ironman': 'הדרך לאיירונמן', 'Week # of #': 'שבוע # מתוך #', '# days to Ironman': 'עוד # ימים לאיירונמן', '# day to Ironman': 'עוד יום אחד לאיירונמן',
    'Today': 'היום', 'Week': 'שבוע', 'Progress': 'התקדמות', 'Nutrition': 'תזונה', 'Plan': 'תוכנית', 'Sections': 'מסכים',
    'Loading…': 'טוען…', 'Loading training data…': 'טוען נתוני אימון…', 'Loading': 'טוען', 'Detail': 'פירוט', 'Close': 'סגירה', 'Back': 'חזרה',
    'Refresh data': 'רענון נתונים', 'Refresh': 'רענון', 'Refreshing…': 'מרענן…', 'Updated just now': 'עודכן עכשיו', 'Updated # min ago': 'עודכן לפני # דק׳', 'Updated #': 'עודכן ב־#',
    'Pull to refresh': 'משיכה לרענון', 'Release to refresh': 'שחרור לרענון', 'No connection, try again': 'אין חיבור, נסה שוב',
    'Change language': 'שינוי שפה', 'No data': 'אין נתונים', 'Nothing to show.': 'אין מה להציג.',
    'This screen could not be drawn from the current data.': 'לא ניתן להציג את המסך הזה מהנתונים הנוכחיים.', 'This detail could not be drawn.': 'לא ניתן להציג את הפירוט הזה.',
    'Sign in': 'כניסה', 'Password': 'סיסמה', 'Open dashboard': 'פתיחת הדשבורד', 'The password stays on this phone. Your training data is never stored in this site\'s code.': 'הסיסמה נשמרת רק בטלפון הזה. נתוני האימון שלך אף פעם לא נשמרים בקוד של האתר.',
    // sports, statuses, phases
    'Swim': 'שחייה', 'Bike': 'אופניים', 'Run': 'ריצה', 'Strength': 'כוח', 'Rings': 'טבעות', 'Mobility': 'מוביליטי', 'Rest': 'מנוחה',
    'Swim ›': 'שחייה ›', 'Bike ›': 'אופניים ›', 'Run ›': 'ריצה ›', 'Strength ›': 'כוח ›', 'Rings ›': 'טבעות ›', 'Mobility ›': 'מוביליטי ›',
    'Swim #': 'שחייה #', 'Bike #': 'אופניים #', 'Run #': 'ריצה #', 'Strength #': 'כוח #', 'Rings #': 'טבעות #', 'Mobility #': 'מוביליטי #', 'Mobility #.': 'מוביליטי #.',
    'done': 'בוצע', 'planned': 'מתוכנן', 'skipped': 'דולג', 'moved': 'הוזז', 'Done': 'בוצע', 'Planned': 'מתוכנן', 'Skipped': 'דולג', 'Quality': 'איכות', 'Not done': 'לא בוצע', 'Partly done': 'בוצע חלקית',
    'Re-base': 'בסיס מחדש', 'Aerobic base': 'בסיס אירובי', 'Build': 'בנייה', 'Ironman-specific': 'ספציפי לאיירונמן', 'Taper': 'טייפר', 'Recovery': 'התאוששות', 'Recovery week': 'שבוע התאוששות',
    'Re-base ›': 'בסיס מחדש ›', 'Aerobic base ›': 'בסיס אירובי ›', 'Build ›': 'בנייה ›', 'Ironman-specific ›': 'ספציפי לאיירונמן ›',
    'Productive': 'פרודוקטיבי', 'Maintaining': 'שמירה', 'Unproductive': 'לא פרודוקטיבי', 'Peaking': 'שיא', 'Detraining': 'ירידה בכושר', 'Overreaching': 'עומס יתר', 'Strained': 'מתוח',
    'PRODUCTIVE': 'פרודוקטיבי', 'MAINTAINING': 'שמירה', 'RECOVERY': 'התאוששות', 'UNPRODUCTIVE': 'לא פרודוקטיבי', 'PEAKING': 'שיא', 'DETRAINING': 'ירידה בכושר', 'OVERREACHING': 'עומס יתר',
    'Balanced': 'מאוזן', 'Unbalanced': 'לא מאוזן', 'BALANCED': 'מאוזן', 'UNBALANCED': 'לא מאוזן', 'Low': 'נמוך', 'LOW': 'נמוך', 'Poor': 'חלש', 'POOR': 'חלש',
    // Today
    'Ready to train': 'מוכן לאימון', 'Train with care': 'להתאמן בזהירות', 'Prioritise recovery': 'עדיפות להתאוששות', 'No readiness data yet': 'אין עדיין נתוני מוכנות', 'Readiness': 'מוכנות',
    'Last Garmin sync #': 'סנכרון גרמין אחרון #', 'Sleep': 'שינה', 'score #': 'ציון #', 'HRV': 'HRV', '# vs #d': '# מול # ימים', 'Resting HR': 'דופק מנוחה', 'Battery': 'סוללה', 'charged': 'נטען', 'ms': 'ms', 'bpm': 'פעימות',
    'Today’s training': 'האימונים של היום', 'Today’s workout': 'האימון של היום', 'Rest day. Recover well.': 'יום מנוחה. תתאושש טוב.', 'Up next': 'הבא בתור', 'Tomorrow': 'מחר', 'today': 'היום',
    'This week': 'השבוע', 'Week #': 'שבוע #', '· #% of target': '· #% מהיעד', '#% of target': '#% מהיעד', 'target #': 'יעד #', '# planned': '# מתוכנן', 'of # planned': 'מתוך # מתוכנן',
    // Form
    'Form': 'רעננות', 'Fresh': 'רענן', 'Steady': 'יציב', 'Building': 'בבנייה',
    'Rest or go very easy today.': 'היום מנוחה או אימון קל מאוד.', 'Keep easy days truly easy.': 'תשמור שהימים הקלים יהיו באמת קלים.', 'Good day for a hard session.': 'יום טוב לאימון קשה.', 'Fresh legs. Go hard or race.': 'רגליים רעננות. אפשר ללחוץ או להתחרות.',
    'Needs two weeks of training to read.': 'צריך שבועיים של אימונים כדי לקרוא את זה.', 'Load rising fast. Plan an easy day.': 'העומס עולה מהר. תתכנן יום קל.',
    'Form: # . # Tap for details.': 'רעננות: # . # לפרטים יש להקיש.', 'Form: not enough training yet to read.': 'רעננות: עדיין אין מספיק אימונים כדי לקרוא.',
    'Form: Overreaching. Rest or go very easy today. Tap for details.': 'רעננות: עומס יתר. היום מנוחה או אימון קל מאוד. לפרטים יש להקיש.',
    'Form: Building. Keep easy days truly easy. Tap for details.': 'רעננות: בבנייה. תשמור שהימים הקלים יהיו באמת קלים. לפרטים יש להקיש.',
    'Form: Steady. Good day for a hard session. Tap for details.': 'רעננות: יציב. יום טוב לאימון קשה. לפרטים יש להקיש.',
    'Form: Fresh. Fresh legs. Go hard or race. Tap for details.': 'רעננות: רענן. רגליים רעננות. אפשר ללחוץ או להתחרות. לפרטים יש להקיש.',
    'Fatigue #': 'עייפות #', 'Fitness #': 'כושר #', 'Form #': 'רעננות #', 'Plan →': 'תוכנית →', 'Fitness': 'כושר', 'Fatigue': 'עייפות', 'Ramp': 'קצב עלייה',
    'Fitness rose by # in this range; form is now building.': 'הכושר עלה ב־# בטווח הזה; הרעננות כרגע בבנייה.', 'Fitness rose by # in this range; form is now steady.': 'הכושר עלה ב־# בטווח הזה; הרעננות כרגע יציבה.',
    'Fitness rose by # in this range; form is now fresh.': 'הכושר עלה ב־# בטווח הזה; כרגע רענן.', 'Fitness rose by # in this range; form is now overreaching.': 'הכושר עלה ב־# בטווח הזה; כרגע בעומס יתר.',
    'Fitness fell by # in this range; form is now building.': 'הכושר ירד ב־# בטווח הזה; הרעננות כרגע בבנייה.', 'Fitness fell by # in this range; form is now steady.': 'הכושר ירד ב־# בטווח הזה; הרעננות כרגע יציבה.',
    'Fitness fell by # in this range; form is now fresh.': 'הכושר ירד ב־# בטווח הזה; כרגע רענן.', 'Fitness fell by # in this range; form is now overreaching.': 'הכושר ירד ב־# בטווח הזה; כרגע בעומס יתר.',
    'Fitness held steady in this range; form is now steady.': 'הכושר נשאר יציב בטווח הזה; הרעננות כרגע יציבה.', 'Fitness held steady in this range; form is now fresh.': 'הכושר נשאר יציב בטווח הזה; כרגע רענן.',
    'Fitness held steady in this range; form is now building.': 'הכושר נשאר יציב בטווח הזה; הרעננות כרגע בבנייה.', 'Fitness and fatigue chart.': 'גרף כושר ועייפות.',
    'How fresh you are, from your training load': 'כמה אתה רענן, לפי עומס האימונים', 'Your #-week average load': 'העומס הממוצע שלך ב־# שבועות', 'Your #-day average load': 'העומס הממוצע שלך ב־# ימים',
    'Fitness minus fatigue, as of yesterday': 'כושר פחות עייפות, נכון לאתמול', '# / week': '# לשבוע', 'How fast fitness grows. Safe up to #': 'כמה מהר הכושר עולה. בטוח עד #',
    'How to read it': 'איך לקרוא את זה', 'above #': 'מעל #', 'below #': 'מתחת ל־#', '# to #': '# עד #',
    'Hard training lowers form for a while. That is how fitness is built. Form above zero means you have absorbed it.': 'אימון קשה מוריד את הרעננות לזמן מה. ככה בונים כושר. רעננות מעל אפס אומרת שהגוף ספג את העומס.',
    'Race day': 'יום התחרות', 'projected form #': 'רעננות צפויה #', 'On track to be fresh on race day.': 'בדרך להיות רענן ביום התחרות.', 'Plan more taper before race day.': 'כדאי לתכנן יותר טייפר לפני התחרות.',
    'Race day looks steady. Taper a little more?': 'יום התחרות נראה יציב. אולי עוד קצת טייפר?', 'Race day: projected form #': 'יום התחרות: רעננות צפויה #',
    'Projected form on race day: #, fresh.': 'רעננות צפויה ביום התחרות: #, רענן.', 'Projected form on race day: #, steady.': 'רעננות צפויה ביום התחרות: #, יציב.',
    'Projected form on race day: #, building.': 'רעננות צפויה ביום התחרות: #, בבנייה.', 'Projected form on race day: #, overreaching.': 'רעננות צפויה ביום התחרות: #, עומס יתר.',
    'Dashed = projection from the plan: planned sessions first, then each week\'s target minutes. Aim for form between # and # on race day.': 'קו מקווקו = תחזית לפי התוכנית: קודם האימונים המתוכננים, ואחר כך דקות היעד של כל שבוע. היעד: רעננות בין # ל־# ביום התחרות.',
    'Based on': 'מבוסס על', '# days of training since # @M #.': '# ימי אימון מאז # @M #.', '# days of training since # @M #. Fitness is still settling: it needs about # weeks of data.': '# ימי אימון מאז # @M #. הכושר עדיין מתייצב: צריך בערך # שבועות של נתונים.',
    'Fitness is still settling: it needs about # weeks of data.': 'הכושר עדיין מתייצב: צריך בערך # שבועות של נתונים.',
    '# sessions had no Garmin load and were estimated from time and effort.': 'ל־# אימונים לא היה עומס מגרמין, והוא הוערך לפי זמן ומאמץ.', '# session had no Garmin load and was estimated from time and effort.': 'לאימון אחד לא היה עומס מגרמין, והוא הוערך לפי זמן ומאמץ.',
    'Load per hour from your sessions: Bike #': 'עומס לשעה מהאימונים שלך: אופניים #', 'Load per hour from your sessions: Run #': 'עומס לשעה מהאימונים שלך: ריצה #', 'Load per hour from your sessions: Swim #': 'עומס לשעה מהאימונים שלך: שחייה #',
    'Load per hour uses default values until you have more sessions.': 'העומס לשעה משתמש בערכי ברירת מחדל עד שיהיו יותר אימונים.',
    // Sleep
    'Sleep and easy heart rate': 'שינה ודופק באימונים קלים', 'Not enough data yet.': 'עדיין אין מספיק נתונים.',
    'After nights under # hours, your easy heart rate is # bpm higher.': 'אחרי לילות של פחות מ־# שעות, הדופק שלך באימונים קלים גבוה ב־# פעימות.',
    'After nights under # hours, your easy heart rate is # bpm lower.': 'אחרי לילות של פחות מ־# שעות, הדופק שלך באימונים קלים נמוך ב־# פעימות.',
    'Short nights have not changed your easy heart rate.': 'לילות קצרים לא שינו את הדופק שלך באימונים קלים.',
    'Needs # easy sessions after short nights and # after good ones. So far: # and #.': 'צריך # אימונים קלים אחרי לילות קצרים ו־# אחרי לילות טובים. עד עכשיו: # ו־#.',
    'Sleep and easy heart rate. After nights under # hours, your easy heart rate is # bpm higher. Tap for details.': 'שינה ודופק באימונים קלים. אחרי לילות של פחות מ־# שעות, הדופק באימונים קלים גבוה ב־# פעימות. לפרטים יש להקיש.',
    'Sleep and easy heart rate. After nights under # hours, your easy heart rate is # bpm lower. Tap for details.': 'שינה ודופק באימונים קלים. אחרי לילות של פחות מ־# שעות, הדופק באימונים קלים נמוך ב־# פעימות. לפרטים יש להקיש.',
    'Sleep and easy heart rate. Short nights have not changed your easy heart rate. Tap for details.': 'שינה ודופק באימונים קלים. לילות קצרים לא שינו את הדופק באימונים קלים. לפרטים יש להקיש.',
    'Sleep and easy heart rate. Not enough data yet. Tap for details.': 'שינה ודופק באימונים קלים. עדיין אין מספיק נתונים. לפרטים יש להקיש.',
    'Easy runs and rides, last # days': 'ריצות ורכיבות קלות, # הימים האחרונים', 'Under # h': 'פחות מ־# שעות', '# h or more': '# שעות ומעלה', '# sessions': '# אימונים', '# session': 'אימון אחד', '# bpm': '# פעימות',
    'Each number is how far your heart rate was from your usual easy heart rate for that sport. A higher heart rate at the same easy effort means the body is still recovering. After a short night, keep the session easy, or swap it for rest.': 'כל מספר מראה כמה הדופק שלך היה רחוק מהדופק הרגיל שלך באימון קל באותו ענף. דופק גבוה יותר באותו מאמץ קל אומר שהגוף עדיין מתאושש. אחרי לילה קצר, תשמור את האימון קל, או תחליף אותו במנוחה.',
    'Sleep from your Garmin for the night before. Hot sessions (feels like #°C or more) are left out.': 'שינה מהגרמין שלך, מהלילה שלפני. אימונים חמים (מורגש #°C ומעלה) לא נכללים.',
    // Prediction
    'Ironman distance': 'מרחק איירונמן', 'Predicted Ironman time': 'זמן צפוי לאיירונמן', 'Not enough data to predict yet.': 'עדיין אין מספיק נתונים לתחזית.',
    'About the same as last month.': 'בערך כמו בחודש שעבר.', '# min faster than last month.': 'מהיר ב־# דק׳ מהחודש שעבר.', '# min slower than last month.': 'איטי ב־# דק׳ מהחודש שעבר.',
    'Do an FTP test to unlock this.': 'אפשר לפתוח את זה עם מבחן FTP.', 'Needs a few rides with power.': 'צריך כמה רכיבות עם נתוני וואטים.', 'Needs a couple of recent swims.': 'צריך כמה שחיות מהזמן האחרון.', 'Needs a few runs of #+ minutes.': 'צריך כמה ריצות של #+ דקות.',
    'Predicted Ironman time about # hours # minutes. Tap for details.': 'זמן צפוי לאיירונמן: בערך # שעות ו־# דקות. לפרטים יש להקיש.',
    'Predicted Ironman time about # hours # minutes. About the same as last month. Tap for details.': 'זמן צפוי לאיירונמן: בערך # שעות ו־# דקות. בערך כמו בחודש שעבר. לפרטים יש להקיש.',
    'Race-time prediction: not enough data yet. Do an FTP test to unlock this. Tap for details.': 'תחזית זמן: עדיין אין מספיק נתונים. אפשר לפתוח את זה עם מבחן FTP. לפרטים יש להקיש.',
    'Race-time prediction: not enough data yet. Needs a few rides with power. Tap for details.': 'תחזית זמן: עדיין אין מספיק נתונים. צריך כמה רכיבות עם נתוני וואטים. לפרטים יש להקיש.',
    'Race-time prediction: not enough data yet. Needs a couple of recent swims. Tap for details.': 'תחזית זמן: עדיין אין מספיק נתונים. צריך כמה שחיות מהזמן האחרון. לפרטים יש להקיש.',
    'Race-time prediction: not enough data yet. Needs a few runs of #+ minutes. Tap for details.': 'תחזית זמן: עדיין אין מספיק נתונים. צריך כמה ריצות של #+ דקות. לפרטים יש להקיש.',
    'Race prediction': 'תחזית תחרות', 'Full Ironman distance': 'מרחק איירונמן מלא', 'Range #–#, optimistic to conservative': 'טווח #–#, מאופטימי לשמרני', 'Leg by leg': 'לפי מקצוע',
    'Swim # km': 'שחייה # ק״מ', 'Bike # km': 'אופניים # ק״מ', 'Run # km': 'ריצה # ק״מ', 'Transition #': 'מעבר #', '# /# m in the pool, slower in open water': '# ל־# מ׳ בבריכה, איטי יותר במים פתוחים',
    '#–# W, #–# km/h': '#–# וואט, #–# קמ״ש', '#–# /km': '#–# לק״מ', 'Swim: your CSS, #/# m.': 'שחייה: ה־CSS שלך, # ל־# מ׳.', 'Swim: your recent steady swims, #/# m.': 'שחייה: השחיות היציבות האחרונות שלך, # ל־# מ׳.',
    'Bike: FTP test # @M (# W) and # rides with power.': 'אופניים: מבחן FTP # @M (# וואט) ו־# רכיבות עם וואטים.', 'Bike: FTP from your zones (# W) and # rides with power.': 'אופניים: FTP מהאזורים שלך (# וואט) ו־# רכיבות עם וואטים.',
    'Run: your # longest easy runs, # /km at # bpm.': 'ריצה: # הריצות הקלות הארוכות שלך, # לק״מ בדופק #.', 'Run: your # longest easy runs, # /km.': 'ריצה: # הריצות הקלות הארוכות שלך, # לק״מ.',
    'Last # weeks only.': 'רק # השבועות האחרונים.', 'Assumptions': 'הנחות',
    'Swim #–#% slower in open water. Bike at #–#% of FTP, with speed from your own rides. Run #–#% slower than your long-run pace. Transitions # + # min. Flat course, normal weather.': 'שחייה איטית ב־#–#% במים פתוחים. אופניים ב־#–#% מה־FTP, עם מהירות לפי הרכיבות שלך. ריצה איטית ב־#–#% מקצב הריצה הארוכה. מעברים # + # דק׳. מסלול שטוח, מזג אוויר רגיל.',
    // Heat
    'Hot': 'חם', 'Hot day — higher HR is expected.': 'יום חם — דופק גבוה יותר זה צפוי.', 'Hot day — slower pace is expected.': 'יום חם — קצב איטי יותר זה צפוי.',
    'Feels like # degrees': 'מורגש # מעלות', 'Forecast feels like # degrees': 'תחזית: מורגש # מעלות', 'Hot: feels like # degrees': 'חם: מורגש # מעלות', 'Hot forecast: feels like # degrees': 'תחזית חמה: מורגש # מעלות',
    'Weather': 'מזג אוויר', 'Temperature': 'טמפרטורה', 'Feels like': 'מורגש', 'Humidity': 'לחות', 'From your Garmin.': 'מהגרמין שלך.', 'From your Garmin': 'מהגרמין שלך',
    'Open-Meteo, Tel Aviv, around #.': 'Open-Meteo, תל אביב, בסביבות #.', 'Open-Meteo, Tel Aviv.': 'Open-Meteo, תל אביב.', 'From your Garmin, around #.': 'מהגרמין שלך, בסביבות #.',
    'Heat raises heart rate for the same effort.': 'חום מעלה את הדופק באותו מאמץ.',
    'Hot day — higher HR is expected. Heat raises heart rate for the same effort. Open-Meteo, Tel Aviv, around #.': 'יום חם — דופק גבוה יותר זה צפוי. חום מעלה את הדופק באותו מאמץ. Open-Meteo, תל אביב, בסביבות #.',
    'Hot day — higher HR is expected. Heat raises heart rate for the same effort. From your Garmin.': 'יום חם — דופק גבוה יותר זה צפוי. חום מעלה את הדופק באותו מאמץ. מהגרמין שלך.',
    'Heat': 'חום', 'Easy runs: heart rate vs feels-like temperature': 'ריצות קלות: דופק מול הטמפרטורה המורגשת', 'Heat has barely changed your easy-run heart rate.': 'החום כמעט לא שינה את הדופק שלך בריצות קלות.',
    'Your easy-run heart rate rises about # bpm for each degree hotter.': 'הדופק שלך בריצות קלות עולה בערך ב־# פעימות על כל מעלה.', 'Not enough easy runs with weather yet (# of #).': 'עדיין אין מספיק ריצות קלות עם נתוני מזג אוויר (# מתוך #).',
    'Each dot is one easy run. Amber = hot (feels like #°C or more). On hot days, slow down to keep the same heart rate, and drink more.': 'כל נקודה היא ריצה קלה אחת. כתום = חם (מורגש #°C ומעלה). בימים חמים תאט כדי לשמור על אותו דופק, ותשתה יותר.',
    'Temperature from your Garmin when it has it, otherwise from Open-Meteo for Tel Aviv at the time of the run.': 'טמפרטורה מהגרמין כשיש, אחרת מ־Open-Meteo לתל אביב בשעת הריצה.',
    // Progress
    'How your fitness is moving': 'איך הכושר שלך מתקדם', '#w': '# שב׳', '#y': '# שנה', 'All': 'הכול', 'Range': 'טווח',
    'Longest session in the last # weeks vs Ironman distance': 'האימון הארוך ביותר ב־# השבועות האחרונים מול מרחק איירונמן', '/ # km': '/ # ק״מ', '#% of race distance': '#% ממרחק התחרות',
    'longest ever # km (# @M #)': 'הכי ארוך אי פעם # ק״מ (# @M #)', 'None in the last # weeks': 'אין ב־# השבועות האחרונים',
    'Longest session each week': 'האימון הארוך ביותר בכל שבוע', '% of # km': '% מתוך # ק״מ', '# km': '# ק״מ',
    'Your longest swim, ride and run of each week, as a share of the race distance. #% = race distance.': 'השחייה, הרכיבה והריצה הארוכות ביותר בכל שבוע, כחלק ממרחק התחרות. #% = מרחק התחרות.',
    'Aerobic efficiency': 'יעילות אירובית', 'Run: metres per heartbeat': 'ריצה: מטרים לפעימה', 'Each week': 'כל שבוע', '#-week average': 'ממוצע # שבועות',
    'Distance you cover for each heartbeat on easy runs. Rising = faster at the same effort. Interval and test sessions are left out.': 'המרחק שאתה עובר על כל פעימת לב בריצות קלות. עלייה = מהיר יותר באותו מאמץ. אינטרוולים ומבחנים לא נכללים.',
    'Bike: watts per heartbeat': 'אופניים: וואטים לפעימה', 'Power you hold for each heartbeat on easy rides. Rising = stronger at the same effort. Only rides with power data count.': 'הכוח שאתה מחזיק על כל פעימת לב ברכיבות קלות. עלייה = חזק יותר באותו מאמץ. רק רכיבות עם נתוני וואטים נספרות.',
    'Swim: average pace': 'שחייה: קצב ממוצע', '# /#m': '# ל־# מ׳', 'CSS #': 'CSS #', 'CSS': 'CSS',
    'Average pace over all swim metres each week. Higher on the chart = faster. The dashed line is your CSS (threshold pace).': 'הקצב הממוצע על כל מטרי השחייה בכל שבוע. גבוה יותר בגרף = מהיר יותר. הקו המקווקו הוא ה־CSS שלך (קצב הסף).',
    'Consistency': 'עקביות', 'Planned sessions done since the plan started': 'אימונים מתוכננים שבוצעו מאז תחילת התוכנית', '# done': '# בוצעו', '# skipped': '# דולגו', '# moved, of #': '# הוזזו, מתוך #', '# moved': '# הוזזו',
    'Quality sessions:': 'אימוני איכות:', '# of #': '# מתוך #', 'Most skipped: Swim #': 'הכי הרבה דילוגים: שחייה #', 'Most skipped: Bike #': 'הכי הרבה דילוגים: אופניים #', 'Most skipped: Run #': 'הכי הרבה דילוגים: ריצה #',
    'Most skipped: Strength #': 'הכי הרבה דילוגים: כוח #', 'Most skipped: Rings #': 'הכי הרבה דילוגים: טבעות #', 'Most skipped: Mobility #': 'הכי הרבה דילוגים: מוביליטי #',
    'Planned time done each week': 'זמן מתוכנן שבוצע בכל שבוע', 'this week so far': 'השבוע עד עכשיו', 'under #%': 'פחות מ־#%',
    'Minutes done against minutes planned up to today. Weeks before the plan have no plan, so no bar.': 'דקות שבוצעו מול דקות מתוכננות עד היום. לשבועות שלפני התוכנית אין תוכנית, ולכן אין עמודה.',
    'Easy sessions: average heart rate': 'אימונים קלים: דופק ממוצע', 'Bike #/#': 'אופניים #/#', 'Run #/#': 'ריצה #/#', 'under cap': 'מתחת לתקרה', 'Easy runs': 'ריצות קלות', 'Easy rides': 'רכיבות קלות', 'Cap #': 'תקרה #',
    'Under the cap': 'מתחת לתקרה', 'Over the cap': 'מעל התקרה',
    'Each dot is one easy session. The green zone is below the coach\'s heart-rate cap, where easy sessions should stay. The count above is since the plan started (or for this range).': 'כל נקודה היא אימון קל אחד. האזור הירוק נמצא מתחת לתקרת הדופק של המאמן, שם אימונים קלים צריכים להישאר. הספירה למעלה היא מאז תחילת התוכנית (או לטווח הזה).',
    'Volume': 'נפח', 'Weekly volume by sport': 'נפח שבועי לפי ענף', 'this week': 'השבוע', 'W#': 'ש#', 'W#–#': 'ש#–#', 'White tick = target hours': 'סימון לבן = שעות היעד',
    'Hours since the plan started': 'שעות מאז תחילת התוכנית', 'of # target': 'מתוך יעד של #', 'Target': 'יעד',
    'Running total of training hours against the plan\'s weekly targets (the current week counts pro rata).': 'סך שעות האימון המצטבר מול יעדי התוכנית השבועיים (השבוע הנוכחי נספר באופן יחסי).',
    'HRV, resting HR, sleep, load (also in Garmin)': 'HRV, דופק מנוחה, שינה, עומס (גם בגרמין)', '# ms': '# ms', '#d avg': 'ממוצע # ימים', 'Each night': 'כל לילה', '#-day average': 'ממוצע # ימים', 'Baseline': 'בסיס',
    'Each morning': 'כל בוקר', '#-day baseline': 'בסיס # ימים', 'Hours': 'שעות', '#-day avg #': 'ממוצע # ימים #', 'Acute load': 'עומס חריף',
    // drill-downs
    'Ironman': 'איירונמן', 'Days to race': 'ימים לתחרות', 'Weeks to race': 'שבועות לתחרות', 'Plan week': 'שבוע בתוכנית', 'of #': 'מתוך #', 'Plan elapsed': 'מהתוכנית עבר', 'Hours planned': 'שעות מתוכננות',
    'whole plan': 'כל התוכנית', 'Done so far': 'בוצע עד עכשיו', '#% of target to date': '#% מהיעד עד היום', 'Phases': 'שלבים', 'Race not set by the coach yet': 'המאמן עוד לא קבע תחרות', 'Not set by the coach yet': 'המאמן עוד לא קבע',
    '‹ Week #': '‹ שבוע #', 'Week # ›': 'שבוע # ›', 'vs previous week': 'מול השבוע הקודם', 'Sessions': 'אימונים', 'Quality sessions': 'אימוני איכות', 'By sport': 'לפי ענף', 'tap for history': 'הקשה להיסטוריה',
    'Recovery this week': 'התאוששות השבוע', 'Sleep time avg': 'ממוצע זמן שינה', 'Sleep score avg': 'ממוצע ציון שינה', 'HRV overnight avg': 'ממוצע HRV לילי', 'Resting HR avg': 'ממוצע דופק מנוחה', 'Training readiness avg': 'ממוצע מוכנות לאימון',
    'Done vs target': 'בוצע מול יעד', 'every plan week so far': 'כל שבועות התוכנית עד עכשיו', 'No Garmin data for this week.': 'אין נתוני גרמין לשבוע הזה.', 'No sessions this week.': 'אין אימונים השבוע.', 'No sessions planned yet.': 'עוד לא תוכננו אימונים.', 'same': 'אותו דבר',
    'Weeks #–#': 'שבועות #–#', 'Weeks': 'שבועות', '# started': '# התחילו', 'Target hours': 'שעות יעד', 'Target so far': 'יעד עד עכשיו', 'Recovery weeks': 'שבועות התאוששות',
    '# sessions done since # @M #': '# אימונים בוצעו מאז # @M #', 'Last # weeks': '# השבועות האחרונים', 'last # weeks': '# השבועות האחרונים', 'Per week': 'לשבוע', 'Distance': 'מרחק', 'All time': 'כל הזמן', 'Longest': 'הכי ארוך', 'Farthest': 'הכי רחוק',
    'Weekly time': 'זמן שבועי', 'Metrics': 'מדדים', 'Pace': 'קצב', 'avg of last #': 'ממוצע # אחרונים', 'Avg HR': 'דופק ממוצע', 'Time': 'זמן', 'Speed': 'מהירות', '# km/h': '# קמ״ש', 'Avg power': 'הספק ממוצע', '# W': '# וואט', '# /km': '# לק״מ',
    'Swim zones and tests ›': 'אזורי שחייה ומבחנים ›', 'Bike zones and tests ›': 'אזורי אופניים ומבחנים ›', 'Run zones and tests ›': 'אזורי ריצה ומבחנים ›', 'Recent sessions': 'אימונים אחרונים', 'Coming up': 'בקרוב', 'No recent sessions yet.': 'עוד אין אימונים אחרונים.',
    '#% of plan': '#% מהתוכנית', 'Activity': 'פעילות', 'Load': 'עומס', 'Coach\'s notes': 'הערות המאמן', 'Workout': 'האימון', 'Main set': 'סט עיקרי', 'Warm-up': 'חימום', 'Cool-down': 'שחרור', 'Supersets': 'סופר־סטים',
    'Compared with your previous swim session': 'בהשוואה לשחייה הקודמת שלך', 'Compared with your previous bike session': 'בהשוואה לרכיבה הקודמת שלך', 'Compared with your previous run session': 'בהשוואה לריצה הקודמת שלך',
    'Compared with your last # swim sessions': 'בהשוואה ל־# השחיות האחרונות שלך', 'Compared with your last # bike sessions': 'בהשוואה ל־# הרכיבות האחרונות שלך', 'Compared with your last # run sessions': 'בהשוואה ל־# הריצות האחרונות שלך',
    'Compared with your last # strength sessions': 'בהשוואה ל־# אימוני הכוח האחרונים שלך', 'Compared with your last # mobility sessions': 'בהשוואה ל־# אימוני המוביליטי האחרונים שלך', 'Compared with your last # rings sessions': 'בהשוואה ל־# אימוני הטבעות האחרונים שלך',
    'Time avg': 'ממוצע זמן', 'this one': 'האימון הזה', 'Distance avg': 'ממוצע מרחק', 'Pace avg': 'ממוצע קצב', 'Avg HR avg': 'ממוצע דופק', 'Speed avg': 'ממוצע מהירות', 'Avg power avg': 'ממוצע הספק',
    'That morning': 'באותו בוקר', 'Training readiness': 'מוכנות לאימון', 'Sleep time': 'זמן שינה', 'HRV overnight': 'HRV לילי', 'Previous sessions': 'אימונים קודמים', 'Sleep score': 'ציון שינה',
    'Easier than planned': 'קל מהמתוכנן', 'Harder than planned': 'קשה מהמתוכנן', 'Felt like': 'הרגיש כמו', 'Overnight': 'לילי',
    '# sessions with data': '# אימונים עם נתונים', 'Latest': 'אחרון', 'Avg': 'ממוצע', 'all': 'הכול', 'Fastest': 'הכי מהיר', 'Best': 'הכי טוב', 'Per session': 'לאימון', 'last #': '# אחרונים', 'Each session': 'כל אימון',
    '#-session avg': 'ממוצע # אימונים', 'Lower = faster': 'נמוך יותר = מהיר יותר', '# bpm – # bpm': '# – # פעימות',
    'Weekly volume': 'נפח שבועי', 'Every week since # @M #': 'כל שבוע מאז # @M #', '# weeks': '# שבועות', 'Peak week': 'שבוע שיא', 'Weeks trained': 'שבועות אימון', 'Week by week': 'שבוע אחרי שבוע',
    'Latest: @W # @M': 'אחרון: @W # @M', 'vs #d avg': 'מול ממוצע # ימים', '#-day avg': 'ממוצע # ימים', 'vs #d': 'מול # ימים', '#-day range': 'טווח # ימים', '# ms – # ms': '# – # ms', 'latest vs this': 'אחרון מול זה',
    'Days with data': 'ימים עם נתונים', 'since # @M #': 'מאז # @M #', 'Last # days': '# הימים האחרונים', 'last # days': '# הימים האחרונים', 'Daily': 'יומי', '#-day rolling avg': 'ממוצע נע # ימים', 'Day by day': 'יום אחרי יום', 'Date': 'תאריך',
    '#-day avg (coach)': 'ממוצע # ימים (מאמן)', 'Readiness flags': 'דגלי מוכנות', 'Green': 'ירוק', 'Yellow': 'צהוב', 'Red': 'אדום', '# days': '# ימים',
    'Green readiness': 'מוכנות ירוקה', 'Yellow readiness': 'מוכנות צהובה', 'Red readiness': 'מוכנות אדומה', 'HRV #-day avg': 'HRV ממוצע # ימים', 'Body battery charged': 'סוללת גוף נטענה', 'Bedtime': 'שעת שינה', 'Wake time': 'שעת קימה',
    'Hrv status': 'מצב HRV', 'Training status': 'מצב אימון', 'Sleep hours': 'שעות שינה', 'Note': 'הערה',
    // Week
    'Done this week': 'בוצע השבוע', 'Time by sport': 'זמן לפי ענף', 'done / planned (each bar fills to its own plan)': 'בוצע / מתוכנן (כל פס מתמלא לפי התוכנית שלו)', 'Days': 'ימים', 'Previous week': 'השבוע הקודם', 'Next week': 'השבוע הבא',
    // Plan, tests, log
    '# @M # → # @M #': '# @M # עד # @M #', 'Race: Ironman # @M #': 'תחרות: איירונמן # @M #', 'Bar height = target hours': 'גובה עמודה = שעות יעד', 'Striped = recovery week': 'מפוספס = שבוע התאוששות', 'Outlined = this week': 'עם מסגרת = השבוע',
    'More': 'עוד', 'Zones and tests': 'אזורים ומבחנים', 'Coach log and data': 'יומן המאמן ונתונים', 'Target hours per week': 'שעות יעד לשבוע', 'Week #: #': 'שבוע #: #', 'Full plan': 'כל התוכנית', 'now': 'עכשיו',
    '‹ Plan': '‹ תוכנית', 'CSS pace': 'קצב CSS', '/#m': 'ל־# מ׳', 'FTP (W)': 'FTP (וואט)', 'Z# (W)': 'Z# (וואט)', 'Z# HR cap (bpm)': 'תקרת דופק Z# (פעימות)', 'LTHR (bpm)': 'LTHR (פעימות)', 'Z# HR (bpm)': 'דופק Z# (פעימות)',
    'Easy pace': 'קצב קל', '#/km': '# לק״מ', 'Threshold pace': 'קצב סף', 'Status': 'מצב', 'Result': 'תוצאה', 'Done # @M': 'בוצע # @M', 'Done # @M #': 'בוצע # @M #', 'FTP': 'FTP', 'LTHR': 'LTHR',
    'Swim zones': 'אזורי שחייה', 'Bike zones': 'אזורי אופניים', 'Run zones': 'אזורי ריצה', 'Tests': 'מבחנים', 'Swim pace history ›': 'היסטוריית קצב שחייה ›', 'All swim ›': 'כל השחיות ›', 'Bike avg power history ›': 'היסטוריית הספק אופניים ›',
    'All bike ›': 'כל הרכיבות ›', 'Run avg hr history ›': 'היסטוריית דופק ריצה ›', 'All run ›': 'כל הריצות ›', 'CSS tests': 'מבחני CSS', 'FTP tests': 'מבחני FTP', 'LTHR tests': 'מבחני LTHR',
    'Sets the swim zones': 'קובע את אזורי השחייה', 'Sets the bike zones': 'קובע את אזורי האופניים', 'Sets the run zones': 'קובע את אזורי הריצה', 'Next': 'הבא', 'from # @M': 'מ־# @M',
    'Swim zones ›': 'אזורי שחייה ›', 'Bike zones ›': 'אזורי אופניים ›', 'Run zones ›': 'אזורי ריצה ›',
    'Coach log': 'יומן המאמן', 'Data': 'נתונים', 'Source': 'מקור', 'Google Sheet': 'גוגל שיטס', 'Coach data store': 'מאגר הנתונים של המאמן', 'Saved copy on this phone (offline)': 'עותק שמור בטלפון (לא מקוון)', 'Sample data (nothing from the coach yet)': 'נתוני דוגמה (עוד אין נתונים מהמאמן)',
    'Coach last updated': 'עדכון אחרון של המאמן', 'Previous versions': 'גרסאות קודמות', 'Recent updates': 'עדכונים אחרונים', 'Refresh now': 'רענון עכשיו', 'Sign out': 'התנתקות', 'Copy current data as JSON': 'העתקת הנתונים כ־JSON', 'Copy to clipboard': 'העתקה',
    // Nutrition
    'What you ate vs what you burned': 'מה אכלת מול מה ששרפת', 'No nutrition data yet': 'עוד אין נתוני תזונה',
    'At the end of each day, tell the coach what you ate. He compares it with the calories Garmin says you burned and the day shows up here.': 'בסוף כל יום, תספר למאמן מה אכלת. הוא משווה את זה לקלוריות שהגרמין אומר ששרפת, והיום מופיע כאן.',
    'Above target': 'מעל היעד', 'On target': 'ביעד', 'Bigger deficit than target': 'גירעון גדול מהיעד', 'No balance': 'אין מאזן', 'kcal': 'קק״ל', '# kcal': '# קק״ל', 'Target # kcal': 'יעד # קק״ל', 'Target #': 'יעד #',
    'Eaten': 'נאכל', 'Burned': 'נשרף', '# active': '# פעילות', '# resting': '# מנוחה', 'Food calories are estimates.': 'קלוריות האוכל הן הערכה.', 'Macros': 'מאקרו', 'g': 'ג׳', 'Protein': 'חלבון', 'of # g': 'מתוך # ג׳', 'Carbs': 'פחמימות', 'Fat': 'שומן',
    'Meals': 'ארוחות', 'Breakfast': 'ארוחת בוקר', 'Lunch': 'ארוחת צהריים', 'Dinner': 'ארוחת ערב', 'Snack': 'נשנוש', 'Snacks': 'נשנושים',
    'Vitamins & minerals': 'ויטמינים ומינרלים', 'avg': 'ממוצע', 'Vitamin D': 'ויטמין D', 'Calcium': 'סידן', 'Omega#': 'אומגה#', 'Potassium': 'אשלגן', 'Iron': 'ברזל', 'Folate': 'חומצה פולית', 'Magnesium': 'מגנזיום', 'Zinc': 'אבץ',
    'Fiber': 'סיבים', 'Vitamin C': 'ויטמין C', 'Vitamin B#': 'ויטמין B#', 'Sodium': 'נתרן', '#%+ of target': '#%+ מהיעד', 'not logged': 'לא נרשם', 'info only (sodium)': 'מידע בלבד (נתרן)', 'Add this week': 'להוסיף השבוע',
    '# of # mcg a day': '# מתוך # מק״ג ביום', '# of # mg a day': '# מתוך # מ״ג ביום', '# of # g a day': '# מתוך # ג׳ ביום',
    '@W, salmon, eggs. Often needs a supplement: ask the coach': 'שמש, סלמון, ביצים. לרוב צריך תוסף: כדאי לשאול את המאמן', 'Yogurt, cheese, tahini, sardines, almonds': 'יוגורט, גבינה, טחינה, סרדינים, שקדים',
    'Salmon, sardines, walnuts, flax, chia': 'סלמון, סרדינים, אגוזי מלך, פשתן, צ׳יה', 'Potatoes, bananas, dates, beans, yogurt': 'תפוחי אדמה, בננות, תמרים, שעועית, יוגורט',
    'Red meat, lentils, chickpeas, spinach. Add vitamin C to absorb it': 'בשר אדום, עדשים, חומוס, תרד. להוסיף ויטמין C כדי לספוג אותו', 'Leafy greens, lentils, avocado, broccoli': 'ירוקים עליים, עדשים, אבוקדו, ברוקולי',
    'Nuts, seeds, oats, beans, dark chocolate': 'אגוזים, זרעים, שיבולת שועל, שעועית, שוקולד מריר', 'Beef, pumpkin seeds, eggs, chickpeas': 'בקר, גרעיני דלעת, ביצים, חומוס', 'Peppers, citrus, kiwi, strawberries': 'פלפלים, הדרים, קיווי, תותים',
    'Meat, fish, eggs, dairy': 'בשר, דגים, ביצים, מוצרי חלב', 'Vegetables, fruit, whole grains, legumes': 'ירקות, פירות, דגנים מלאים, קטניות', 'Salt lost in sweat: more on long or hot sessions': 'מלח שאובד בזיעה: יותר באימונים ארוכים או חמים',
    'Sodium is shown for information only: on long or hot sessions you need more, not less.': 'הנתרן מוצג לידיעה בלבד: באימונים ארוכים או חמים צריך יותר, לא פחות.',
    'Deficit': 'גירעון', 'Surplus': 'עודף', 'Avg balance': 'מאזן ממוצע', 'kcal / day': 'קק״ל ליום', '#d': '# ימים', 'Deficit days': 'ימי גירעון', 'last # logged': '# אחרונים שנרשמו', 'Avg protein': 'חלבון ממוצע', 'g / day': 'ג׳ ליום',
    'Previous day': 'היום הקודם', 'Next day': 'היום הבא', 'Daily calorie balance': 'מאזן קלוריות יומי',
    // workouts and other screens
    'Last Garmin sync @W # @M': 'סנכרון גרמין אחרון @W # @M', 'Rounds': 'סבבים', 'Reps': 'חזרות', 'Superset #': 'סופר־סט #', 'Set': 'סט', 'Session': 'אימון', 'Total': 'סה״כ', 'Cadence': 'קדנס', 'Strokes': 'תנועות',
    'HR': 'דופק', 'Power': 'הספק', 'Zone': 'אזור', 'Cap': 'תקרה', 'Goal': 'יעד', 'Logged': 'נרשם', 'Missed': 'פוספס', 'Meal': 'ארוחה', 'Race': 'תחרות', 'Training': 'אימון', 'That week': 'אותו שבוע', 'The plan': 'התוכנית',
    'On your watch:': 'בשעון שלך:', 'No sessions this day.': 'אין אימונים ביום הזה.', 'What was planned': 'מה תוכנן', 'Coach\'s full text': 'הטקסט המלא של המאמן', 'Untitled session': 'אימון בלי שם', 'Week of # @M': 'שבוע של # @M',
    'Drills': 'תרגילי טכניקה', 'drills': 'תרגילי טכניקה', 'Easy': 'קל', 'easy': 'קל', '# min': '# דק׳', 'Laps': 'הקפות', 'Lap': 'הקפה', 'Splits': 'פיצולים', 'RPE': 'RPE', 'Absorb': 'ספיגה',
    'Easy cap (bpm)': 'תקרה לאימון קל (פעימות)', 'Easy HR range (bpm)': 'טווח דופק קל (פעימות)', 'HR max (bpm)': 'דופק מקסימלי (פעימות)', 'HR zones (bpm)': 'אזורי דופק (פעימות)', 'Z# floor (bpm)': 'רצפת Z# (פעימות)',
    'Weekly time': 'זמן שבועי', 'Last # days': '# הימים האחרונים', 'Last # weeks': '# השבועות האחרונים',
    'Rough until your FTP test: bike uses the coach\'s estimate.': 'הערכה גסה עד מבחן ה־FTP: האופניים לפי הערכת המאמן.',
    'Bike: the coach\'s FTP estimate (# W) and # rides with power.': 'אופניים: הערכת FTP של המאמן (# וואט) ו־# רכיבות עם וואטים.',
    'Predicted Ironman time about # hours # minutes. Rough until your FTP test. Tap for details.': 'זמן צפוי לאיירונמן: בערך # שעות ו־# דקות. הערכה גסה עד מבחן ה־FTP. לפרטים יש להקיש.',
    'Predicted Ironman time about # hours # minutes. About the same as last month. Rough until your FTP test. Tap for details.': 'זמן צפוי לאיירונמן: בערך # שעות ו־# דקות. בערך כמו בחודש שעבר. הערכה גסה עד מבחן ה־FTP. לפרטים יש להקיש.',
    // messages
    'Could not reach the data store yet. Showing sample data.': 'עדיין אין חיבור למאגר הנתונים. מוצגים נתוני דוגמה.', 'Sample data: the coach has not sent any data yet.': 'נתוני דוגמה: המאמן עוד לא שלח נתונים.',
    'Sample data: the data store is not available in this view.': 'נתוני דוגמה: מאגר הנתונים לא זמין בתצוגה הזו.',
  };

  const norm = s => { const v = { n: [], m: [], w: [] }; const k = s.replace(TOK, (x, n, m, w) => n ? (v.n.push(n), '#') : m ? (v.m.push(m), '@M') : (v.w.push(w), '@W')); return { k, v }; };
  // A signed number keeps its sign on the left inside Hebrew text. Pages: LTR override (LRO … PDF).
  // Chart labels ignore those marks, but a plain left-to-right mark (LRM) before the sign works there.
  let inSvg = false;
  const iso = n => !/^[+−-]/.test(n) ? n : inSvg ? '\u200E' + n : '\u202D' + n + '\u202C';
  const fill = (t, v) => { let i = 0, j = 0, l = 0; return t.replace(/#|@M|@W/g, x => x === '#' ? iso(v.n[i++] ?? '') : x === '@M' ? (MON[v.m[j++]] ?? '') : (DAY[v.w[l++]] ?? '')); };
  const DICT = {}; for (const [k, t] of Object.entries(HE)) DICT[norm(k).k] = t;
  const LAT = /[A-Za-z]/;

  function piece(p) {
    if (!LAT.test(p)) return p;
    const { k, v } = norm(p);
    if (DICT[k] != null) return fill(DICT[k], v);
    if (!LAT.test(k.replace(/@M|@W/g, ''))) return fill(k, v); // only dates and numbers
    let m;
    if ((m = p.match(/^(.*\S)\s*([›→])$/)) && LAT.test(m[1])) { const r = piece(m[1]); if (r !== m[1]) return r + ' ' + m[2]; }
    if ((m = p.match(/^‹\s*(.+)$/))) { const r = piece(m[1]); if (r !== m[1]) return '‹ ' + r; }
    if ((m = p.match(/^(.+?)([.:])$/))) { const r = piece(m[1]); if (r !== m[1]) return r + m[2]; }
    return p;
  }
  function tr(s) {
    if (s && !LAT.test(s) && /^\s*[~+−-]\d/.test(s)) return s.replace(/[~+−-]\d[\d.:,]*/, x => inSvg ? '\u200E' + x : '\u202D' + x + '\u202C'); // "+87", "−3", "~12:55"
    if (!s || !LAT.test(s)) return s;
    const a = s.match(/^\s*/)[0], b = s.match(/\s*$/)[0], core = s.trim();
    if (!core) return s;
    const whole = piece(core);
    if (whole !== core) return a + whole + b;
    return a + core.split(/(\s*·\s*)/).map((x, i) => i % 2 ? x : piece(x)).join('') + b;
  }

  // ---- applying it to the page ----
  let lang = localStorage.getItem(KEY) === 'he' ? 'he' : 'en';
  const ORIG = new WeakMap(), ATTR = ['aria-label', 'title', 'placeholder'];
  const skip = n => n.closest?.('script,style,.notr');
  function doText(n) {
    const p = n.parentElement; if (!p || skip(p)) return;
    const cur = n.nodeValue, o = ORIG.get(n);
    const src = o && o.he === cur ? o.en : cur;
    if (lang !== 'he') { if (o && o.he === cur) n.nodeValue = o.en; return; }
    inSvg = !!p.closest('svg'); const t = tr(src); inSvg = false;
    if (t !== cur) { n.nodeValue = t; ORIG.set(n, { en: src, he: t }); }
  }
  function doAttr(e) {
    for (const a of ATTR) {
      if (!e.hasAttribute(a)) continue;
      const cur = e.getAttribute(a), key = 'i18n' + a; let o = e[key];
      const src = o && o.he === cur ? o.en : cur;
      if (lang !== 'he') { if (o && o.he === cur) e.setAttribute(a, o.en); continue; }
      const t = tr(src); if (t !== cur) { e.setAttribute(a, t); e[key] = { en: src, he: t }; }
    }
  }
  function walk(root) {
    if (root.nodeType === 3) return doText(root);
    if (root.nodeType !== 1 || skip(root)) return;
    doAttr(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT); let n;
    while ((n = w.nextNode())) n.nodeType === 3 ? doText(n) : doAttr(n);
  }
  let busy = false;
  const mo = new MutationObserver(recs => {
    if (busy) return; busy = true;
    try { for (const r of recs) { if (r.type === 'childList') r.addedNodes.forEach(walk); else if (r.type === 'characterData') doText(r.target); else doAttr(r.target); } }
    finally { mo.takeRecords(); busy = false; }
  });
  function applyDir() {
    const h = document.documentElement;
    h.lang = lang === 'he' ? 'he' : 'en'; h.dir = lang === 'he' ? 'rtl' : 'ltr';
  }
  function set(l) {
    lang = l === 'he' ? 'he' : 'en'; localStorage.setItem(KEY, lang); applyDir();
    busy = true; try { walk(document.body); } finally { mo.takeRecords(); busy = false; }
    document.title = lang === 'he' ? 'הדרך לאיירונמן' : 'Road to Ironman';
  }
  applyDir();
  const start = () => { set(lang); mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR }); };
  document.body ? start() : document.addEventListener('DOMContentLoaded', start);
  window.I18N = { get lang() { return lang; }, set, tr };
})();
