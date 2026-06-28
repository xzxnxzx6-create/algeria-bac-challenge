import { useState, useEffect, useCallback } from 'react';
import { BRANCHES, EXPECTED, shuffle, Question, Subject } from './data/questions';
import './App.css';

type Screen = 'home' | 'subject-select' | 'quiz' | 'compete' | 'live-compete' | 'results' | 'expected';

interface Player {
  name: string;
  score: number;
  correct: number;
}

interface State {
  branch: string;
  currentSubject: Subject | null;
  questions: Question[];
  currentQ: number;
  answers: Record<number, number>;
  timeLeft: number;
  players: Player[];
  currentPlayer: number;
  competeQuestions: Question[];
  competeQ: number;
  competeAnswers: Record<number, number>[];
  competeTime: number;
}

const formatTime = (secs: number): string => {
  const h = String(Math.floor(secs / 3600)).padStart(2, '0');
  const m = String(Math.floor((secs % 3600) / 60)).padStart(2, '0');
  const s = String(secs % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
};

const LETTERS = ['أ', 'ب', 'ج', 'د'];

export default function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const [toast, setToast] = useState<string | null>(null);
  const [competeTimeMins, setCompeteTimeMins] = useState(120);

  const [state, setState] = useState<State>({
    branch: 'sci',
    currentSubject: null,
    questions: [],
    currentQ: 0,
    answers: {},
    timeLeft: 7200,
    players: [
      { name: 'أحمد', score: 0, correct: 0 },
      { name: 'يوسف', score: 0, correct: 0 },
      { name: 'خالد', score: 0, correct: 0 },
    ],
    currentPlayer: 0,
    competeQuestions: [],
    competeQ: 0,
    competeAnswers: [{}, {}, {}],
    competeTime: 7200,
  });

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  }, []);

  // Timer for solo quiz
  useEffect(() => {
    if (screen !== 'quiz') return;
    const timer = setInterval(() => {
      setState(s => {
        const newTime = s.timeLeft - 1;
        if (newTime <= 0) {
          clearInterval(timer);
          const correct = Object.keys(s.answers).filter(k => s.answers[Number(k)] === s.questions[Number(k)].ans).length;
          setTimeout(() => {
            showToast(`انتهى الاختبار! ${correct}/${s.questions.length} إجابة صحيحة`);
            setScreen('subject-select');
          }, 500);
          return s;
        }
        return { ...s, timeLeft: newTime };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [screen, showToast]);

  // Timer for compete
  useEffect(() => {
    if (screen !== 'live-compete') return;
    const timer = setInterval(() => {
      setState(s => {
        const newTime = s.competeTime - 1;
        if (newTime <= 0) {
          clearInterval(timer);
          setScreen('results');
          return s;
        }
        return { ...s, competeTime: newTime };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [screen]);

  const selectBranch = (branch: string) => {
    setState(s => ({ ...s, branch }));
  };

  const goToSubjectSelect = () => {
    setScreen('subject-select');
  };

  const startQuiz = (subjectId: string) => {
    const b = BRANCHES[state.branch];
    const subj = b.subjects.find(s => s.id === subjectId);
    if (!subj) return;
    const shuffled = shuffle(subj.questions);
    setState(s => ({
      ...s,
      currentSubject: subj,
      questions: shuffled,
      currentQ: 0,
      answers: {},
      timeLeft: 7200,
    }));
    setScreen('quiz');
  };

  const answerQ = (idx: number) => {
    const q = state.questions[state.currentQ];
    setState(s => ({ ...s, answers: { ...s.answers, [s.currentQ]: idx } }));
    if (idx === q.ans) {
      showToast('✅ إجابة صحيحة!');
    } else {
      showToast('❌ إجابة خاطئة');
    }
  };

  const nextQuestion = () => {
    if (state.currentQ === state.questions.length - 1) {
      const correct = Object.keys(state.answers).filter(k => state.answers[Number(k)] === state.questions[Number(k)].ans).length;
      showToast(`انتهى الاختبار! ${correct}/${state.questions.length} إجابة صحيحة`);
      setTimeout(() => setScreen('subject-select'), 1500);
    } else {
      setState(s => ({ ...s, currentQ: s.currentQ + 1 }));
    }
  };

  const prevQuestion = () => {
    if (state.currentQ > 0) {
      setState(s => ({ ...s, currentQ: s.currentQ - 1 }));
    }
  };

  const startCompete = () => {
    const b = BRANCHES[state.branch] || BRANCHES.sci;
    let allQ: Question[] = [];
    b.subjects.forEach(s => { allQ = allQ.concat(s.questions); });
    const competeQs = shuffle(allQ).slice(0, 30);

    setState(s => ({
      ...s,
      players: s.players.map(p => ({ ...p, score: 0, correct: 0 })),
      currentPlayer: 0,
      competeAnswers: [{}, {}, {}],
      competeTime: competeTimeMins * 60,
      competeQ: 0,
      competeQuestions: competeQs,
    }));
    setScreen('live-compete');
  };

  const answerCompete = (idx: number) => {
    const q = state.competeQuestions[state.competeQ];
    const p = state.currentPlayer;

    setState(s => {
      const newAnswers = [...s.competeAnswers];
      newAnswers[p] = { ...newAnswers[p], [s.competeQ]: idx };
      const newPlayers = [...s.players];
      if (idx === q.ans) {
        newPlayers[p] = { ...newPlayers[p], score: newPlayers[p].score + 10, correct: newPlayers[p].correct + 1 };
      }
      return { ...s, competeAnswers: newAnswers, players: newPlayers };
    });

    if (idx === q.ans) {
      showToast(`✅ +10 نقاط لـ ${state.players[p].name}!`);
    } else {
      showToast('❌ إجابة خاطئة');
    }

    setTimeout(() => {
      setState(s => ({ ...s, currentPlayer: (s.currentPlayer + 1) % 3 }));
    }, 1500);
  };

  const nextCompeteQ = () => {
    if (state.competeQ < state.competeQuestions.length - 1) {
      setState(s => ({ ...s, competeQ: s.competeQ + 1 }));
    } else {
      setScreen('results');
    }
  };

  const prevCompeteQ = () => {
    if (state.competeQ > 0) {
      setState(s => ({ ...s, competeQ: s.competeQ - 1 }));
    }
  };

  const goToExpected = () => {
    setScreen('expected');
  };

  const renderHome = () => (
    <div className="screen active" id="home">
      <div className="home-header">
        <div className="flag-bar">
          <span className="g"></span><span className="g"></span>
          <span className="w"></span><span className="w"></span>
          <span className="r"></span>
        </div>
        <div className="app-logo">🎓</div>
        <div className="app-title">بكالوريا الجزائر</div>
        <div className="app-subtitle">منصة التحضير والمنافسة • BAC 2026</div>
      </div>

      <div className="home-content">
        <div className="section-label">اختر شعبتك</div>
        <div className="branches-grid">
          {Object.entries(BRANCHES).map(([key, b]) => (
            <div
              key={key}
              className={`branch-card ${key} ${state.branch === key ? 'selected' : ''}`}
              onClick={() => selectBranch(key)}
            >
              <span className="selected-badge">✓ محدد</span>
              <span className="branch-icon">{b.icon}</span>
              <div className="branch-name">{b.name}</div>
            </div>
          ))}
        </div>

        <div className="section-label">اختر وضع اللعب</div>
        <div className="modes-section">
          <button className="mode-btn primary" onClick={goToSubjectSelect}>
            <span className="mode-icon">📚</span>
            <div className="mode-info">
              <span className="mode-title">اختبار فردي</span>
              <span className="mode-desc">اختر مادة وابدأ التدريب بمفردك</span>
            </div>
          </button>
          <button className="mode-btn secondary" onClick={() => setScreen('compete')}>
            <span className="mode-icon">⚔️</span>
            <div className="mode-info">
              <span className="mode-title">منافسة 3 لاعبين</span>
              <span className="mode-desc">تنافس مع أصدقائك في نفس الوقت</span>
            </div>
          </button>
          <button className="mode-btn gold" onClick={goToExpected}>
            <span className="mode-icon">🎯</span>
            <div className="mode-info">
              <span className="mode-title">الأسئلة المتوقعة</span>
              <span className="mode-desc">توقعات BAC 2026 بالاحتمالات</span>
            </div>
          </button>
        </div>

        <div className="stats-bar">
          <div className="stat-box">
            <div className="stat-num">500+</div>
            <div className="stat-lbl">سؤال</div>
          </div>
          <div className="stat-box">
            <div className="stat-num">4</div>
            <div className="stat-lbl">شعب</div>
          </div>
          <div className="stat-box">
            <div className="stat-num">2026</div>
            <div className="stat-lbl">دورة</div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderSubjectSelect = () => {
    const b = BRANCHES[state.branch];
    return (
      <div className="screen active" id="subject-select">
        <div className="screen-header">
          <button className="back-btn" onClick={() => setScreen('home')}>←</button>
          <div>
            <div className="screen-title">{b.name}</div>
            <div className="screen-sub">اختر المادة للتدريب</div>
          </div>
        </div>
        <div className="subjects-list">
          {b.subjects.map(s => (
            <div key={s.id} className="subject-item" onClick={() => startQuiz(s.id)}>
              <div className="subject-icon-wrap" style={{ background: s.bg }}>
                <span>{s.icon}</span>
              </div>
              <div className="subject-info">
                <div className="subject-name">{s.name}</div>
                <div className="subject-meta">{s.questions.length} سؤال • باك 2024-2026</div>
              </div>
              <span className="coef-badge">م {s.coef}</span>
              <span className="subject-arrow">›</span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderQuiz = () => {
    const q = state.questions[state.currentQ];
    const total = state.questions.length;
    const answered = state.answers[state.currentQ];

    return (
      <div className="screen active" id="quiz-screen">
        <div className="quiz-header">
          <div className="quiz-top">
            <button className="back-btn" onClick={() => setScreen('subject-select')}>←</button>
            <div>
              <div className="quiz-subject">{state.currentSubject?.name}</div>
              <div className="quiz-counter">السؤال {state.currentQ + 1} من {total}</div>
            </div>
            <div className={`timer-display ${state.timeLeft < 300 ? 'danger' : ''}`}>
              {formatTime(state.timeLeft)}
            </div>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${((state.currentQ + 1) / total) * 100}%` }}></div>
          </div>
        </div>
        <div className="quiz-body">
          <div className="question-card">
            <div className="question-label">السؤال {state.currentQ + 1}</div>
            <div className="question-text">{q.q}</div>
            {q.formula && <div className="math-formula">{q.formula}</div>}
          </div>
          <div className="options-list">
            {q.opts.map((opt, i) => (
              <button
                key={i}
                className={`option-btn ${answered !== undefined ? (i === q.ans ? 'correct' : (i === answered ? 'wrong' : '')) : ''}`}
                onClick={() => answered === undefined && answerQ(i)}
                disabled={answered !== undefined}
              >
                <span className="option-letter">{LETTERS[i]}</span>
                {opt}
              </button>
            ))}
          </div>
          {answered !== undefined && (
            <div className="explanation-box show">
              <div className="explanation-title">📚 الشرح:</div>
              {q.exp}
            </div>
          )}
        </div>
        <div className="nav-btns">
          <button className="nav-btn prev" onClick={prevQuestion}>◀ السابق</button>
          <button className="nav-btn next" onClick={nextQuestion}>
            {state.currentQ === total - 1 ? 'إنهاء ✓' : 'التالي ▶'}
          </button>
        </div>
      </div>
    );
  };

  const renderCompete = () => (
    <div className="screen active" id="compete-screen">
      <div className="compete-header">
        <button className="back-btn" onClick={() => setScreen('home')}>←</button>
        <div className="compete-icon">⚔️</div>
        <div className="compete-title">وضع المنافسة</div>
        <div className="compete-sub">3 لاعبين • في نفس الجهاز</div>
      </div>
      <div className="players-setup">
        <div className="time-setting">
          <div className="time-setting-label">⏱ مدة الاختبار</div>
          <div className="time-options">
            {[30, 120, 180].map(mins => (
              <div
                key={mins}
                className={`time-opt ${competeTimeMins === mins ? 'selected' : ''}`}
                onClick={() => setCompeteTimeMins(mins)}
              >
                <div className="t-num">{mins === 30 ? 30 : mins / 60}</div>
                <div className="t-lbl">{mins === 30 ? 'دقيقة' : 'ساعة'}</div>
              </div>
            ))}
          </div>
        </div>

        {state.players.map((p, i) => (
          <div key={i} className={`player-input-card p${i + 1}`}>
            <div className="player-header">
              <div className="player-avatar">{['🥇', '🥈', '🥉'][i]}</div>
              <div>
                <div style={{ fontWeight: 800 }}>اللاعب {['الأول', 'الثاني', 'الثالث'][i]}</div>
                <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)' }}>Player {i + 1}</div>
              </div>
            </div>
            <input
              className="player-name-input"
              placeholder={`أدخل اسم اللاعب ${['الأول', 'الثاني', 'الثالث'][i]}`}
              value={p.name}
              onChange={e => setState(s => {
                const newPlayers = [...s.players];
                newPlayers[i] = { ...newPlayers[i], name: e.target.value };
                return { ...s, players: newPlayers };
              })}
            />
          </div>
        ))}

        <button className="start-compete-btn" onClick={startCompete}>🚀 ابدأ المنافسة</button>
      </div>
    </div>
  );

  const renderLiveCompete = () => {
    const q = state.competeQuestions[state.competeQ];
    const p = state.currentPlayer;
    const answered = state.competeAnswers[p][state.competeQ];

    return (
      <div className="screen active" id="live-compete">
        <div className="live-header">
          <div className={`live-timer ${state.competeTime < 300 ? 'danger' : ''}`}>
            {formatTime(state.competeTime)}
          </div>
          <div className="live-timer-label">الوقت المتبقي</div>
        </div>
        <div className="scoreboard">
          {state.players.map((pl, i) => (
            <div key={i} className={`score-card s${i + 1} ${i === p ? 'active-player' : ''}`}>
              <div className="score-name">{pl.name}</div>
              <div className="score-pts">{pl.score}</div>
              <div className="score-correct">{pl.correct} ✓</div>
            </div>
          ))}
        </div>
        <div className="turn-indicator">
          دور اللاعب: <span className="current-player-name">{state.players[p].name}</span> — السؤال {state.competeQ + 1}
        </div>
        <div className="live-quiz-body">
          <div className="question-card">
            <div className="question-label">سؤال {state.competeQ + 1} من {state.competeQuestions.length}</div>
            <div className="question-text">{q.q}</div>
            {q.formula && <div className="math-formula">{q.formula}</div>}
          </div>
          <div className="options-list">
            {q.opts.map((opt, i) => (
              <button
                key={i}
                className={`option-btn ${answered !== undefined ? (i === q.ans ? 'correct' : (i === answered ? 'wrong' : '')) : ''}`}
                onClick={() => answered === undefined && answerCompete(i)}
                disabled={answered !== undefined}
              >
                <span className="option-letter">{LETTERS[i]}</span>
                {opt}
              </button>
            ))}
          </div>
          {answered !== undefined && (
            <div className="explanation-box show">
              <div className="explanation-title">📚 الشرح:</div>
              {q.exp}
            </div>
          )}
        </div>
        <div className="nav-btns">
          <button className="nav-btn prev" onClick={prevCompeteQ}>◀ السابق</button>
          <button className="nav-btn next" onClick={nextCompeteQ}>التالي ▶</button>
        </div>
      </div>
    );
  };

  const renderResults = () => {
    const sorted = [...state.players].sort((a, b) => b.score - a.score);
    const medals = ['🥇', '🥈', '🥉'];
    const podiumOrder = [sorted[1], sorted[0], sorted[2]];
    const podiumClasses = ['p2-pod', 'p1-pod', 'p3-pod'];

    return (
      <div className="screen active" id="results-screen">
        <div className="results-content">
          <div className="trophy-area">
            <div className="trophy-icon">🏆</div>
            <div className="results-title">انتهت المنافسة!</div>
            <div className="results-sub">نتائج الاختبار</div>
          </div>
          <div className="podium">
            {podiumOrder.map((pl, i) => (
              <div key={i} className={`podium-item ${podiumClasses[i]}`}>
                <div className="podium-rank">{i === 1 ? '🥇' : (i === 0 ? '🥈' : '🥉')}</div>
                <div className="podium-name">{pl.name}</div>
                <div className="podium-score">{pl.score}</div>
              </div>
            ))}
          </div>
          <div className="score-details">
            {sorted.map((pl, i) => (
              <div key={i} className="score-detail-item">
                <div className="player-result-name">{medals[i]} {pl.name}</div>
                <div className="player-result-stats">
                  <div className="pts">{pl.score} نقطة</div>
                  <div className="acc">{pl.correct} إجابة صحيحة</div>
                </div>
              </div>
            ))}
          </div>
          <div className="result-btns">
            <button className="result-btn primary" onClick={() => setScreen('compete')}>🔄 جولة جديدة</button>
            <button className="result-btn secondary" onClick={() => setScreen('home')}>🏠 الرئيسية</button>
          </div>
        </div>
      </div>
    );
  };

  const renderExpected = () => {
    const items = EXPECTED[state.branch] || EXPECTED.sci;
    const b = BRANCHES[state.branch];

    return (
      <div className="screen active" id="expected-screen">
        <div className="expected-header screen-header">
          <button className="back-btn" onClick={() => setScreen('home')}>←</button>
          <div>
            <div className="screen-title">الأسئلة المتوقعة 2026</div>
            <div className="screen-sub">توقعات بالاحتمالات • <span>{b.name}</span></div>
          </div>
        </div>
        <div className="expected-list">
          {items.map((item, i) => (
            <div key={i} className="expected-card">
              <div className="expected-card-header">
                <div className="expected-subject">{item.subj}</div>
                <span className={`prob-badge ${item.prob === 'high' ? 'prob-high' : item.prob === 'med' ? 'prob-med' : 'prob-low'}`}>
                  {item.prob === 'high' ? 'احتمال عالٍ جداً' : item.prob === 'med' ? 'احتمال متوسط' : 'محتمل'}
                </span>
              </div>
              <div className="expected-topic">📌 {item.topic}</div>
              <div className="stars">{item.stars}</div>
              <div className="expected-year">📅 {item.year}</div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <>
      {screen === 'home' && renderHome()}
      {screen === 'subject-select' && renderSubjectSelect()}
      {screen === 'quiz' && renderQuiz()}
      {screen === 'compete' && renderCompete()}
      {screen === 'live-compete' && renderLiveCompete()}
      {screen === 'results' && renderResults()}
      {screen === 'expected' && renderExpected()}

      {toast && <div className="toast show">{toast}</div>}
    </>
  );
}
