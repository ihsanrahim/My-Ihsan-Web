/* My Ihsan 0.8.22 (owner: "Redesign chess tutorials so it feels like a duolingo game … cards that are interesting, systematic,
   progressive, clear topic / chapters"): the course. 7 chapters, each a path of short lessons; a lesson is a list of steps:
   card   {t:"card", h, b, fen?, hl:[sq], ar:[[from,to]]}            a short, friendly explanation with a position
   tap    {t:"tap", q, fen, pc:"d4"} → tap every square that piece can go to (worked out by the engine)
          {t:"tap", q, fen, ans:["e4"]} → tap the named square(s)
   move   {t:"move", q, fen, goal:"mate"|"check"|"ep"|"promo"|{to:"d2"}|{san:["Nc7+"]}, from?} → play a move; the engine checks it
   mc     {t:"mc", q, fen?, o:[…], a:index, why}                       a quick question
   line   {t:"line", q, fen?, mv:["e4","e5",…], you:"w"|"b"}           play your side of a line, the app plays the other side
   Texts are {ms, en}. Every position and answer is checked by tools/tests/chesscourse.js with chess_engine.js. */
(function(){
function T(ms, en){ return {ms: ms, en: en}; }
var E0 = "4k3/8/8/8/8/8/8/4K3 w - - 0 1";
window.CHESS_COURSE = {ch: [
 {id: "c1", ic: "♟️", col: "#1f4e8c", t: T("Papan & buah catur", "The board & the pieces"), d: T("Kenali setiap buah dan cara ia bergerak", "Meet every piece and how it moves"), ls: [
  {id: "c1l1", ic: "🔲", t: T("Papan catur", "The chessboard"), steps: [
   {t: "card", h: T("64 petak, 2 tentera", "64 squares, 2 armies"), b: T("Papan catur ada 8 lajur (a hingga h) dan 8 baris (1 hingga 8). Setiap petak ada nama, seperti alamat rumah: e4 ialah lajur e, baris 4.", "The board has 8 files (a to h) and 8 ranks (1 to 8). Every square has a name, like a house address: e4 is file e, rank 4."), fen: "8/8/8/8/8/8/8/8 w - - 0 1", hl: ["e4"]},
   {t: "tap", q: T("Ketik petak e4", "Tap the square e4"), fen: "8/8/8/8/8/8/8/8 w - - 0 1", ans: ["e4"]},
   {t: "tap", q: T("Ketik petak d5", "Tap the square d5"), fen: "8/8/8/8/8/8/8/8 w - - 0 1", ans: ["d5"]},
   {t: "card", h: T("Putih di kanan", "Light on the right"), b: T("Letak papan supaya petak di sudut kanan bawah anda berwarna cerah. Putih sentiasa bergerak dahulu.", "Set the board so the corner square on your right is light. White always moves first."), fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", hl: ["h1"]},
   {t: "mc", q: T("Berapa petak ada pada papan catur?", "How many squares are on a chessboard?"), o: [T("32", "32"), T("64", "64"), T("100", "100")], a: 1, why: T("8 × 8 = 64 petak.", "8 × 8 = 64 squares.")},
   {t: "tap", q: T("Ketik petak h8, sudut milik hitam", "Tap h8, black's corner"), fen: "8/8/8/8/8/8/8/8 w - - 0 1", ans: ["h8"]}]},
  {id: "c1l2", ic: "♜", t: T("Tir (Rook)", "The rook"), steps: [
   {t: "card", h: T("Tir bergerak lurus", "The rook moves in straight lines"), b: T("Tir bergerak ke atas, bawah, kiri atau kanan, sejauh mana pun, selagi tiada buah menghalang. Nilainya 5 mata.", "The rook goes up, down, left or right, as far as it likes, until something is in the way. It is worth 5 points."), fen: "4k3/8/8/8/3R4/8/8/4K3 w - - 0 1", ar: [["d4", "d8"], ["d4", "a4"], ["d4", "h4"], ["d4", "d1"]]},
   {t: "tap", q: T("Ketik semua petak yang tir d4 boleh pergi", "Tap every square the rook on d4 can reach"), fen: "4k3/8/8/8/3R4/8/8/6K1 w - - 0 1", pc: "d4"},
   {t: "card", h: T("Tidak boleh melompat", "No jumping"), b: T("Buah sendiri menghalang jalan. Buah lawan boleh ditawan: tir berhenti di petak itu.", "Your own pieces block the way. An enemy piece can be captured: the rook stops on its square."), fen: "4k3/3n4/8/8/1P1R4/8/8/6K1 w - - 0 1", hl: ["d7", "b4"]},
   {t: "tap", q: T("Sekarang ada halangan. Ketik semua petak tir d4", "Now there are pieces in the way. Tap all the rook's squares"), fen: "4k3/3n4/8/8/1P1R4/8/8/6K1 w - - 0 1", pc: "d4"},
   {t: "move", q: T("Tawan kuda hitam dengan tir", "Capture the black knight with the rook"), fen: "4k3/3n4/8/8/1P1R4/8/8/6K1 w - - 0 1", goal: {to: "d7"}}]},
  {id: "c1l3", ic: "♝", t: T("Gajah (Bishop)", "The bishop"), steps: [
   {t: "card", h: T("Gajah bergerak serong", "The bishop moves diagonally"), b: T("Gajah meluncur serong sejauh mana pun. Ia kekal pada warna petak yang sama sepanjang permainan. Nilainya 3 mata.", "The bishop slides diagonally as far as it likes. It stays on the same colour for the whole game. It is worth 3 points."), fen: "4k3/8/8/8/3B4/8/8/4K3 w - - 0 1", ar: [["d4", "h8"], ["d4", "a7"], ["d4", "a1"], ["d4", "g1"]]},
   {t: "tap", q: T("Ketik semua petak gajah d4", "Tap every square of the bishop on d4"), fen: "4k3/8/8/8/3B4/8/8/4K3 w - - 0 1", pc: "d4"},
   {t: "mc", q: T("Gajah di petak cerah boleh sampai ke petak gelap?", "Can a bishop on a light square ever reach a dark square?"), o: [T("Ya", "Yes"), T("Tidak, tidak pernah", "No, never")], a: 1, why: T("Langkah serong sentiasa kekal pada warna yang sama.", "Diagonal steps always stay on the same colour.")},
   {t: "move", q: T("Tawan tir hitam dengan gajah", "Capture the black rook with the bishop"), fen: "4k3/8/6r1/8/4B3/8/8/4K3 w - - 0 1", goal: {to: "g6"}}]},
  {id: "c1l4", ic: "♛", t: T("Menteri (Queen)", "The queen"), steps: [
   {t: "card", h: T("Buah paling kuat", "The strongest piece"), b: T("Menteri bergerak seperti tir DAN gajah: lurus atau serong, sejauh mana pun. Nilainya 9 mata, jadi jaga dia baik-baik!", "The queen moves like a rook AND a bishop: straight or diagonal, as far as it likes. It is worth 9 points, so look after it!"), fen: "4k3/8/8/8/3Q4/8/8/4K3 w - - 0 1"},
   {t: "tap", q: T("Ketik semua petak menteri d4", "Tap every square of the queen on d4"), fen: "4k3/8/8/8/3Q4/8/8/6K1 w - - 0 1", pc: "d4"},
   {t: "mc", q: T("Menteri = ?", "Queen = ?"), o: [T("Tir + kuda", "Rook + knight"), T("Tir + gajah", "Rook + bishop"), T("Gajah + bidak", "Bishop + pawn")], a: 1, why: T("Lurus seperti tir, serong seperti gajah.", "Straight like a rook, diagonal like a bishop.")},
   {t: "move", q: T("Tawan kuda yang tidak dilindungi", "Capture the undefended knight"), fen: "4k3/8/8/8/8/1n6/8/3QK3 w - - 0 1", goal: {to: "b3"}}]},
  {id: "c1l5", ic: "♞", t: T("Kuda (Knight)", "The knight"), steps: [
   {t: "card", h: T("Bentuk L dan boleh melompat", "An L shape, and it jumps"), b: T("Kuda bergerak dua petak lurus kemudian satu ke tepi: bentuk L. Ia satu-satunya buah yang boleh melompat atas buah lain. Nilainya 3 mata.", "The knight goes two squares straight and one to the side: an L. It is the only piece that can jump over others. It is worth 3 points."), fen: "4k3/8/8/8/4N3/8/8/4K3 w - - 0 1", hl: ["d6", "f6", "c5", "g5", "c3", "g3", "d2", "f2"]},
   {t: "tap", q: T("Ketik semua 8 petak kuda e4", "Tap all 8 squares of the knight on e4"), fen: "4k3/8/8/8/4N3/8/8/K7 w - - 0 1", pc: "e4"},
   {t: "tap", q: T("Di sudut, kuda lemah. Ketik petak kuda a1", "In a corner a knight is weak. Tap the knight's squares from a1"), fen: "4k3/8/8/8/8/8/8/N3K3 w - - 0 1", pc: "a1"},
   {t: "mc", q: T("Kuda di petak cerah selalu mendarat di…", "A knight on a light square always lands on…"), o: [T("Petak cerah", "A light square"), T("Petak gelap", "A dark square")], a: 1, why: T("Setiap langkah kuda menukar warna petak.", "Every knight move changes the colour of its square.")},
   {t: "move", q: T("Lompat dan tawan menteri hitam!", "Jump and capture the black queen!"), fen: "4k3/8/8/3q4/8/2N5/8/4K3 w - - 0 1", goal: {to: "d5"}}]},
  {id: "c1l6", ic: "♚", t: T("Raja (King)", "The king"), steps: [
   {t: "card", h: T("Buah paling penting", "The most important piece"), b: T("Raja bergerak satu petak ke mana-mana arah. Jika raja tidak dapat diselamatkan, permainan tamat. Raja tidak boleh masuk ke petak yang diserang.", "The king steps one square in any direction. If the king cannot be saved, the game is over. A king may never step onto an attacked square."), fen: "8/8/8/8/3K4/8/8/7k w - - 0 1"},
   {t: "tap", q: T("Ketik semua petak raja d4", "Tap every square of the king on d4"), fen: "8/8/8/8/3K4/8/8/7k w - - 0 1", pc: "d4"},
   {t: "tap", q: T("Tir hitam mengawal baris 5. Ketik petak yang selamat untuk raja", "The black rook guards rank 5. Tap the king's safe squares"), fen: "7k/8/8/r7/3K4/8/8/8 w - - 0 1", pc: "d4"},
   {t: "mc", q: T("Dua raja boleh berdiri bersebelahan?", "Can the two kings stand next to each other?"), o: [T("Ya", "Yes"), T("Tidak", "No")], a: 1, why: T("Raja itu akan diserang oleh raja lawan, jadi tidak dibenarkan.", "It would be attacked by the other king, so it is not allowed.")}]},
  {id: "c1l7", ic: "♙", t: T("Bidak (Pawn)", "The pawn"), steps: [
   {t: "card", h: T("Kecil tetapi berani", "Small but brave"), b: T("Bidak maju satu petak ke hadapan. Pada langkah pertama ia boleh maju dua petak. Ia menawan secara serong ke hadapan. Nilainya 1 mata.", "A pawn steps one square forward. On its first move it may go two. It captures diagonally forward. It is worth 1 point."), fen: "4k3/8/8/8/8/8/4P3/4K3 w - - 0 1", ar: [["e2", "e4"]]},
   {t: "tap", q: T("Ketik petak bidak e2", "Tap the squares of the pawn on e2"), fen: "4k3/8/8/8/8/8/4P3/4K3 w - - 0 1", pc: "e2"},
   {t: "tap", q: T("Bidak menawan serong. Ketik semua petak bidak e4", "Pawns capture diagonally. Tap all squares of the pawn on e4"), fen: "4k3/8/8/3p1p2/4P3/8/8/4K3 w - - 0 1", pc: "e4"},
   {t: "card", h: T("Tiada jalan berundur", "No way back"), b: T("Bidak tidak pernah bergerak ke belakang, dan tidak boleh menawan lurus ke hadapan. Bidak yang tersekat terus berhenti.", "A pawn never moves backwards and cannot capture straight ahead. A blocked pawn simply stops."), fen: "4k3/8/8/4p3/4P3/8/8/4K3 w - - 0 1", hl: ["e4", "e5"]},
   {t: "move", q: T("Tawan kuda dengan bidak", "Capture the knight with a pawn"), fen: "4k3/8/8/2n5/1P6/8/8/4K3 w - - 0 1", goal: {to: "c5"}}]}]},
 {id: "c2", ic: "👑", col: "#16775a", t: T("Sah & mat", "Check & checkmate"), d: T("Matlamat permainan: tangkap raja", "The goal of the game: trap the king"), ls: [
  {id: "c2l1", ic: "⚠️", t: T("Sah (Check)", "Check"), steps: [
   {t: "card", h: T("Raja diserang!", "The king is attacked!"), b: T("Sah bermaksud raja diserang. Pemain itu MESTI menyelamatkan rajanya pada langkah seterusnya. Perkataan 'shah' datang dari bahasa Parsi: raja.", "Check means the king is attacked. That player MUST save the king with their next move. 'Shah' is Persian for king."), fen: "4k3/8/8/8/8/8/8/R3K3 w - - 0 1", ar: [["a1", "a8"]]},
   {t: "move", q: T("Berikan sah kepada raja hitam", "Give check to the black king"), fen: "4k3/8/8/8/8/8/8/R3K3 w - - 0 1", goal: "check"},
   {t: "mc", q: T("Buah mana memberi sah?", "Which piece is giving check?"), fen: "4k3/8/8/1B6/8/8/8/4K3 b - - 0 1", o: [T("Raja putih", "The white king"), T("Gajah b5", "The bishop on b5"), T("Tiada", "None")], a: 1, why: T("Gajah b5 melihat serong sampai e8.", "The b5 bishop looks diagonally all the way to e8.")},
   {t: "move", q: T("Berikan sah dengan kuda", "Give check with the knight"), fen: "4k3/8/8/3N4/8/8/8/4K3 w - - 0 1", goal: "check", from: "d5"}]},
  {id: "c2l2", ic: "🛡️", t: T("Keluar dari sah", "Getting out of check"), steps: [
   {t: "card", h: T("3 cara selamat", "3 ways out"), b: T("1) Alihkan raja. 2) Halang serangan dengan buah lain. 3) Tawan buah yang menyerang. Ingat: A-H-T: Alih, Halang, Tawan.", "1) Move the king. 2) Block the attack with another piece. 3) Capture the attacker. Remember M-B-C: Move, Block, Capture."), fen: "4k3/8/8/8/8/8/3q4/R3K3 w - - 0 1"},
   {t: "move", q: T("Raja anda diserang. Tawan penyerang!", "Your king is in check. Capture the attacker!"), fen: "4k3/8/8/8/8/8/3q4/R3K3 w - - 0 1", goal: {to: "d2"}},
   {t: "move", q: T("Halang sah dengan gajah", "Block the check with the bishop"), fen: "4k3/4r3/8/8/8/8/8/2B1K3 w - - 0 1", goal: {to: "e3"}},
   {t: "move", q: T("Alihkan raja ke tempat selamat", "Move the king to safety"), fen: "4k3/8/8/8/8/8/8/r3K3 w - - 0 1", goal: "legal", from: "e1"}]},
  {id: "c2l3", ic: "🏁", t: T("Mat (Checkmate)", "Checkmate"), steps: [
   {t: "card", h: T("Shah mat: raja tidak berdaya", "Shah mat: the king is helpless"), b: T("Mat ialah sah yang tiada jalan keluar. Raja tidak boleh lari, halang atau tawan. Siapa yang membuat mat, dia menang!", "Checkmate is a check with no way out. The king cannot move, block or capture. Whoever gives checkmate wins!"), fen: "R5k1/5ppp/8/8/8/8/8/6K1 b - - 0 1", hl: ["g8"]},
   {t: "mc", q: T("Adakah ini mat?", "Is this checkmate?"), fen: "R5k1/5ppp/8/8/8/8/8/6K1 b - - 0 1", o: [T("Ya, mat", "Yes, checkmate"), T("Tidak, raja boleh lari", "No, the king can escape")], a: 0, why: T("Bidak sendiri memerangkap raja: mat barisan belakang.", "Its own pawns trap the king: a back-rank mate.")},
   {t: "move", q: T("Mat dalam 1 langkah!", "Checkmate in 1!"), fen: "6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1", goal: "mate"},
   {t: "mc", q: T("Adakah ini mat?", "Is this checkmate?"), fen: "R5k1/6pp/8/8/8/8/8/6K1 b - - 0 1", o: [T("Ya", "Yes"), T("Tidak, raja boleh ke f7", "No, the king can go to f7")], a: 1, why: T("Petak f7 kosong dan selamat, jadi ia hanya sah.", "f7 is empty and safe, so it is only check.")},
   {t: "move", q: T("Mat dalam 1 langkah!", "Checkmate in 1!"), fen: "3r2k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1", goal: "mate"}]},
  {id: "c2l4", ic: "🤝", t: T("Stalemate: seri", "Stalemate: a draw"), steps: [
   {t: "card", h: T("Tiada langkah, tetapi bukan sah", "No moves, but not in check"), b: T("Jika giliran anda, raja anda TIDAK disah, tetapi anda tiada langkah sah langsung, itu stalemate: permainan seri. Hati-hati semasa hampir menang!", "If it is your turn, your king is NOT in check, but you have no legal move at all, it is stalemate: a draw. Careful when you are winning!"), fen: "7k/5Q2/6K1/8/8/8/8/8 b - - 0 1", hl: ["h8"]},
   {t: "mc", q: T("Hitam bergerak. Apakah ini?", "Black to move. What is this?"), fen: "7k/5Q2/6K1/8/8/8/8/8 b - - 0 1", o: [T("Mat", "Checkmate"), T("Stalemate (seri)", "Stalemate (draw)"), T("Sah biasa", "Just check")], a: 1, why: T("Raja h8 tidak disah tetapi tiada petak selamat.", "The h8 king is not in check but has no safe square.")},
   {t: "move", q: T("Menangkan dengan mat, jangan stalemate!", "Win with checkmate, not stalemate!"), fen: "7k/8/6K1/5Q2/8/8/8/8 w - - 0 1", goal: "mate"}]}]},
 {id: "c3", ic: "✨", col: "#6b2d7a", t: T("Langkah istimewa", "Special moves"), d: T("Kastling, en passant dan promosi", "Castling, en passant and promotion"), ls: [
  {id: "c3l1", ic: "🏰", t: T("Kastling", "Castling"), steps: [
   {t: "card", h: T("Raja berlindung", "The king takes shelter"), b: T("Sekali sahaja: raja bergerak dua petak ke arah tir, dan tir melompat ke sebelah lagi. Raja dan tir itu belum pernah bergerak, petak di antara kosong, dan raja tidak disah.", "Once a game: the king moves two squares towards a rook and the rook hops over to the other side. Neither has moved yet, the squares between are empty, and the king is not in check."), fen: "r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1", ar: [["e1", "g1"], ["h1", "f1"]]},
   {t: "move", q: T("Buat kastling sebelah raja (O-O)", "Castle kingside (O-O)"), fen: "r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1", goal: {san: ["O-O"]}},
   {t: "move", q: T("Sekarang kastling sebelah menteri (O-O-O)", "Now castle queenside (O-O-O)"), fen: "r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1", goal: {san: ["O-O-O"]}},
   {t: "mc", q: T("Bolehkah buat kastling ketika disah?", "Can you castle while in check?"), o: [T("Ya", "Yes"), T("Tidak", "No")], a: 1, why: T("Raja tidak boleh lari dari sah dengan kastling.", "The king cannot escape a check by castling.")}]},
  {id: "c3l2", ic: "🥷", t: T("En passant", "En passant"), steps: [
   {t: "card", h: T("Tawan sambil lalu", "Capture in passing"), b: T("Jika bidak lawan maju dua petak dan berhenti di sebelah bidak anda, anda boleh menawannya seolah-olah ia maju satu petak sahaja. Hanya pada langkah terus selepas itu!", "If an enemy pawn jumps two squares and lands beside your pawn, you may capture it as if it had moved only one. Only on the very next move!"), fen: "4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1", ar: [["e5", "d6"]]},
   {t: "move", q: T("Hitam baru main d7-d5. Tawan en passant!", "Black just played d7-d5. Capture en passant!"), fen: "4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1", goal: "ep"}]},
  {id: "c3l3", ic: "👸", t: T("Promosi", "Promotion"), steps: [
   {t: "card", h: T("Bidak jadi menteri", "A pawn becomes a queen"), b: T("Bidak yang sampai ke baris terakhir mesti bertukar: biasanya menjadi menteri, tetapi boleh juga tir, gajah atau kuda.", "A pawn that reaches the last rank must change: usually into a queen, but a rook, bishop or knight is allowed too."), fen: "8/4P1k1/8/8/8/8/8/4K3 w - - 0 1", ar: [["e7", "e8"]]},
   {t: "move", q: T("Promosikan bidak!", "Promote the pawn!"), fen: "8/4P1k1/8/8/8/8/8/4K3 w - - 0 1", goal: "promo"},
   {t: "mc", q: T("Bidak boleh menjadi raja?", "Can a pawn become a king?"), o: [T("Ya", "Yes"), T("Tidak", "No")], a: 1, why: T("Hanya ada satu raja bagi setiap pihak.", "Each side has only one king.")}]}]},
 {id: "c4", ic: "🎯", col: "#9b2335", t: T("Mat pertama", "First checkmates"), d: T("Corak mat yang mesti tahu", "Mating patterns everyone should know"), ls: [
  {id: "c4l1", ic: "🧱", t: T("Mat barisan belakang", "Back-rank mate"), steps: [
   {t: "card", h: T("Raja terkurung", "A boxed-in king"), b: T("Raja yang dikelilingi bidaknya sendiri di baris belakang mudah dimat oleh tir atau menteri. Tips: buka 'tingkap' dengan h3 atau h6.", "A king boxed in by its own pawns on the back rank is easy to mate with a rook or queen. Tip: open a 'window' with h3 or h6."), fen: "6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1", ar: [["a1", "a8"]]},
   {t: "move", q: T("Mat dalam 1", "Mate in 1"), fen: "1r4k1/5ppp/8/8/8/8/8/1R1R2K1 w - - 0 1", goal: "mate"},
   {t: "move", q: T("Mat dalam 1 dengan menteri", "Mate in 1 with the queen"), fen: "6k1/5ppp/8/8/8/8/5PPP/3Q2K1 w - - 0 1", goal: "mate"}]},
  {id: "c4l2", ic: "♛", t: T("Mat menteri", "Queen mates"), steps: [
   {t: "card", h: T("Menteri + raja", "Queen + king"), b: T("Bawa raja anda dekat. Menteri memberi mat di sebelah raja lawan, dilindungi oleh raja anda.", "Bring your king close. The queen gives mate right next to the enemy king, protected by your own king."), fen: "7k/8/6K1/8/8/8/8/1Q6 w - - 0 1", ar: [["b1", "b8"]]},
   {t: "move", q: T("Mat dalam 1", "Mate in 1"), fen: "7k/8/6K1/8/8/8/8/1Q6 w - - 0 1", goal: "mate"},
   {t: "move", q: T("Mat dalam 1", "Mate in 1"), fen: "k7/8/1K6/8/8/8/7Q/8 w - - 0 1", goal: "mate"},
   {t: "move", q: T("Mat dalam 1: cari petak yang betul", "Mate in 1: find the right square"), fen: "4k3/8/4K3/8/8/8/8/7Q w - - 0 1", goal: "mate"}]},
  {id: "c4l3", ic: "🪜", t: T("Tangga dua tir", "Two-rook ladder"), steps: [
   {t: "card", h: T("Naik tangga", "Climb the ladder"), b: T("Dua tir bergilir-gilir menolak raja ke tepi papan, satu baris demi satu baris, sehingga mat.", "Two rooks take turns pushing the king to the edge, one rank at a time, until it is mate."), fen: "6k1/R7/8/8/8/8/8/1R4K1 w - - 0 1", ar: [["b1", "b8"]]},
   {t: "move", q: T("Mat dalam 1", "Mate in 1"), fen: "6k1/R7/8/8/8/8/8/1R4K1 w - - 0 1", goal: "mate"},
   {t: "move", q: T("Mat dalam 1 dengan tir", "Mate in 1 with the rook"), fen: "k7/8/1K6/8/8/8/8/7R w - - 0 1", goal: "mate"}]},
  {id: "c4l4", ic: "🐴", t: T("Mat tercekik", "Smothered mate"), steps: [
   {t: "card", h: T("Kuda yang licik", "The sneaky knight"), b: T("Raja dikepung buahnya sendiri, dan kuda memberi mat. Tiada siapa boleh menghalang lompatan kuda!", "The king is surrounded by its own pieces and a knight gives mate. Nobody can block a knight's jump!"), fen: "6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1", ar: [["g5", "f7"]]},
   {t: "move", q: T("Mat dalam 1 dengan kuda", "Mate in 1 with the knight"), fen: "6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1", goal: "mate"}]}]},
 {id: "c5", ic: "⚔️", col: "#1c8c94", t: T("Taktik", "Tactics"), d: T("Menang buah dengan helah", "Win pieces with tricks"), ls: [
  {id: "c5l1", ic: "🍴", t: T("Serangan cabang (fork)", "The fork"), steps: [
   {t: "card", h: T("Satu buah, dua sasaran", "One piece, two targets"), b: T("Fork ialah satu buah menyerang dua buah lawan serentak. Lawan hanya boleh menyelamatkan satu. Kuda ialah raja fork!", "A fork is one piece attacking two enemy pieces at once. Only one can be saved. The knight is the king of forks!"), fen: "q3k3/8/8/1N6/8/8/8/4K3 w - - 0 1", ar: [["b5", "c7"]]},
   {t: "move", q: T("Fork raja dan menteri dengan kuda!", "Fork the king and queen with the knight!"), fen: "q3k3/8/8/1N6/8/8/8/4K3 w - - 0 1", goal: {san: ["Nc7+"]}},
   {t: "move", q: T("Fork raja dan tir!", "Fork the king and the rook!"), fen: "4k3/1r6/8/8/2N5/8/8/4K3 w - - 0 1", goal: {san: ["Nd6+"]}},
   {t: "mc", q: T("Buah apa paling licik untuk fork?", "Which piece is the sneakiest forker?"), o: [T("Kuda", "Knight"), T("Raja", "King"), T("Tir", "Rook")], a: 0, why: T("Kuda menyerang dari sudut pelik dan tidak boleh dihalang.", "The knight attacks from odd angles and cannot be blocked.")}]},
  {id: "c5l2", ic: "📌", t: T("Pin", "The pin"), steps: [
   {t: "card", h: T("Buah terpaku", "A pinned piece"), b: T("Pin: buah lawan tidak boleh bergerak kerana buah yang lebih berharga (raja!) berada di belakangnya.", "A pin: an enemy piece cannot move because a more valuable piece (the king!) stands behind it."), fen: "4k3/8/2n5/1B6/8/8/8/4K3 b - - 0 1", ar: [["b5", "e8"]]},
   {t: "move", q: T("Pin kuda kepada raja dengan gajah", "Pin the knight to the king with the bishop"), fen: "4k3/8/2n5/8/8/8/8/4KB2 w - - 0 1", goal: {san: ["Bb5"]}},
   {t: "mc", q: T("Kuda c6 yang dipin oleh gajah b5 kepada raja e8 boleh bergerak?", "The c6 knight pinned by the b5 bishop to the e8 king: can it move?"), o: [T("Ya", "Yes"), T("Tidak, haram", "No, it is illegal")], a: 1, why: T("Raja akan terdedah kepada sah.", "It would leave the king in check.")}]},
  {id: "c5l3", ic: "🍢", t: T("Skewer", "The skewer"), steps: [
   {t: "card", h: T("Pin terbalik", "A pin in reverse"), b: T("Skewer menyerang buah berharga (raja) dahulu; bila ia lari, buah di belakangnya ditawan.", "A skewer hits the valuable piece (the king) first; when it moves away, the piece behind it is captured."), fen: "q3k3/8/8/8/8/8/8/4K2R w - - 0 1", ar: [["h1", "h8"]]},
   {t: "move", q: T("Skewer raja dan menteri!", "Skewer the king and the queen!"), fen: "q3k3/8/8/8/8/8/8/4K2R w - - 0 1", goal: {san: ["Rh8+"]}}]},
  {id: "c5l4", ic: "💥", t: T("Serangan terbuka", "Discovered attack"), steps: [
   {t: "card", h: T("Buka tirai", "Open the curtain"), b: T("Alihkan satu buah supaya buah di belakangnya menyerang. Jika kedua-duanya memberi sah, itu sah berganda: raja MESTI lari.", "Move one piece out of the way so the piece behind it attacks. If both give check, it is a double check: the king MUST run."), fen: "4k3/8/8/8/4N3/8/8/4R1K1 w - - 0 1", ar: [["e1", "e8"]]},
   {t: "move", q: T("Gerakkan kuda dan beri sah terbuka", "Move the knight and give a discovered check"), fen: "4k3/8/8/8/4N3/8/8/4R1K1 w - - 0 1", goal: "check", from: "e4"},
   {t: "move", q: T("Sah berganda! Kuda juga beri sah", "Double check! The knight checks too"), fen: "4k3/8/8/8/4N3/8/8/4R1K1 w - - 0 1", goal: {san: ["Nd6+", "Nf6+"]}}]}]},
 {id: "c6", ic: "📖", col: "#2a62ad", t: T("Pembukaan & perangkap", "Openings & traps"), d: T("Mula permainan dengan betul", "Start the game the right way"), ls: [
  {id: "c6l1", ic: "🧭", t: T("3 prinsip pembukaan", "3 opening principles"), steps: [
   {t: "card", h: T("Tengah, bangun, lindung", "Centre, develop, castle"), b: T("1) Kawal pusat (e4, d4, e5, d5). 2) Bangunkan kuda dan gajah awal. 3) Buat kastling supaya raja selamat. Jangan gerakkan buah yang sama dua kali tanpa sebab!", "1) Control the centre (e4, d4, e5, d5). 2) Bring out knights and bishops early. 3) Castle so the king is safe. Do not move the same piece twice without a reason!"), fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", hl: ["d4", "e4", "d5", "e5"]},
   {t: "mc", q: T("Langkah pertama terbaik antara ini?", "The best first move of these?"), o: T3("a4", "e4", "h4"), a: 1, why: T("e4 menguasai pusat dan membuka laluan untuk menteri dan gajah.", "e4 takes the centre and opens lines for the queen and bishop.")},
   {t: "mc", q: T("Bilakah menteri patut keluar?", "When should the queen come out?"), o: [T("Langkah pertama", "On move one"), T("Selepas kuda dan gajah keluar", "After the knights and bishops are out")], a: 1, why: T("Menteri yang keluar awal mudah dikejar oleh buah kecil lawan.", "An early queen gets chased around by the opponent's small pieces.")}]},
  {id: "c6l2", ic: "🤡", t: T("Mat bodoh (Fool's mate)", "Fool's mate"), steps: [
   {t: "card", h: T("Mat paling cepat", "The fastest mate"), b: T("Hanya 2 langkah! Putih melemahkan raja dengan f3 dan g4. Hitam memberi mat dengan Qh4#.", "Only 2 moves! White weakens its king with f3 and g4. Black mates with Qh4#."), fen: "rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3", hl: ["h4", "e1"]},
   {t: "line", q: T("Anda hitam. Mainkan mat bodoh", "You are black. Play Fool's mate"), mv: ["f3", "e5", "g4", "Qh4#"], you: "b"}]},
  {id: "c6l3", ic: "🎓", t: T("Mat budak sekolah", "Scholar's mate"), steps: [
   {t: "card", h: T("Sasaran: petak f7", "Target: the f7 square"), b: T("f7 hanya dilindungi oleh raja. Menteri dan gajah bersama menyerangnya. Belajar supaya anda tidak terkena!", "f7 is defended only by the king. Queen and bishop attack it together. Learn it so it never happens to you!"), fen: "r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4", ar: [["h5", "f7"]]},
   {t: "line", q: T("Anda putih. Mainkan mat budak sekolah", "You are white. Play Scholar's mate"), mv: ["e4", "e5", "Bc4", "Nc6", "Qh5", "Nf6", "Qxf7#"], you: "w"},
   {t: "move", q: T("Anda hitam. Selamatkan f7!", "You are black. Save f7!"), fen: "r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3", goal: {san: ["g6", "Qe7", "Qf6"]}}]},
  {id: "c6l4", ic: "🇮🇹", t: T("Pembukaan popular", "Popular openings"), steps: [
   {t: "card", h: T("Belajar dari para juara", "Learn from the champions"), b: T("Itali (Bc4), Ruy Lopez (Bb5), Sicilian (c5) dan Gambit Menteri (c4): empat pembukaan yang paling banyak dimain oleh pemain kuat.", "Italian (Bc4), Ruy Lopez (Bb5), Sicilian (c5) and the Queen's Gambit (c4): four openings strong players use most."), fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"},
   {t: "line", q: T("Pembukaan Itali (anda putih)", "The Italian Game (you are white)"), mv: ["e4", "e5", "Nf3", "Nc6", "Bc4"], you: "w"},
   {t: "line", q: T("Ruy Lopez (anda putih)", "The Ruy Lopez (you are white)"), mv: ["e4", "e5", "Nf3", "Nc6", "Bb5"], you: "w"},
   {t: "line", q: T("Pertahanan Sicilian (anda hitam)", "The Sicilian Defence (you are black)"), mv: ["e4", "c5", "Nf3", "d6"], you: "b"},
   {t: "line", q: T("Gambit Menteri (anda putih)", "The Queen's Gambit (you are white)"), mv: ["d4", "d5", "c4"], you: "w"}]}]},
 {id: "c7", ic: "🏆", col: "#b07a2a", t: T("Penamat (endgame)", "Endgames"), d: T("Tukar bidak jadi menteri dan menang", "Turn pawns into queens and win"), ls: [
  {id: "c7l1", ic: "🏃", t: T("Lumba bidak", "Pawn races"), steps: [
   {t: "card", h: T("Peraturan petak segi empat", "The rule of the square"), b: T("Lukis segi empat dari bidak ke baris terakhir. Jika raja lawan boleh masuk ke dalam segi empat itu, ia boleh mengejar bidak. Selepas f4, segi empatnya f4-f8-b8-b4.", "Draw a square from the pawn to the last rank. If the enemy king can step into that square, it can catch the pawn. After f4 the square is f4-f8-b8-b4."), fen: "8/8/8/8/8/8/k4P2/5K2 w - - 0 1", hl: ["f4", "f8", "b8", "b4"]},
   {t: "mc", q: T("Putih main f4. Bolehkah raja hitam a2 menangkap bidak?", "White plays f4. Can the a2 king catch the pawn?"), fen: "8/8/8/8/8/8/k4P2/5K2 w - - 0 1", o: [T("Ya", "Yes"), T("Tidak, bidak menang", "No, the pawn wins")], a: 1, why: T("Selepas f4, raja a2 tidak dapat masuk ke segi empat f4-f8-b8-b4 tepat pada masanya.", "After f4 the a2 king cannot step into the f4-f8-b8-b4 square in time.")},
   {t: "move", q: T("Maju dua petak dan menang lumba!", "Go two squares and win the race!"), fen: "8/8/8/8/8/8/k4P2/5K2 w - - 0 1", goal: {san: ["f4"]}}]},
  {id: "c7l2", ic: "🤜", t: T("Raja bertentang (opposition)", "The opposition"), steps: [
   {t: "card", h: T("Raja berdepan raja", "King faces king"), b: T("Bila dua raja berdiri berhadapan dengan satu petak di tengah, pihak yang TIDAK perlu bergerak memegang 'opposition' dan biasanya menang lumba ke hadapan.", "When the two kings face each other with one square between them, the side that does NOT have to move holds the 'opposition' and usually wins the fight."), fen: "4k3/8/4K3/4P3/8/8/8/8 b - - 0 1", hl: ["e8", "e6"]},
   {t: "mc", q: T("Hitam bergerak dan mesti beri laluan. Siapa ada opposition?", "Black must move and give way. Who has the opposition?"), fen: "4k3/8/4K3/4P3/8/8/8/8 b - - 0 1", o: [T("Putih", "White"), T("Hitam", "Black")], a: 0, why: T("Hitam terpaksa bergerak, jadi putih memegang opposition.", "Black has to move, so white holds the opposition.")},
   {t: "move", q: T("Promosikan dan menang!", "Promote and win!"), fen: "8/4P3/8/8/8/8/k7/4K3 w - - 0 1", goal: "promo"}]}]}
]};
function T3(a, b, c){ return [T(a, a), T(b, b), T(c, c)]; }
})();
