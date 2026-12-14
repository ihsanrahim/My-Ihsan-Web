/* My Ihsan 0.9.06 (owner plan "Halal & Toyyib", Part A): health notes for the Toyyib score. Calm, sourced wording; most additives are
   approved within limits. Sources: EFSA (European Food Safety Authority), JECFA (FAO/WHO), EU Regulation 1333/2008, IARC (WHO cancer agency),
   Malaysia Food Regulations 1985 (FR 1985). A guide only, not medical advice. Level: 0 = approved, no concern at normal intake; 1 = limit;
   2 = some people should avoid (shown with who). */
(function(){
"use strict";
var SRC = {EFSA: "EFSA", JECFA: "JECFA", EU: "EU Reg. 1333/2008", IARC: "IARC", FR: "Malaysia FR 1985"};
// code(s), level, BM, EN, sources
var NOTES = [
  ["E102 E104 E110 E122 E124 E129", 2, "Pewarna azo. Di EU, makanan yang mengandunginya mesti berlabel \"boleh menjejaskan aktiviti dan perhatian kanak-kanak\". Diluluskan dalam had.", "Azo colours. In the EU, food with them must say \"may have an adverse effect on activity and attention in children\". Approved within limits.", "EU EFSA FR", "dye"],
  ["E120", 1, "Karmin daripada serangga: alergen pada sebilangan orang. Diluluskan dalam had.", "Carmine from insects: an allergen for some people. Approved within limits.", "EFSA FR", "dye"],
  ["E133 E132 E131 E142 E151 E155", 1, "Pewarna sintetik. Diluluskan dalam had; makanan berwarna terang biasanya diproses tinggi.", "Synthetic colours. Approved within limits; brightly coloured foods are usually highly processed.", "EFSA FR", "dye"],
  ["E150c E150d", 1, "Karamel amonia: EFSA menetapkan had harian kerana bahan sampingan (4-MEI). Diluluskan dalam had.", "Ammonia caramel: EFSA set a daily limit because of a by-product (4-MEI). Approved within limits.", "EFSA", ""],
  ["E171", 2, "Titanium dioksida: tidak lagi dibenarkan dalam makanan di EU sejak 2022 (EFSA 2021 tidak dapat menolak risiko genotoksik). Masih dibenarkan di sesetengah negara.", "Titanium dioxide: no longer allowed in food in the EU since 2022 (EFSA 2021 could not rule out genotoxicity). Still allowed in some countries.", "EFSA EU", "dye"],
  ["E211 E210 E212 E213", 1, "Benzoat. Diluluskan dalam had; bersama vitamin C (E300) dalam minuman boleh membentuk sedikit benzena.", "Benzoates. Approved within limits; with vitamin C (E300) in drinks small amounts of benzene can form.", "EFSA JECFA FR", ""],
  ["E220 E221 E222 E223 E224 E225 E226 E227 E228", 2, "Sulfit: boleh mencetuskan simptom pada penghidap asma yang sensitif; mesti dilabel sebagai alergen.", "Sulphites: can trigger symptoms in sensitive people with asthma; must be labelled as an allergen.", "EFSA EU FR", "allergen"],
  ["E249 E250 E251 E252", 1, "Nitrit / nitrat (daging diproses). Diluluskan dalam had; IARC mengelaskan daging diproses sebagai Kumpulan 1. Hadkan daging diproses.", "Nitrites / nitrates (processed meat). Approved within limits; IARC classes processed meat as Group 1. Limit processed meat.", "EFSA IARC FR", ""],
  ["E320", 1, "BHA: IARC Kumpulan 2B (mungkin). Diluluskan dalam had.", "BHA: IARC Group 2B (possibly). Approved within limits.", "IARC EFSA", ""],
  ["E321", 1, "BHT: diluluskan dalam had; EFSA menetapkan had harian.", "BHT: approved within limits; EFSA set a daily limit.", "EFSA", ""],
  ["E407 E407a", 1, "Karagenan: diluluskan; EFSA mengesyorkan kajian lanjut, dan hadnya lebih ketat untuk susu formula bayi.", "Carrageenan: approved; EFSA asked for more study, with tighter limits in infant formula.", "EFSA", ""],
  ["E621 E622 E623 E624 E625", 1, "Glutamat (MSG): EFSA 2017 menetapkan had harian kumpulan 30 mg/kg berat badan. Diluluskan dalam had.", "Glutamate (MSG): EFSA 2017 set a group daily limit of 30 mg/kg body weight. Approved within limits.", "EFSA FR", "msg"],
  ["E627 E631 E635", 0, "Penambah rasa (nukleotida). Diluluskan dalam had; biasanya bersama MSG.", "Flavour enhancers (nucleotides). Approved within limits; usually with MSG.", "EFSA", "msg"],
  ["E951", 1, "Aspartam: IARC 2B (2023); JECFA mengekalkan had harian 40 mg/kg. Mengandungi fenilalanina (tidak sesuai untuk PKU).", "Aspartame: IARC 2B (2023); JECFA kept the daily limit of 40 mg/kg. Contains phenylalanine (not for PKU).", "IARC JECFA", "sweet"],
  ["E950 E952 E954 E955 E960 E961 E962 E969", 1, "Pemanis tiruan. Diluluskan dalam had; WHO 2023 tidak mengesyorkannya untuk mengawal berat badan.", "Artificial sweeteners. Approved within limits; WHO 2023 advises against them for weight control.", "JECFA EFSA", "sweet"],
  ["E338 E339 E340 E341 E450 E451 E452", 1, "Fosfat: EFSA 2019 menetapkan had harian 40 mg/kg (sebagai fosforus). Hadkan jika banyak makanan diproses.", "Phosphates: EFSA 2019 set a daily limit of 40 mg/kg (as phosphorus). Limit if you eat a lot of processed food.", "EFSA", ""],
  ["E433 E466", 1, "Pengemulsi (polisorbat 80 / CMC). Diluluskan dalam had; kajian awal tentang usus masih berjalan.", "Emulsifiers (polysorbate 80 / CMC). Approved within limits; early gut studies are ongoing.", "EFSA", ""],
  ["E553b", 1, "Talkum: diluluskan dalam had sebagai agen antigumpal.", "Talc: approved within limits as an anti-caking agent.", "EFSA", ""],
  ["E200 E202 E203 E282 E300 E301 E302 E306 E307 E322 E330 E331 E332 E333 E412 E414 E415 E440 E500 E501 E503 E160a E160c E162 E163 E170 E290 E296 E297 E334 E392", 0, "Biasa dan diluluskan; tiada kebimbangan pada pengambilan biasa.", "Common and approved; no concern at normal intake.", "EFSA JECFA", ""]];
var NOTE = {}; NOTES.forEach(function(n){ n[0].split(" ").forEach(function(c){ NOTE[c] = {lv: n[1], ms: n[2], en: n[3], src: n[4], tag: n[5]}; }); });
// processing markers (estimate NOVA 4 when there is no NOVA group): ultra-processed ingredients
var UPF = /\b(?:flavou?r(?:ing)?s?|perisa|aroma|emulsifiers?|pengemulsi|glucose syrup|sirap glukosa|fructose syrup|corn syrup|hydrogenated|terhidrogen|modified starch|kanji terubah suai|protein isolate|hydroly[sz]ed|maltodextrin|dextrose|invert sugar|colou?rs?|pewarna|sweeteners?|pemanis|thickeners?|pemekat|stabili[sz]ers?|penstabil|flavour enhancers?|penambah perisa|shortening|non-dairy creamer|krimer)\b/i;
// allergens (family preferences): id, BM, EN, pattern
var ALLERG = [
  ["nuts", "Kacang", "Nuts", /\b(?:peanuts?|kacang tanah|groundnuts?|almonds?|badam|cashews?|gajus|hazelnuts?|walnuts?|pistachios?|macadamia|pecans?|tree nuts?|nuts?)\b/i],
  ["gluten", "Gluten", "Gluten", /\b(?:wheat|gandum|barley|rye|oats?|gluten|semolina|spelt|malt)\b/i],
  ["milk", "Susu", "Milk", /\b(?:milk|susu|lactose|laktosa|whey|casein|kasein|butter|mentega|cheese|keju|cream|krim|yogh?urt)\b/i],
  ["shellfish", "Kerang-kerangan", "Shellfish", /\b(?:shrimps?|udang|prawns?|crabs?|ketam|lobsters?|shellfish|clams?|kerang|mussels?|oysters?|tiram|squid|sotong)\b/i],
  ["egg", "Telur", "Egg", /\b(?:eggs?|telur|albumin)\b/i],
  ["soy", "Soya", "Soy", /\b(?:soy|soya|kacang soya|tofu|tauhu)\b/i]];
// typical fast-food items (not a specific brand): id, icon, BM, EN, typical ingredients, per serving {kcal, su sugar g, sf sat fat g, na mg, g serving}, NOVA, home recipe ingredients
var FAST = [
  ["burger", "🍔", "Burger ayam (biasa)", "Chicken burger (typical)", "bun (wheat flour, sugar, yeast, emulsifier E471, preservative E282), breaded chicken patty (chicken, wheat flour, modified starch, salt, flavour enhancer E621, flavouring, phosphates E451), mayonnaise (oil, egg yolk, sugar, vinegar, E412), lettuce", {kcal: 450, su: 6, sf: 5, na: 900, g: 160}, 4, "roti wholemeal, dada ayam, telur, tepung roti, salad, tomato, yogurt, lada hitam"],
  ["fries", "🍟", "Kentang goreng (biasa)", "French fries (typical)", "potatoes, vegetable oil, dextrose, sodium acid pyrophosphate E450, salt", {kcal: 320, su: 0, sf: 2.5, na: 230, g: 110}, 3, "kentang, minyak zaitun, garam, paprika"],
  ["nuggets", "🍗", "Nuget ayam (6 ketul)", "Chicken nuggets (6 pieces)", "chicken, water, wheat flour, modified starch, salt, flavour enhancer E621, flavouring, leavening E450 E500, colour E160c, vegetable oil", {kcal: 290, su: 0, sf: 3, na: 540, g: 100}, 4, "dada ayam, telur, tepung roti, bawang putih, lada hitam"],
  ["fried", "🍗", "Ayam goreng tepung (2 ketul)", "Fried chicken (2 pieces)", "chicken, wheat flour, salt, flavour enhancer E621, spices, modified starch, leavening E450, vegetable oil", {kcal: 520, su: 0, sf: 8, na: 1300, g: 220}, 4, "ayam, kunyit, garam, lada, tepung beras, minyak"],
  ["pizza", "🍕", "Piza pepperoni daging lembu (2 hiris)", "Beef pepperoni pizza (2 slices)", "wheat flour, water, cheese (milk, salt, enzymes), tomato paste, beef pepperoni (beef, salt, spices, dextrose, sodium nitrite E250, smoke flavouring), vegetable oil, sugar, yeast", {kcal: 560, su: 6, sf: 10, na: 1300, g: 220}, 4, "tepung, yis, tomato, keju, daging lembu, cendawan, lada benggala"],
  ["mee", "🍜", "Mi segera perisa kari", "Instant curry noodles", "wheat flour, palm oil, salt, flavour enhancers E621 E627 E631, sugar, curry powder, hydrolysed vegetable protein, colour E150c, thickener E466, acidity regulators E451 E500", {kcal: 390, su: 3, sf: 8, na: 1700, g: 80}, 4, "mi kuning segar, sayur sawi, telur, bawang, serbuk kari, ikan bilis"],
  ["soda", "🥤", "Minuman berkarbonat (330 ml)", "Fizzy drink (330 ml)", "carbonated water, sugar, colour E150d, acid E338, flavourings, caffeine", {kcal: 140, su: 35, sf: 0, na: 30, g: 330, drink: 1}, 4, "air, limau nipis, madu, daun pudina"],
  ["teh", "🧋", "Teh tarik (manis)", "Teh tarik (sweet)", "tea, sweetened condensed creamer (sugar, palm oil, milk solids, emulsifier E471, stabiliser E339), water", {kcal: 180, su: 24, sf: 4, na: 80, g: 250, drink: 1}, 3, "teh, susu segar, sedikit gula"],
  ["sausage", "🌭", "Sosej ayam (2 batang)", "Chicken sausages (2)", "chicken, water, starch, soy protein, salt, phosphates E451, flavour enhancer E621, preservative E250, colour E120, casing", {kcal: 220, su: 2, sf: 4, na: 800, g: 90}, 4, "ayam cincang, bawang, rempah, sedikit garam"],
  ["donut", "🍩", "Donat bersalut coklat", "Chocolate-glazed doughnut", "wheat flour, sugar, palm oil, cocoa, dextrose, emulsifiers E471 E481, raising agents E450 E500, flavouring, colour E102", {kcal: 290, su: 15, sf: 7, na: 250, g: 75}, 4, "tepung, telur, susu, yis, koko, madu"],
  ["cake", "🍰", "Kek cawan berkrim", "Cream cupcake", "sugar, wheat flour, vegetable shortening, egg, glucose syrup, emulsifiers E471 E475, colours E129 E133, flavouring, preservative E202", {kcal: 320, su: 28, sf: 8, na: 200, g: 85}, 4, "tepung, telur, mentega, pisang, sedikit gula"],
  ["chips", "🥔", "Kerepek kentang (1 paket)", "Potato crisps (1 pack)", "potatoes, vegetable oil, seasoning (salt, sugar, flavour enhancers E621 E627 E631, maltodextrin, flavouring, colour E160c)", {kcal: 270, su: 1, sf: 3, na: 400, g: 50}, 4, "kentang, minyak zaitun, garam, rosemary"]];
// healthier swaps for recipes: pattern, BM, EN
var SWAPS = [
  [/\b(?:stock cubes?|kiub (?:pati|stok)|stok kiub|kiub ayam|maggi cube|knorr)\b/i, "Stok rumah (tulang ayam, bawang, ikan bilis) dan kurang garam", "Homemade stock (chicken bones, onion, anchovies) with less salt"],
  [/\b(?:msg|ajinomoto|serbuk perasa|perasa ayam)\b/i, "Bawang putih, bawang besar, ikan bilis atau cendawan untuk rasa umami", "Garlic, onion, anchovies or mushrooms for umami"],
  [/\b(?:instant noodles?|mi segera|maggi|megi)\b/i, "Mi kuning / mihun segar dengan sup sendiri", "Fresh yellow noodles / rice vermicelli with your own soup"],
  [/\b(?:margarine|marjerin|shortening)\b/i, "Mentega atau minyak zaitun / kanola", "Butter or olive / canola oil"],
  [/\b(?:condensed milk|susu pekat)\b/i, "Susu sejat + sedikit gula atau kurma", "Evaporated milk + a little sugar or dates"],
  [/\b(?:sausages?|sosej|nuggets?|nuget|luncheon meat|hotdog)\b/i, "Ayam atau daging segar yang dibumbui sendiri", "Fresh chicken or meat you season yourself"],
  [/\b(?:white sugar|gula pasir|gula putih|sugar)\b/i, "Kurangkan gula ⅓; guna kurma, pisang atau kayu manis", "Cut sugar by ⅓; use dates, banana or cinnamon"],
  [/\b(?:cordial|sirap|syrup|kordial)\b/i, "Jus buah segar atau air berperisa buah", "Fresh fruit juice or fruit-infused water"],
  [/\b(?:white bread|roti putih)\b/i, "Roti mil penuh", "Wholemeal bread"],
  [/\b(?:white rice|nasi putih|beras putih)\b/i, "Separuh beras perang atau beras merah", "Half brown or red rice"],
  [/\b(?:mayonnaise|mayonis|mayo)\b/i, "Sos yogurt (yogurt, limau, lada)", "Yogurt dressing (yogurt, lime, pepper)"],
  [/\b(?:cooking cream|krim masakan|whipping cream)\b/i, "Susu sejat atau yogurt", "Evaporated milk or yogurt"],
  [/\b(?:instant coconut milk|santan kotak|santan serbuk)\b/i, "Santan segar (kurang dan cair)", "Fresh coconut milk (less, thinner)"],
  [/\b(?:all-purpose flour|plain flour|tepung gandum)\b/i, "Separuh tepung mil penuh", "Half wholemeal flour"],
  [/\b(?:deep[- ]?fr(?:y|ied)|goreng celup)\b/i, "Bakar atau guna penggoreng udara", "Bake or use an air fryer"],
  [/\b(?:soy sauce|kicap manis|kicap)\b/i, "Kicap rendah garam, separuh sukatan", "Low-salt soy sauce, half the amount"],
  [/\b(?:chicken skin|kulit ayam)\b/i, "Buang kulit", "Remove the skin"]];
// cosmetics: halal flags and health flags: pattern, kind ("h" halal, "x" health), level, BM, EN
var COSM = [
  [/\b(?:alcohol denat|denatured alcohol|ethanol|ethyl alcohol|sd alcohol)\b/i, "h", 1, "Etanol: Muzakarah Fatwa membenarkan alkohol bukan daripada arak dalam produk luaran; semak sumber.", "Ethanol: Malaysia's Fatwa council allows non-khamr alcohol in external products; check the source."],
  [/\b(?:carmine|ci 75470|cochineal)\b/i, "h", 1, "Karmin (CI 75470) daripada serangga: Muzakarah membenarkannya; sebahagian orang memilih untuk mengelak.", "Carmine (CI 75470) from insects: Malaysia's Fatwa council allows it; some people choose to avoid it."],
  [/\b(?:collagen|kolagen|elastin|keratin)\b/i, "h", 2, "Kolagen / keratin: daripada haiwan (boleh babi) atau ikan / tumbuhan. Perlu logo halal.", "Collagen / keratin: from animals (can be pork) or fish / plants. Needs a halal logo."],
  [/\b(?:placenta|plasenta)\b/i, "h", 2, "Plasenta: haiwan atau manusia; tidak dibenarkan tanpa sumber halal yang jelas.", "Placenta: animal or human; not acceptable without a clear halal source."],
  [/\b(?:gelatin|gelatine)\b/i, "h", 2, "Gelatin: boleh daripada babi. Perlu logo halal.", "Gelatine: can come from pork. Needs a halal logo."],
  [/\b(?:glycerin|glycerine|glycerol|stearic acid|tallow|sodium tallowate|lanolin)\b/i, "h", 1, "Gliserin / asid stearik / tallow: tumbuhan atau haiwan. Semak logo halal.", "Glycerin / stearic acid / tallow: plant or animal. Check the halal logo."],
  [/\b(?:limonene|linalool|citronellol|geraniol|eugenol|isoeugenol|coumarin|cinnamal|hexyl cinnamal|amyl cinnamal|benzyl alcohol|benzyl salicylate|benzyl benzoate|benzyl cinnamate|citral|farnesol|alpha-isomethyl ionone|hydroxycitronellal|anise alcohol|cinnamyl alcohol|evernia prunastri|oakmoss|parfum|fragrance)\b/i, "x", 1, "Pewangi / alergen pewangi: perlu dilabel di EU kerana boleh menyebabkan alahan kulit.", "Fragrance / fragrance allergens: must be labelled in the EU because they can cause skin allergy."],
  [/\b(?:butylphenyl methylpropional|lilial)\b/i, "x", 2, "Lilial: diharamkan dalam kosmetik di EU sejak 2022.", "Lilial: banned in cosmetics in the EU since 2022."],
  [/\b(?:propylparaben|butylparaben|isopropylparaben|isobutylparaben)\b/i, "x", 2, "Paraben rantai panjang: dihadkan di EU (isopropil / isobutil diharamkan).", "Long-chain parabens: restricted in the EU (isopropyl / isobutyl banned)."],
  [/\b(?:methylparaben|ethylparaben)\b/i, "x", 0, "Metil / etil paraben: diluluskan dalam had.", "Methyl / ethyl paraben: approved within limits."],
  [/\b(?:dmdm hydantoin|imidazolidinyl urea|diazolidinyl urea|quaternium-15|bronopol|2-bromo-2-nitropropane-1,3-diol|sodium hydroxymethylglycinate|formaldehyde|methylene glycol)\b/i, "x", 2, "Pembebas formaldehid: dihadkan; boleh menyebabkan alahan kulit.", "Formaldehyde releasers: restricted; can cause skin allergy."],
  [/\b(?:methylisothiazolinone|methylchloroisothiazolinone)\b/i, "x", 2, "MIT / MCI: alergen kulit biasa; diharamkan dalam produk tidak dibilas di EU.", "MIT / MCI: a common skin allergen; banned in leave-on products in the EU."],
  [/\b(?:triclosan)\b/i, "x", 1, "Triklosan: dihadkan di EU.", "Triclosan: restricted in the EU."],
  [/\b(?:hydroquinone)\b/i, "x", 2, "Hidrokuinon: hanya dengan preskripsi di Malaysia (NPRA); produk pemutih tanpa notifikasi berisiko.", "Hydroquinone: prescription only in Malaysia (NPRA); unnotified whitening products are risky."],
  [/\b(?:mercury|merkuri|mercurous chloride|calomel)\b/i, "x", 2, "Merkuri: dilarang dalam kosmetik (NPRA). Jangan guna.", "Mercury: banned in cosmetics (NPRA). Do not use."]];
// kids' snacks game (also in Kids Planet): name BM|EN, 0 everyday / 1 sometimes
var SNACKS = [["Buah epal|Apple", 0], ["Pisang|Banana", 0], ["Air kosong|Plain water", 0], ["Susu tanpa gula|Plain milk", 0], ["Kacang rebus|Boiled peanuts", 0], ["Lobak merah|Carrot sticks", 0], ["Yogurt asli|Plain yogurt", 0], ["Telur rebus|Boiled egg", 0], ["Roti mil penuh|Wholemeal bread", 0], ["Jagung rebus|Boiled corn", 0],
  ["Gula-gula|Sweets", 1], ["Air bergas|Fizzy drink", 1], ["Kerepek|Crisps", 1], ["Coklat|Chocolate", 1], ["Aiskrim|Ice cream", 1], ["Donat|Doughnut", 1], ["Nuget|Nuggets", 1], ["Air kotak manis|Sweet box drink", 1], ["Mi segera|Instant noodles", 1], ["Kek berkrim|Cream cake", 1]];
window.TOYYIB_DB = {SRC: SRC, NOTE: NOTE, UPF: UPF, ALLERG: ALLERG, FAST: FAST, SWAPS: SWAPS, COSM: COSM, SNACKS: SNACKS,
  AYAT: [{s: 2, a: 168, ar: "يَـٰٓأَيُّهَا ٱلنَّاسُ كُلُواْ مِمَّا فِى ٱلْأَرْضِ حَلَـٰلاً طَيِّبًا وَلَا تَتَّبِعُواْ خُطُوَٰتِ ٱلشَّيْطَـٰنِ‌ۚ إِنَّهُۥ لَكُمْ عَدُوٌّ مُّبِينٌ",
      ms: "Wahai sekalian manusia, makanlah daripada apa yang ada di bumi yang halal lagi baik, dan janganlah kamu mengikut jejak langkah syaitan; sesungguhnya syaitan itu musuh yang nyata bagi kamu.", en: "O mankind, eat from whatever is on earth [that is] lawful and good and do not follow the footsteps of Satan. Indeed, he is to you a clear enemy."},
    {s: 5, a: 88, ar: "وَكُلُواْ مِمَّا رَزَقَكُمُ ٱللَّهُ حَلَـٰلاً طَيِّبًا‌ۚ وَٱتَّقُواْ ٱللَّهَ ٱلَّذِىٓ أَنتُم بِهِۦ مُؤْمِنُونَ",
      ms: "Dan makanlah daripada rezeki yang Allah kurniakan kepada kamu, yang halal lagi baik, dan bertakwalah kepada Allah yang kamu beriman kepada-Nya.", en: "And eat of what Allah has provided for you [which is] lawful and good. And fear Allah, in whom you are believers."}]};
})();
