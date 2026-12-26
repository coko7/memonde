// Hand-maintained. The code also joins a record to its shape in data/japan-map.js.
// The codes are the official JIS ones. Names are the same in English and French.
// Long vowels are written without their macron (Kyoto, not Kyōto): matching ignores accents anyway

// code, name, capital, other names of the capital
const JAPANESE_PREFECTURES = [
  ["01", "Hokkaido", "Sapporo"],
  ["02", "Aomori", "Aomori"],
  ["03", "Iwate", "Morioka"],
  ["04", "Miyagi", "Sendai"],
  ["05", "Akita", "Akita"],
  ["06", "Yamagata", "Yamagata"],
  ["07", "Fukushima", "Fukushima"],
  ["08", "Ibaraki", "Mito"],
  ["09", "Tochigi", "Utsunomiya"],
  ["10", "Gunma", "Maebashi"],
  ["11", "Saitama", "Saitama"],
  ["12", "Chiba", "Chiba"],
  ["13", "Tokyo", "Tokyo", ["Shinjuku"]], // the seat of its government
  ["14", "Kanagawa", "Yokohama"],
  ["15", "Niigata", "Niigata"],
  ["16", "Toyama", "Toyama"],
  ["17", "Ishikawa", "Kanazawa"],
  ["18", "Fukui", "Fukui"],
  ["19", "Yamanashi", "Kofu"],
  ["20", "Nagano", "Nagano"],
  ["21", "Gifu", "Gifu"],
  ["22", "Shizuoka", "Shizuoka"],
  ["23", "Aichi", "Nagoya"],
  ["24", "Mie", "Tsu"],
  ["25", "Shiga", "Otsu"],
  ["26", "Kyoto", "Kyoto"],
  ["27", "Osaka", "Osaka"],
  ["28", "Hyogo", "Kobe"],
  ["29", "Nara", "Nara"],
  ["30", "Wakayama", "Wakayama"],
  ["31", "Tottori", "Tottori"],
  ["32", "Shimane", "Matsue"],
  ["33", "Okayama", "Okayama"],
  ["34", "Hiroshima", "Hiroshima"],
  ["35", "Yamaguchi", "Yamaguchi"],
  ["36", "Tokushima", "Tokushima"],
  ["37", "Kagawa", "Takamatsu"],
  ["38", "Ehime", "Matsuyama"],
  ["39", "Kochi", "Kochi"],
  ["40", "Fukuoka", "Fukuoka"],
  ["41", "Saga", "Saga"],
  ["42", "Nagasaki", "Nagasaki"],
  ["43", "Kumamoto", "Kumamoto"],
  ["44", "Oita", "Oita"],
  ["45", "Miyazaki", "Miyazaki"],
  ["46", "Kagoshima", "Kagoshima"],
  ["47", "Okinawa", "Naha"],
];

// Same records as in data/countries.js; the mode is one single "continent"
window.JP_PREFECTURES = JAPANESE_PREFECTURES.map(([code, name, capital, capitalAliases = []]) => ({
  iso2: "JP-" + code,
  continent: "jp-prefectures",
  name: { en: name, fr: name },
  capital: { en: capital, fr: capital },
  aliases: { en: [], fr: [] },
  capitalAliases: { en: capitalAliases, fr: capitalAliases },
}));
