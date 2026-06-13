import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock3,
  Eye,
  Flag,
  Gauge,
  LogOut,
  Play,
  RefreshCw,
  Settings,
  ShieldCheck,
  UserRound,
  X,
  XCircle,
} from 'lucide-react';
import { api, getStoredServer, setStoredServer } from './lib/api';
import {
  CATEGORY_CONFIG,
  CATEGORY_ORDER,
  TEST_DURATION_SECONDS,
  formatDuration,
  normalizeQuestion,
  scoreQuestions,
  shuffle,
  toDateString,
  toTimeString,
} from './lib/exam';

const SESSION_KEY = 'smartdriveClientSession';
const DRAFT_KEY = 'smartdriveClientDraft';

function loadJSON(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function saveJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function getOption(question, index) {
  return question[`option${index}`] || '';
}

function getAnsweredCount(questions) {
  return questions.filter((question) => question.selectedAnswer).length;
}

function buildDeviceId() {
  const existing = localStorage.getItem('smartdriveClientDeviceId');
  if (existing) return existing;
  const created = `client-web-${crypto.randomUUID ? crypto.randomUUID() : Date.now()}`;
  localStorage.setItem('smartdriveClientDeviceId', created);
  return created;
}

function App() {
  const [learner, setLearner] = useState(() => loadJSON(SESSION_KEY, null));
  const [view, setView] = useState(() => (loadJSON(SESSION_KEY, null) ? 'dashboard' : 'login'));
  const [draft, setDraft] = useState(() => loadJSON(DRAFT_KEY, null));
  const [questions, setQuestions] = useState(() => loadJSON(DRAFT_KEY, null)?.questions || []);
  const [currentIndex, setCurrentIndex] = useState(() => loadJSON(DRAFT_KEY, null)?.currentIndex || 0);
  const [startedAt, setStartedAt] = useState(() => loadJSON(DRAFT_KEY, null)?.startedAt || null);
  const [remainingSeconds, setRemainingSeconds] = useState(TEST_DURATION_SECONDS);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (view !== 'test' || !startedAt) return undefined;
    const tick = () => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      const nextRemaining = Math.max(0, TEST_DURATION_SECONDS - elapsed);
      setRemainingSeconds(nextRemaining);
      if (nextRemaining === 0) {
        submitTest({ automatic: true });
      }
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [startedAt, view]);

  useEffect(() => {
    if (view !== 'test' || !questions.length || !startedAt) return;
    const nextDraft = { questions, currentIndex, startedAt };
    setDraft(nextDraft);
    saveJSON(DRAFT_KEY, nextDraft);
  }, [questions, currentIndex, startedAt, view]);

  async function handleLogin(credentials) {
    const response = await api.login({
      ...credentials,
      deviceId: buildDeviceId(),
    });

    if (!response?.success || !response?.authenticated) {
      throw new Error(response?.message || 'Invalid username or password');
    }

    setLearner(response.data);
    saveJSON(SESSION_KEY, response.data);
    setView('dashboard');
  }

  function handleLogout() {
    localStorage.removeItem(SESSION_KEY);
    setLearner(null);
    setView('login');
  }

  async function startNewTest() {
    const sets = await Promise.all(
      CATEGORY_ORDER.map(async (category) => {
        const response = await api.getQuestions(category);
        const config = CATEGORY_CONFIG[category];
        const rows = Array.isArray(response.data) ? response.data : [];
        return shuffle(rows).slice(0, config.limit).map((question) => normalizeQuestion(question, category));
      }),
    );

    const examQuestions = shuffle(sets.flat());
    setQuestions(examQuestions);
    setCurrentIndex(0);
    setStartedAt(Date.now());
    setRemainingSeconds(TEST_DURATION_SECONDS);
    setResult(null);
    setView('test');
  }

  function resumeDraft() {
    if (!draft?.questions?.length) return;
    setQuestions(draft.questions);
    setCurrentIndex(draft.currentIndex || 0);
    setStartedAt(draft.startedAt);
    setView('test');
  }

  function updateQuestion(stableId, patch) {
    setQuestions((current) =>
      current.map((question) => (question.stableId === stableId ? { ...question, ...patch } : question)),
    );
  }

  async function submitTest({ automatic = false } = {}) {
    if (!questions.length || !learner) return;
    const scores = scoreQuestions(questions);
    const endDate = new Date();
    const startDate = startedAt ? new Date(startedAt) : endDate;
    const payload = {
      learner_id: learner.learner_id,
      module_name: 'Learners Licence Test',
      quiz_score: scores.totalCorrect,
      completion_status: scores.passed,
      timestamp: endDate.toISOString(),
      instructor_id: 1,
      session_date: toDateString(endDate),
      session_start_time: toTimeString(startDate),
      session_end_time: toTimeString(endDate),
      notes: automatic ? 'Submitted automatically when time expired' : 'Submitted from web client test',
      correct_control: scores.categories.control.correct,
      total_control: scores.categories.control.total,
      correct_rule: scores.categories.rule.correct,
      total_rule: scores.categories.rule.total,
      correct_sign: scores.categories.sign.correct,
      total_sign: scores.categories.sign.total,
    };

    let syncError = '';
    try {
      await api.saveProgress(payload);
      localStorage.removeItem(DRAFT_KEY);
      setDraft(null);
    } catch (error) {
      syncError = error.message;
    }

    setResult({
      ...scores,
      payload,
      questions,
      elapsedSeconds: Math.floor((endDate.getTime() - startDate.getTime()) / 1000),
      syncError,
    });
    setView('results');
  }

  if (view === 'login') {
    return <LoginScreen onLogin={handleLogin} />;
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-lockup">
          <div className="brand-mark">SD</div>
          <div>
            <div className="brand-name">SmartDrive</div>
            <div className="brand-subtitle">Client testing portal</div>
          </div>
        </div>
        <div className="topbar-actions">
          {learner && (
            <div className="learner-chip">
              <UserRound size={16} />
              <span>{learner.full_name || learner.username}</span>
            </div>
          )}
          <button className="icon-button" type="button" onClick={handleLogout} aria-label="Logout" title="Logout">
            <LogOut size={18} />
          </button>
        </div>
      </header>

      {view === 'dashboard' && (
        <Dashboard learner={learner} draft={draft} onStart={startNewTest} onResume={resumeDraft} />
      )}
      {view === 'test' && (
        <TestScreen
          questions={questions}
          currentIndex={currentIndex}
          remainingSeconds={remainingSeconds}
          onSelectIndex={setCurrentIndex}
          onPatchQuestion={updateQuestion}
          onSubmit={submitTest}
          learner={learner}
        />
      )}
      {view === 'results' && result && (
        <ResultsScreen
          result={result}
          onDashboard={() => setView('dashboard')}
          onReview={() => setView('review')}
          onRetest={startNewTest}
        />
      )}
      {view === 'review' && result && <ReviewScreen result={result} onBack={() => setView('results')} />}
    </div>
  );
}

function LoginScreen({ onLogin }) {
  const [form, setForm] = useState({ username: '', password: '', server: getStoredServer() });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      setStoredServer(form.server);
      await onLogin({ username: form.username, password: form.password });
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-panel">
        <div className="login-art">
          <div className="road-card">
            <div className="road-line" />
            <ShieldCheck size={54} />
            <h1>SmartDrive</h1>
            <p>Learners licence test station</p>
          </div>
        </div>
        <form className="login-form" onSubmit={submit}>
          <div>
            <p className="eyebrow">Client portal</p>
            <h2>Sign in to begin</h2>
          </div>

          <label>
            Username
            <input
              autoFocus
              value={form.username}
              onChange={(event) => setForm({ ...form, username: event.target.value })}
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
              required
            />
          </label>
          <details className="server-settings">
            <summary>
              <Settings size={16} />
              Server connection
            </summary>
            <label>
              Server IP or host
              <input
                placeholder="Leave blank for this server"
                value={form.server}
                onChange={(event) => setForm({ ...form, server: event.target.value })}
              />
            </label>
          </details>

          {error && (
            <div className="alert">
              <AlertCircle size={18} />
              {error}
            </div>
          )}

          <button className="primary-action" type="submit" disabled={busy}>
            {busy ? <RefreshCw className="spin" size={18} /> : <Play size={18} />}
            {busy ? 'Signing in' : 'Continue'}
          </button>
        </form>
      </section>
    </main>
  );
}

function Dashboard({ learner, draft, onStart, onResume }) {
  const [progress, setProgress] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(true);

  useEffect(() => {
    let alive = true;
    async function loadProgress() {
      if (!learner?.learner_id) return;
      setLoadingProgress(true);
      try {
        const response = await api.getProgressForLearner(learner.learner_id);
        if (alive) setProgress(Array.isArray(response.data) ? response.data : []);
      } catch (progressError) {
        if (alive) setError(progressError.message);
      } finally {
        if (alive) setLoadingProgress(false);
      }
    }
    loadProgress();
    return () => {
      alive = false;
    };
  }, [learner?.learner_id]);

  async function start() {
    setBusy(true);
    setError('');
    try {
      await onStart();
    } catch (startError) {
      setError(startError.message);
    } finally {
      setBusy(false);
    }
  }

  const latest = progress[0];

  return (
    <main className="dashboard">
      <section className="hero-band">
        <div>
          <p className="eyebrow">Ready station</p>
          <h1>{learner?.full_name || learner?.username}</h1>
          <p className="hero-copy">
            Complete the official-style learners test with timed questions, category scoring, and instant results.
          </p>
        </div>
        <div className="hero-actions">
          {draft?.questions?.length > 0 && (
            <button className="secondary-action" type="button" onClick={onResume}>
              <Clock3 size={18} />
              Resume test
            </button>
          )}
          <button className="primary-action" type="button" onClick={start} disabled={busy}>
            {busy ? <RefreshCw className="spin" size={18} /> : <Play size={18} />}
            {busy ? 'Preparing test' : 'Start test'}
          </button>
        </div>
      </section>

      {error && (
        <div className="alert wide">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      <section className="dashboard-grid">
        <div className="stat-panel">
          <Gauge size={24} />
          <span>Question mix</span>
          <strong>64 total</strong>
          <small>8 Controls, 28 Rules, 28 Signs</small>
        </div>
        <div className="stat-panel">
          <Clock3 size={24} />
          <span>Time limit</span>
          <strong>60 minutes</strong>
          <small>Automatic submit when time expires</small>
        </div>
        <div className="stat-panel">
          <CheckCircle2 size={24} />
          <span>Pass marks</span>
          <strong>6 / 22 / 23</strong>
          <small>Controls, Rules, Signs</small>
        </div>
      </section>

      <section className="history-panel">
        <div className="section-heading">
          <h2>Recent result</h2>
          {loadingProgress && <RefreshCw className="spin" size={18} />}
        </div>
        {!loadingProgress && !latest && <p className="muted">No previous test results found for this learner.</p>}
        {latest && (
          <div className="latest-result">
            <div>
              <strong>{latest.completion_status ? 'Passed' : 'Needs practice'}</strong>
              <span>{new Date(latest.timestamp || latest.session_date).toLocaleString()}</span>
            </div>
            <div className="mini-scores">
              <span>C {latest.correct_control}/{latest.total_control}</span>
              <span>R {latest.correct_rule}/{latest.total_rule}</span>
              <span>S {latest.correct_sign}/{latest.total_sign}</span>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}

function TestScreen({ questions, currentIndex, remainingSeconds, onSelectIndex, onPatchQuestion, onSubmit, learner }) {
  const [showReview, setShowReview] = useState(false);
  const question = questions[currentIndex];
  const answeredCount = getAnsweredCount(questions);
  const progress = questions.length ? Math.round((answeredCount / questions.length) * 100) : 0;

  if (!question) {
    return <main className="center-message">No questions available.</main>;
  }

  const category = CATEGORY_CONFIG[question.category];

  return (
    <main className="test-layout">
      <aside className="question-map">
        <div className="timer-block">
          <Clock3 size={20} />
          <strong>{formatDuration(remainingSeconds)}</strong>
          <span>remaining</span>
        </div>
        <div className="map-grid">
          {questions.map((item, index) => (
            <button
              key={item.stableId}
              className={[
                'map-dot',
                index === currentIndex ? 'current' : '',
                item.selectedAnswer ? 'answered' : '',
                item.flagged ? 'flagged' : '',
              ].join(' ')}
              type="button"
              onClick={() => onSelectIndex(index)}
              aria-label={`Question ${index + 1}`}
            >
              {index + 1}
            </button>
          ))}
        </div>
      </aside>

      <section className="question-stage">
        <div className="test-header">
          <div>
            <p className="eyebrow">{learner?.full_name || learner?.username}</p>
            <h1>Question {currentIndex + 1}</h1>
          </div>
          <div className="test-progress">
            <span>{answeredCount}/{questions.length} answered</span>
            <div className="progress-track">
              <div style={{ width: `${progress}%` }} />
            </div>
          </div>
        </div>

        <article className="question-card" style={{ '--category-color': category.accent }}>
          <div className="question-meta">
            <span>{category.label}</span>
            <button
              className={`flag-button ${question.flagged ? 'active' : ''}`}
              type="button"
              onClick={() => onPatchQuestion(question.stableId, { flagged: !question.flagged })}
            >
              <Flag size={16} />
              {question.flagged ? 'Flagged' : 'Flag'}
            </button>
          </div>

          <h2>{String(question.question_text || '').replaceAll('\\n', '\n')}</h2>

          {question.has_image && question.image_url && (
            <div className="question-image-wrap">
              <img src={question.image_url} alt="Question reference" />
            </div>
          )}

          <div className="answers">
            {[1, 2, 3].map((optionIndex) => {
              const selected = Number(question.selectedAnswer) === optionIndex;
              return (
                <button
                  key={optionIndex}
                  className={`answer-option ${selected ? 'selected' : ''}`}
                  type="button"
                  onClick={() => onPatchQuestion(question.stableId, { selectedAnswer: optionIndex })}
                >
                  <span>{optionIndex}</span>
                  <strong>{getOption(question, optionIndex)}</strong>
                </button>
              );
            })}
          </div>
        </article>

        <div className="test-controls">
          <button
            className="secondary-action"
            type="button"
            onClick={() => onSelectIndex(Math.max(0, currentIndex - 1))}
            disabled={currentIndex === 0}
          >
            <ArrowLeft size={18} />
            Previous
          </button>
          <button className="secondary-action" type="button" onClick={() => setShowReview(true)}>
            <Eye size={18} />
            Review
          </button>
          {currentIndex < questions.length - 1 ? (
            <button className="primary-action" type="button" onClick={() => onSelectIndex(currentIndex + 1)}>
              Next
              <ArrowRight size={18} />
            </button>
          ) : (
            <button className="primary-action" type="button" onClick={() => setShowReview(true)}>
              Finish
              <Check size={18} />
            </button>
          )}
        </div>
      </section>

      {showReview && (
        <ReviewModal
          questions={questions}
          onClose={() => setShowReview(false)}
          onSelect={(index) => {
            onSelectIndex(index);
            setShowReview(false);
          }}
          onSubmit={onSubmit}
        />
      )}
    </main>
  );
}

function ReviewModal({ questions, onClose, onSelect, onSubmit }) {
  const unanswered = questions.filter((question) => !question.selectedAnswer).length;
  const flagged = questions.filter((question) => question.flagged).length;

  return (
    <div className="modal-backdrop">
      <section className="review-modal">
        <button className="icon-button close" type="button" onClick={onClose} aria-label="Close review">
          <X size={18} />
        </button>
        <div className="section-heading">
          <div>
            <p className="eyebrow">Before submit</p>
            <h2>Review answers</h2>
          </div>
        </div>
        <div className="review-stats">
          <span>{questions.length - unanswered} answered</span>
          <span>{unanswered} unanswered</span>
          <span>{flagged} flagged</span>
        </div>
        <div className="review-grid">
          {questions.map((question, index) => (
            <button
              key={question.stableId}
              className={[
                'review-tile',
                question.selectedAnswer ? 'answered' : '',
                question.flagged ? 'flagged' : '',
              ].join(' ')}
              type="button"
              onClick={() => onSelect(index)}
            >
              <strong>{index + 1}</strong>
              <span>{CATEGORY_CONFIG[question.category].label}</span>
            </button>
          ))}
        </div>
        <div className="modal-actions">
          <button className="secondary-action" type="button" onClick={onClose}>
            Continue test
          </button>
          <button className="primary-action" type="button" onClick={() => onSubmit()}>
            Submit test
            <Check size={18} />
          </button>
        </div>
      </section>
    </div>
  );
}

function ResultsScreen({ result, onDashboard, onReview, onRetest }) {
  return (
    <main className="results-page">
      <section className={`result-hero ${result.passed ? 'pass' : 'fail'}`}>
        <div className="result-icon">{result.passed ? <CheckCircle2 size={42} /> : <XCircle size={42} />}</div>
        <div>
          <p className="eyebrow">Final result</p>
          <h1>{result.passed ? 'Passed' : 'Needs practice'}</h1>
          <p>
            {result.totalCorrect}/{result.totalQuestions} correct, {result.percentage}% overall, completed in{' '}
            {formatDuration(result.elapsedSeconds)}.
          </p>
        </div>
      </section>

      {result.syncError && (
        <div className="alert wide">
          <AlertCircle size={18} />
          Result displayed locally, but could not save to server: {result.syncError}
        </div>
      )}

      <section className="score-grid">
        {CATEGORY_ORDER.map((category) => {
          const score = result.categories[category];
          const passed = score.correct >= score.minimum;
          return (
            <div className={`score-card ${passed ? 'pass' : 'fail'}`} key={category}>
              <span>{score.label}</span>
              <strong>{score.correct}/{score.total}</strong>
              <small>Minimum {score.minimum}</small>
              {passed ? <CheckCircle2 size={22} /> : <XCircle size={22} />}
            </div>
          );
        })}
      </section>

      <div className="results-actions">
        <button className="secondary-action" type="button" onClick={onDashboard}>
          Dashboard
        </button>
        <button className="secondary-action" type="button" onClick={onReview}>
          <Eye size={18} />
          Review answers
        </button>
        <button className="primary-action" type="button" onClick={onRetest}>
          <RefreshCw size={18} />
          New test
        </button>
      </div>
    </main>
  );
}

function ReviewScreen({ result, onBack }) {
  return (
    <main className="answer-review">
      <button className="secondary-action compact" type="button" onClick={onBack}>
        <ArrowLeft size={18} />
        Results
      </button>
      <section className="review-list">
        {result.questions.map((question, index) => {
          const isCorrect = Number(question.selectedAnswer) === Number(question.correct_option);
          return (
            <article className={`review-answer ${isCorrect ? 'correct' : 'incorrect'}`} key={question.stableId}>
              <div className="review-answer-head">
                <span>{index + 1}</span>
                <strong>{CATEGORY_CONFIG[question.category].label}</strong>
                {isCorrect ? <CheckCircle2 size={20} /> : <XCircle size={20} />}
              </div>
              <h2>{String(question.question_text || '').replaceAll('\\n', '\n')}</h2>
              <p>Your answer: {question.selectedAnswer ? getOption(question, question.selectedAnswer) : 'Not answered'}</p>
              <p>Correct answer: {getOption(question, question.correct_option)}</p>
            </article>
          );
        })}
      </section>
    </main>
  );
}

export default App;
