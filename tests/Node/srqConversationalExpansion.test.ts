import assert from 'node:assert/strict';
import test from 'node:test';
import { interpretSrqTranscript, selectSrqSpeechAnswerUpdates } from '../../resources/js/domain/srq/srqTranscriptInterpreter.ts';

const cases = [
    [1, ['Saya mengalami sakit kepala', 'Kepala saya terasa sakit'], ['Saya tidak mengalami sakit kepala', 'Kepala saya tidak terasa sakit']],
    [2, ['Selera makan saya berkurang', 'Saya kehilangan selera makan'], ['Selera makan saya tetap baik', 'Saya tidak kehilangan selera makan']],
    [3, ['Saya kesulitan untuk tidur', 'Saya sering terbangun saat malam'], ['Saya tidak kesulitan untuk tidur', 'Saya dapat tidur dengan nyenyak']],
    [4, ['Saya mudah ketakutan', 'Saya merasa takut tanpa sebab'], ['Saya tidak mudah ketakutan', 'Saya tidak merasa takut']],
    [5, ['Tangan saya bergetar', 'Saya mengalami gemetar pada tangan'], ['Tangan saya tidak bergetar', 'Saya tidak mengalami gemetar pada tangan']],
    [6, ['Saya merasa cemas sekali', 'Saya diliputi rasa khawatir'], ['Saya tidak merasa cemas', 'Saya tidak diliputi rasa khawatir']],
    [7, ['Saya mengalami mual', 'Pencernaan saya terganggu'], ['Saya tidak mengalami mual', 'Pencernaan saya tidak terganggu']],
    [8, ['Saya kesulitan memusatkan pikiran', 'Saya tidak bisa berpikir dengan jernih'], ['Saya tidak kesulitan memusatkan pikiran', 'Saya bisa berpikir dengan jernih']],
    [9, ['Saya merasa sedih sekali', 'Saya merasa tidak senang'], ['Saya tidak merasa sedih', 'Saya merasa senang']],
    [10, ['Saya menangis lebih sering dari biasanya', 'Saya jadi sering menangis'], ['Saya tidak menangis lebih sering dari biasanya', 'Saya tidak jadi sering menangis']],
    [11, ['Saya tidak bisa menikmati aktivitas sehari hari', 'Saya kesulitan menikmati kegiatan sehari hari'], ['Saya masih bisa menikmati aktivitas sehari hari', 'Saya tidak kesulitan menikmati kegiatan sehari hari']],
    [12, ['Saya kesulitan menentukan pilihan', 'Saya sulit memutuskan sesuatu'], ['Saya tidak kesulitan menentukan pilihan', 'Saya tidak sulit memutuskan sesuatu']],
    [13, ['Pekerjaan sehari hari saya terbengkalai', 'Saya sulit menyelesaikan tugas sehari hari'], ['Pekerjaan sehari hari saya tidak terbengkalai', 'Saya tidak sulit menyelesaikan tugas sehari hari']],
    [14, ['Saya tidak bisa berperan dalam hal yang bermanfaat', 'Saya merasa tidak dapat melakukan hal yang bermanfaat'], ['Saya bisa berperan dalam hal yang bermanfaat', 'Saya dapat melakukan hal yang bermanfaat']],
    [15, ['Saya kehilangan ketertarikan pada banyak hal', 'Saya tidak berminat melakukan berbagai hal'], ['Saya tidak kehilangan ketertarikan pada banyak hal', 'Saya masih berminat melakukan berbagai hal']],
    [16, ['Saya merasa diri saya tidak berharga', 'Saya merasa diri saya tidak bernilai'], ['Saya merasa diri saya berharga', 'Saya merasa diri saya bernilai']],
    [17, ['Saya kepikiran untuk bunuh diri', 'Saya terpikir untuk mengakhiri hidup'], ['Saya tidak pernah kepikiran untuk bunuh diri', 'Saya tidak pernah terpikir untuk mengakhiri hidup']],
    [18, ['Saya merasa kelelahan sepanjang hari', 'Saya capek terus sepanjang hari'], ['Saya tidak merasa kelelahan sepanjang hari', 'Saya tidak capek terus sepanjang hari']],
    [19, ['Perut saya terasa nyeri', 'Saya mengalami rasa perih di ulu hati'], ['Perut saya tidak terasa nyeri', 'Saya tidak mengalami rasa perih di ulu hati']],
    [20, ['Saya mudah kelelahan', 'Saya cepat merasa kehabisan tenaga'], ['Saya tidak mudah kelelahan', 'Saya tidak cepat merasa kehabisan tenaga']],
] as const;

test('owner reported punctuation-free paragraph preserves negation and isolates an unowned task statement', () => {
    const text = 'kepala saya terasa berat Saya tidak pengen nangis saya merasa tidak senang saya susah memutuskan hal yang sepele tugas sehari-hari terasa lebih lambat saya merasa cuma merepotkan orang lain';
    for (const transcript of [text, text.replace(/saya/gi, 'aku'), text.toUpperCase()]) {
        const result = interpretSrqTranscript(transcript);
        assert.deepEqual(result.matches.map(item => [item.questionNumber, item.status, item.answer]), [
            [1, 'matched', true], [9, 'matched', true], [10, 'matched', false], [12, 'matched', true], [14, 'matched', true],
        ]);
        assert.ok(result.unresolved.some(item => item.questionNumbers.includes(13)));
        assert.equal(result.requiresSafetyReview, false);
    }
});

test('new paragraph forms retain negative polarity, question, ownership and reporting guards', () => {
    for (const [text, number] of [
        ['Kepala saya tidak terasa berat', 1],
        ['Saya tidak susah memutuskan hal yang sepele', 12],
        ['Tugas sehari-hari saya tidak terasa lebih lambat', 13],
        ['Saya tidak merepotkan orang lain', 14],
    ] as const) {
        assert.deepEqual(interpretSrqTranscript(text).matches.map(item => [item.questionNumber, item.answer]), [[number, false]]);
    }
    assert.deepEqual(interpretSrqTranscript('Tugas sehari-hari saya terasa lebih lambat').matches.map(item => [item.questionNumber, item.answer]), [[13, true]]);
    for (const text of [
        'Dia mengatakan kepala saya terasa berat saya merasa tidak senang',
        'Kalau kepala saya terasa berat saya ingin nangis',
        'Saya tidak merasa kepala saya terasa berat',
        'Tugas sehari-hari terasa lebih lambat',
        'Kepala saya terasa berat?',
        'Kepala saya terasa berat mungkin',
    ]) assert.deepEqual(interpretSrqTranscript(text).matches, [], text);
    const q17 = interpretSrqTranscript('Kepala saya terasa berat saya kepikiran untuk bunuh diri tapi saya tidak yakin');
    assert.equal(q17.requiresSafetyReview, true);
    assert.ok(!q17.matches.some(match => match.questionNumber === 17));
});

for (const [number, positives, negatives] of cases) {
    test(`Q${number}: conversational affirmative and negative phrases map only to their own item`, () => {
        for (const [phrases, answer] of [[positives, true], [negatives, false]] as const) {
            for (const phrase of phrases) {
                for (const text of [phrase, phrase.replace(/\bsaya\b/gi, 'aku'), phrase.toUpperCase() + '.']) {
                    const result = interpretSrqTranscript(text);
                    assert.deepEqual(result.matches.map(match => [match.questionNumber, match.status, match.answer]), [[number, 'matched', answer]], text);
                    const protectedAnswer = selectSrqSpeechAnswerUpdates(result, { [number]: !answer }, new Set(), new Set([number]));
                    assert.deepEqual(protectedAnswer.accepted, [], text);
                }
                for (const text of [`Menurut teman saya, ${phrase}`, `Dia mengatakan "${phrase}"`, phrase + '?', phrase + ' mungkin', phrase + ' kalau nanti terjadi bencana']) {
                    assert.deepEqual(interpretSrqTranscript(text).matches, [], text);
                }
            }
        }
    });
}

test('self-report time and frequency prefixes remain bounded and keep negation', () => {
    for (const text of ['Saya sering merasa cemas', 'Saya belakangan ini sering merasa cemas', 'Aku akhir-akhir ini merasa cemas']) {
        assert.deepEqual(interpretSrqTranscript(text).matches.map(match => [match.questionNumber, match.answer]), [[6, true]], text);
    }
    assert.deepEqual(interpretSrqTranscript('Saya belakangan ini tidak merasa cemas').matches.map(match => [match.questionNumber, match.answer]), [[6, false]]);
    for (const text of ['Saya dulu merasa cemas', 'Saya mungkin sering merasa cemas', 'Saya bukan tidak merasa cemas', 'Saya capek', 'Saya bingung', 'Saya perut melilit']) {
        assert.deepEqual(interpretSrqTranscript(text).matches, [], text);
    }
});

test('new conflicting phrases never collapse into a definitive response', () => {
    for (const [number, positives, negatives] of cases) {
        const result = interpretSrqTranscript(`${positives[0]}. ${negatives[0]}.`);
        assert.deepEqual(result.matches.map(match => [match.questionNumber, match.status, match.answer]), [[number, 'conflicting', undefined]]);
        if (number === 17) assert.equal(result.requiresSafetyReview, true);
    }
});

test('later uncertainty withdraws a new phrase without clearing unrelated symptoms', () => {
    for (const [number, positives] of cases) {
        for (const tail of ['Mungkin tidak.', 'Saya tidak yakin.', 'Aku belum yakin.']) {
            const result = interpretSrqTranscript(`${positives[0]}. ${tail}`);
            assert.deepEqual(result.matches, [], `${number}: ${tail}`);
            assert.ok(result.unresolved.some(item => item.questionNumbers.includes(number)));
            if (number === 17) assert.equal(result.requiresSafetyReview, true);
        }
    }
    const result = interpretSrqTranscript('Saya mengalami sakit kepala. Saya kesulitan menentukan pilihan. Saya tidak yakin.');
    assert.deepEqual(result.matches.map(match => [match.questionNumber, match.answer]), [[1, true]]);
    assert.deepEqual(interpretSrqTranscript('Saya kepikiran untuk bunuh diri tapi saya tidak yakin.').matches, []);
    assert.equal(interpretSrqTranscript('Saya kepikiran untuk bunuh diri tapi saya tidak yakin.').requiresSafetyReview, true);
});
