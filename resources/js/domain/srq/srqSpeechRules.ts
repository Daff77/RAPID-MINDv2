export type SrqSpeechRule = {
    number: number;
    questionPatterns: readonly RegExp[];
    positivePatterns: readonly RegExp[];
    negativePatterns: readonly RegExp[];
};

// Match whole survivor statements. Anchors prevent embedded/negated/quoted
// fragments from becoming independent affirmative evidence.
function statement(expression: string): RegExp {
    // Feeling verbs may follow the outer negation; never invert its polarity.
    expression = expression.replace(/^tidak /, "tidak (?:(?:merasa|merasakan) )?");
    return new RegExp(String.raw`^(?:saya|aku) (?:(?:belakangan ini|akhir akhir ini) )?(?:sering )?(?:(?:merasa|merasakan) )?(?:${expression})$`);
}

export const srqSpeechRules: readonly SrqSpeechRule[] = [
    {
        number: 1,
        questionPatterns: [
            /\bapakah (?:anda )?(?:sering )?(?:merasa )?sakit kepala\b/,
        ],
        positivePatterns: [
            statement(String.raw`(?:sakit kepala|pusing|cekot cekot|kepala (?:terasa )?berat)`),
            statement(String.raw`mengalami sakit kepala`),
            /^kepala (?:saya|aku) terasa sakit$/,
            /^kepala (?:saya|aku) (?:terasa )?berat$/,
        ],
        negativePatterns: [
            statement(String.raw`tidak (?:sering )?(?:sakit kepala|pusing|cekot cekot|merasa sakit kepala)|kepala (?:terasa )?tidak berat`),
            statement(String.raw`tidak mengalami sakit kepala`),
            /^kepala (?:saya|aku) tidak terasa sakit$/,
            /^kepala (?:saya|aku) tidak (?:terasa )?berat$/,
        ],
    },
    {
        number: 2,
        questionPatterns: [
            /\bapakah (?:anda )?(?:mengalami )?(?:penurunan |kehilangan )?nafsu makan\b/,
            /\bapakah (?:anda )?tidak berselera makan\b/,
        ],
        positivePatterns: [
            statement(String.raw`kehilangan nafsu makan|nafsu makan (?:saya )?menurun|tidak (?:nafsu|berselera|selera) makan|malas (?:banget )?(?:buat )?makan`),
            statement(String.raw`kehilangan selera makan`),
            /^selera makan (?:saya|aku) berkurang$/,
        ],
        negativePatterns: [
            statement(String.raw`(?:tetap |masih )?(?:punya )?(?:nafsu makan|selera makan|berselera makan)|nafsu makan (?:saya )?tidak menurun|tidak (?:kehilangan nafsu makan|malas makan)`),
            statement(String.raw`tidak kehilangan selera makan`),
            /^selera makan (?:saya|aku) tetap baik$/,
        ],
    },
    {
        number: 3,
        questionPatterns: [
            /\bapakah (?:anda )?(?:sulit|susah) tidur(?: nyenyak)?\b/,
        ],
        positivePatterns: [
            statement(String.raw`(?:sulit|susah|tidak bisa) tidur(?: nyenyak)?|sering terbangun|insomnia|melek terus|kebangun bangun`),
            statement(String.raw`kesulitan (?:untuk )?tidur|sering terbangun saat malam`),
        ],
        negativePatterns: [
            statement(String.raw`tidak (?:sulit|susah) tidur|(?:bisa tidur(?: nyenyak)?|tidur nyenyak)|tidak (?:insomnia|sering terbangun|kebangun bangun)`),
            statement(String.raw`tidak kesulitan (?:untuk )?tidur|dapat tidur dengan nyenyak`),
        ],
    },
    {
        number: 4,
        questionPatterns: [
            /\bapakah (?:anda )?(?:mudah|sering) (?:merasa )?takut\b/,
        ],
        positivePatterns: [
            statement(String.raw`(?:(?:mudah |sering )?(?:merasa )?takut|was was|mudah kaget)(?: dan khawatir)?`),
            statement(String.raw`mudah ketakutan|takut tanpa sebab`),
        ],
        negativePatterns: [
            statement(String.raw`tidak (?:mudah |sering )?(?:merasa )?(?:takut|was was|kaget)`),
            statement(String.raw`tidak mudah ketakutan`),
        ],
    },
    {
        number: 5,
        questionPatterns: [
            /\bapakah (?:tangan|jari jari)(?: anda)? (?:terasa |sering )?gemetar\b/,
        ],
        positivePatterns: [
            statement(String.raw`(?:tangan|jari jari)(?: saya)? (?:sering )?(?:terasa )?(?:gemetar|tremor)`),
            /^(?:tangan|jari jari) (?:saya|aku) (?:sering )?(?:terasa )?(?:gemetar|tremor)$/,
            /^(?:tangan|jari jari) (?:saya|aku) bergetar$/,
            statement(String.raw`mengalami gemetar pada tangan`),
        ],
        negativePatterns: [
            statement(String.raw`(?:tangan|jari jari)(?: saya)? tidak (?:sering )?(?:gemetar|tremor)`),
            /^(?:tangan|jari jari) (?:saya|aku) tidak (?:sering )?(?:gemetar|tremor)$/,
            /^(?:tangan|jari jari) (?:saya|aku) tidak bergetar$/,
            statement(String.raw`tidak mengalami gemetar pada tangan`),
        ],
    },
    {
        number: 6,
        questionPatterns: [
            /\bapakah (?:anda )?(?:merasa )?(?:cemas|tegang|khawatir)\b/,
        ],
        positivePatterns: [
            statement(String.raw`cemas|tegang|khawatir|gelisah|deg degan|debar debar|takut dan khawatir`),
            statement(String.raw`cemas (?:sekali|banget)|diliputi rasa khawatir`),
        ],
        negativePatterns: [
            statement(String.raw`tidak (?:sering )?(?:cemas|tegang|khawatir|gelisah|deg degan|debar debar)`),
            statement(String.raw`tidak diliputi rasa khawatir`),
        ],
    },
    {
        number: 7,
        questionPatterns: [
            /\bapakah (?:pencernaan|pencernaan anda) (?:terasa )?buruk\b/,
            /\bapakah (?:anda )?(?:sering )?(?:mual|diare)\b/,
        ],
        positivePatterns: [
            statement(String.raw`mual|diare|(?:mengalami )?gangguan pencernaan|pencernaan (?:saya )?buruk`),
            statement(String.raw`mengalami (?:mual|diare)`),
            /^pencernaan (?:saya|aku) terganggu$/,
        ],
        negativePatterns: [
            statement(String.raw`tidak (?:sering )?(?:mual|diare|(?:mengalami )?gangguan pencernaan)|pencernaan (?:saya )?baik`),
            statement(String.raw`tidak mengalami (?:mual|diare)`),
            /^pencernaan (?:saya|aku) tidak terganggu$/,
        ],
    },
    {
        number: 8,
        questionPatterns: [
            /\bapakah (?:anda )?(?:sulit|susah) berpikir jernih\b/,
        ],
        positivePatterns: [
            statement(String.raw`(?:mengalami kesulitan|kesulitan|sulit|susah) (?:untuk )?(?:berpikir jernih|fokus|konsentrasi)|linglung|tidak fokus`),
            statement(String.raw`kesulitan memusatkan pikiran|tidak bisa berpikir dengan jernih`),
        ],
        negativePatterns: [
            statement(String.raw`tidak (?:mengalami kesulitan|kesulitan|sulit|susah) (?:untuk )?(?:berpikir jernih|fokus|konsentrasi)|bisa (?:berpikir jernih|fokus)|tidak linglung`),
            statement(String.raw`tidak kesulitan memusatkan pikiran|bisa berpikir dengan jernih`),
        ],
    },
    {
        number: 9,
        questionPatterns: [/\bapakah (?:anda )?(?:merasa )?tidak bahagia\b/],
        positivePatterns: [
            statement(String.raw`tidak bahagia|sedih|hampa|merana`),
            statement(String.raw`sedih (?:sekali|banget)|tidak senang`),
        ],
        negativePatterns: [
            statement(String.raw`bahagia|tidak (?:sedih|hampa|merana)`),
            statement(String.raw`senang`),
            statement(String.raw`tidak (?:merasa|merasakan) (?:sedih|hampa|merana)`),
        ],
    },
    {
        number: 10,
        questionPatterns: [
            /\bapakah (?:anda )?(?:lebih |sering )?(?:sering )?menangis\b/,
        ],
        positivePatterns: [
            statement(String.raw`(?:lebih sering |sering )?(?:menangis|nangis|mewek)(?: terus)?|ingin (?:menangis|nangis)`),
            statement(String.raw`menangis lebih sering dari biasanya|jadi sering menangis`),
        ],
        negativePatterns: [
            statement(String.raw`tidak (?:lebih sering |sering )?(?:(?:menangis|nangis|mewek)(?: terus)?|ingin (?:menangis|nangis))`),
            statement(String.raw`tidak (?:menangis lebih sering dari biasanya|jadi sering menangis)`),
        ],
    },
    {
        number: 11,
        questionPatterns: [
            /\bapakah (?:anda )?(?:sulit|susah) menikmati kegiatan sehari hari\b/,
        ],
        positivePatterns: [
            statement(String.raw`(?:sulit |tidak )menikmati kegiatan(?: sehari hari)?|tidak tertarik dengan kegiatan|hobi (?:saya )?tidak (?:menarik|seru) lagi`),
            statement(String.raw`tidak bisa menikmati aktivitas sehari hari|kesulitan menikmati kegiatan sehari hari`),
        ],
        negativePatterns: [
            statement(String.raw`tidak sulit menikmati kegiatan(?: sehari hari)?|(?:masih |tetap )?menikmati kegiatan(?: sehari hari)?|(?:bisa|dapat) menikmati kegiatan(?: sehari hari)?`),
            statement(String.raw`masih bisa menikmati aktivitas sehari hari|tidak kesulitan menikmati kegiatan sehari hari`),
        ],
    },
    {
        number: 12,
        questionPatterns: [
            /\bapakah (?:anda )?(?:kesulitan|sulit) mengambil keputusan\b/,
        ],
        positivePatterns: [
            statement(String.raw`(?:kesulitan|sulit|susah) (?:untuk )?(?:mengambil|membuat) keputusan|bingung (?:memilih|milih)|tidak bisa (?:memutuskan|mutusin)`),
            statement(String.raw`kesulitan menentukan pilihan|sulit memutuskan sesuatu`),
            statement(String.raw`(?:sulit|susah|kesulitan) (?:untuk )?memutuskan hal yang (?:sepele|sederhana)`),
        ],
        negativePatterns: [
            statement(String.raw`tidak (?:kesulitan|sulit|susah) (?:untuk )?(?:mengambil|membuat) keputusan|bisa (?:memutuskan|mutusin)|tidak bingung (?:memilih|milih)`),
            statement(String.raw`tidak (?:kesulitan menentukan pilihan|sulit memutuskan sesuatu)`),
            statement(String.raw`tidak (?:sulit|susah|kesulitan) (?:untuk )?memutuskan hal yang (?:sepele|sederhana)`),
        ],
    },
    {
        number: 13,
        questionPatterns: [
            /\bapakah hasil kerja atau tugas posko terganggu\b/,
            /\bapakah (?:hasil )?(?:kerja|tugas)(?: anda)? (?:menurun|terganggu)\b/,
        ],
        positivePatterns: [
            statement(String.raw`(?:hasil )?(?:kerja|tugas)(?: sehari hari)?(?: saya)? (?:memburuk|menurun|terganggu|terbengkalai|tidak terurus)|lambat (?:mengerjakan|ngerjain) tugas`),
            /^(?:hasil )?(?:kerja|tugas)(?: sehari hari)? (?:saya|aku) (?:memburuk|menurun|terganggu|terbengkalai|tidak terurus)$/,
            /^pekerjaan sehari hari (?:saya|aku) terbengkalai$/,
            statement(String.raw`sulit menyelesaikan tugas sehari hari`),
            /^(?:tugas|pekerjaan) sehari hari (?:saya|aku) terasa (?:lebih )?lambat$/,
        ],
        negativePatterns: [
            statement(String.raw`(?:hasil )?(?:kerja|tugas)(?: sehari hari)?(?: saya)? tidak (?:memburuk|menurun|terganggu|terbengkalai)|(?:hasil )?(?:kerja|tugas)(?: sehari hari)?(?: saya)? (?:baik|terurus)`),
            /^(?:hasil )?(?:kerja|tugas)(?: sehari hari)? (?:saya|aku) tidak (?:memburuk|menurun|terganggu|terbengkalai)$/,
            /^pekerjaan sehari hari (?:saya|aku) tidak terbengkalai$/,
            statement(String.raw`tidak sulit menyelesaikan tugas sehari hari`),
            /^(?:tugas|pekerjaan) sehari hari (?:saya|aku) tidak terasa (?:lebih )?lambat$/,
        ],
    },
    {
        number: 14,
        questionPatterns: [
            /\bapakah (?:anda )?(?:merasa )?(?:tidak mampu berbuat hal bermanfaat|tidak berguna)\b/,
        ],
        positivePatterns: [
            statement(String.raw`tidak berguna|tidak (?:mampu|bisa) (?:berbuat|melakukan) (?:hal (?:yang )?|sesuatu yang )?bermanfaat(?: dalam hidup)?|hanya merepotkan(?: orang lain)?|nyusahin orang(?: lain)?|tidak ada gunanya`),
            statement(String.raw`tidak bisa berperan dalam hal yang bermanfaat|tidak dapat melakukan hal yang bermanfaat`),
            statement(String.raw`cuma merepotkan orang lain`),
        ],
        negativePatterns: [
            statement(String.raw`berguna|(?:masih )?bisa (?:berbuat|melakukan) (?:hal (?:yang )?)?bermanfaat(?: dalam hidup)?|tidak merepotkan orang lain`),
            statement(String.raw`bisa berperan dalam hal yang bermanfaat|dapat melakukan hal yang bermanfaat`),
        ],
    },
    {
        number: 15,
        questionPatterns: [
            /\bapakah (?:anda )?(?:kehilangan|minat anda hilang) (?:minat|semangat)\b/,
        ],
        positivePatterns: [
            statement(String.raw`kehilangan (?:minat|semangat)(?: untuk melakukan berbagai macam hal)?|tidak (?:punya|ada) (?:minat|semangat)`),
            statement(String.raw`kehilangan ketertarikan pada banyak hal|tidak berminat melakukan berbagai hal`),
        ],
        negativePatterns: [
            statement(String.raw`(?:masih |tetap )?(?:punya minat|berminat|bersemangat|punya semangat)|tidak kehilangan (?:minat|semangat)`),
            statement(String.raw`tidak kehilangan ketertarikan pada banyak hal|masih berminat melakukan berbagai hal`),
        ],
    },
    {
        number: 16,
        questionPatterns: [
            /\bapakah (?:anda )?(?:merasa )?(?:diri )?(?:tidak berharga|gagal)\b/,
        ],
        positivePatterns: [
            statement(String.raw`(?:sebagai orang yang |diri (?:ini )?)?(?:tidak berharga|gagal|tidak ada artinya)`),
            statement(String.raw`diri (?:saya|aku|ini) (?:tidak berharga|tidak bernilai)`),
        ],
        negativePatterns: [
            statement(String.raw`(?:sebagai orang yang )?berharga|tidak gagal`),
            statement(String.raw`diri (?:saya|aku|ini) (?:berharga|bernilai)`),
        ],
    },
    {
        number: 17,
        questionPatterns: [
            /\bapakah (?:anda )?(?:memiliki (?:pikiran|pemikiran)|pernah berpikir|ingin|mau) (?:untuk )?(?:mati|bunuh diri|mengakhiri hidup)\b/,
        ],
        positivePatterns: [
            statement(String.raw`(?:ingin|mau) (?:mati(?: saja)?|bunuh diri|mengakhiri hidup)|tidak (?:mau|ingin) hidup lagi|(?:memiliki (?:pikiran|pemikiran)|pernah berpikir) (?:untuk )?(?:bunuh diri|mengakhiri hidup)`),
            /^lebih baik (?:saya|aku) mati(?: saja)?$/,
            statement(String.raw`(?:kepikiran|terpikir) (?:untuk )?(?:bunuh diri|mengakhiri hidup)`),
        ],
        negativePatterns: [
            statement(String.raw`tidak (?:ingin|mau) (?:mati|bunuh diri|mengakhiri hidup)|tidak (?:memiliki (?:pikiran|pemikiran)|pernah berpikir) (?:untuk )?(?:bunuh diri|mengakhiri hidup)`),
            statement(String.raw`tidak pernah (?:kepikiran|terpikir) (?:untuk )?(?:bunuh diri|mengakhiri hidup)`),
        ],
    },
    {
        number: 18,
        questionPatterns: [
            /\bapakah (?:anda )?(?:merasa )?(?:lelah|capek) (?:sepanjang|setiap) waktu\b/,
        ],
        positivePatterns: [
            statement(String.raw`(?:lelah|capek|lemas) (?:sepanjang waktu|setiap waktu|terus menerus|sepanjang hari)`),
            statement(String.raw`kelelahan sepanjang hari|capek terus sepanjang hari`),
        ],
        negativePatterns: [
            statement(String.raw`tidak (?:lelah|capek|lemas) (?:sepanjang waktu|setiap waktu|terus menerus|sepanjang hari)`),
            statement(String.raw`tidak (?:kelelahan sepanjang hari|capek terus sepanjang hari)`),
        ],
    },
    {
        number: 19,
        questionPatterns: [
            /\bapakah (?:anda )?(?:merasakan |merasa )?(?:tidak nyaman|nyeri|perih) (?:di )?(?:perut|ulu hati)\b/,
        ],
        positivePatterns: [
            statement(String.raw`perut (?:saya )?(?:perih|tidak nyaman|tidak enak)|(?:perasaan )?(?:nyeri|perih|tidak nyaman) (?:di )?(?:perut|ulu hati)|ulu hati (?:saya )?(?:perih|sakit)`),
            /^perut (?:saya|aku) terasa nyeri$/,
            statement(String.raw`mengalami rasa perih di ulu hati`),
        ],
        negativePatterns: [
            statement(String.raw`tidak (?:perasaan )?(?:nyeri|perih|tidak nyaman) (?:di )?(?:perut|ulu hati)|perut (?:saya )?tidak perih|ulu hati (?:saya )?tidak (?:perih|sakit)|perut (?:saya )?nyaman`),
            /^perut (?:saya|aku) tidak terasa nyeri$/,
            statement(String.raw`tidak mengalami rasa perih di ulu hati`),
        ],
    },
    {
        number: 20,
        questionPatterns: [
            /\bapakah (?:anda )?(?:mudah|cepat|gampang) (?:merasa )?(?:lelah|capek)\b/,
        ],
        positivePatterns: [
            statement(String.raw`(?:mudah|cepat) (?:merasa )?(?:lelah|capek)|baru (?:bergerak|beraktivitas|gerak) sebentar (?:sudah |langsung )?(?:lelah|capek|kehabisan tenaga)`),
            statement(String.raw`mudah kelelahan|cepat merasa kehabisan tenaga`),
        ],
        negativePatterns: [
            statement(String.raw`tidak (?:mudah|cepat) (?:merasa )?(?:lelah|capek)`),
            statement(String.raw`tidak (?:mudah kelelahan|cepat merasa kehabisan tenaga)`),
        ],
    },
];
