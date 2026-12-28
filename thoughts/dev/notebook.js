// An invented notebook for the checks. (The real one is private, and never enters this folder: the repository is public.)
const book = (id, order, title, author) => ({ id, kind: 'book', updated: 1, data: { title, author, order } });
const old = Date.UTC(2024, 5, 2, 12), text = (id, book, t, more = {}) => ({ id, kind: 'thought', updated: 1, data: { text: t, url: '', urlTitle: '', book, fav: false, created: old + +id.replace(/\D/g, '') * 6e4, ...more } });
exports.items = [
  book('b-marcus', 1, 'מחשבות', 'מרקוס אורליוס'), book('b-seneca', 2, 'איגרות', 'סנקה'), book('b-walden', 3, 'וולדן', 'הנרי דיוויד תורו'),
  text('n1', 'b-marcus', 'הנפש נצבעת בצבע מחשבותיה.'),
  text('n2', 'b-marcus', 'בבוקר, כשקשה לך לקום, אמור לעצמך: אני קם לעשות מלאכת אדם.\nמדוע אתרעם, אם אני הולך לעשות את מה שלמענו נולדתי?\nהאם נבראתי כדי לשכב מתחת לשמיכות ולהתחמם?'),
  text('n3', 'b-marcus', 'המכשול לפעולה מקדם את הפעולה. מה שעומד בדרך נעשה הדרך.', { fav: true }),
  text('n4', 'b-marcus', 'הזמן הוא נהר של דברים חולפים, וזרמו חזק. דבר מופיע וכבר נסחף, ואחר בא במקומו, וגם הוא ייסחף.'),
  text('n5', 'b-seneca', 'אנחנו סובלים בדמיון יותר מאשר במציאות.', { fav: true }),
  text('n6', 'b-seneca', 'על הזמן\n\nלא שיש לנו מעט זמן, אלא שאנו מבזבזים הרבה ממנו.\n\n• את העבר שוכחים\n• את ההווה מזניחים\n• מן העתיד פוחדים\n\n– על קוצר החיים'),
  text('n7', 'b-seneca', 'מי שפוחד מסבל, כבר סובל ממה שהוא פוחד.'),
  text('n8', 'b-walden', 'יצאתי אל היער מפני שרציתי לחיות מתוך כוונה, לעמוד רק מול העובדות המהותיות של החיים, ולראות אם לא אוכל ללמוד את מה שיש להם ללמד, ולא לגלות, בבוא מותי, שלא חייתי.\nלא רציתי לחיות את מה שאינו חיים; החיים יקרים כל כך.'),
  text('n9', 'quotes', 'The unexamined life is not worth living.', { by: 'סוקרטס' }),
  text('n10', 'quotes', 'איש אינו נכנס פעמיים לאותו נהר.', { by: 'הרקליטוס' }),
  text('n11', 'quotes', 'הרצאה על סטואיות', { url: 'https://www.youtube.com/watch?v=abc', urlTitle: 'הרצאה' }),
  text('n12', '', 'סבל הוא כאב ועוד התנגדות.', { fav: true }), text('n13', '', 'מה נשאר ממני כשאני לא ממהר לשום מקום?'), text('n14', '', 'הנשימה היא הדבר היחיד שקורה עכשיו.'),
  text('n15', '', 'נהר לא מתנגד לסלע. הוא עובר סביבו, ובסוף הסלע הוא שמשתנה.')
];
exports.file = JSON.stringify({ app: 'thoughts', version: 1, items: exports.items });
// Some weeks of a diary, by days before today.
exports.diary = [[1, 'קמתי עייף, ובכל זאת יצאתי לרוץ. לא נלחמתי בעייפות, רק הסכמתי לה להיות שם.\n\nבערב שיחה טובה. פחות להסביר, יותר לשמוע.'], [2, 'הפחד לפני התחרות יושב בבטן. נשמתי עשר נשימות ארוכות.'], [3, 'יום ארוך.'], [5, 'קשה לשבת בשקט יותר מעשר דקות. אולי זה מה שצריך לתרגל.'], [9, 'כל פעם שאני ממהר אני מפספס את הדבר שאליו מיהרתי.'], [20, 'מתחיל לכתוב כאן כל יום.']];
