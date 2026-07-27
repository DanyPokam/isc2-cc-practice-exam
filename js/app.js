(function () {
  'use strict';

  // ─── DOM refs ─────────────────────────────────────────────────────────────
  const $ = (id) => document.getElementById(id);

  const views = {
    home:    $('view-home'),
    quiz:    $('view-quiz'),
    results: $('view-results'),
    history: $('view-history'),
  };

  // Home
  const questionCountSlider   = $('question-count');
  const questionCountDisplay  = $('question-count-display');
  const timeLimitSlider       = $('time-limit-slider');
  const timeLimitDisplay      = $('time-limit-display');
  const timeLimitHidden       = $('time-limit');
  const btnStart              = $('btn-start');
  const btnViewHistory        = $('btn-view-history');

  // Quiz
  const timerEl         = $('timer');
  const progressEl      = $('progress');
  const btnSubmitTest   = $('btn-submit-test');
  const questionNumberEl= $('question-number');
  const questionTextEl  = $('question-text');
  const optionsListEl   = $('options-list');
  const btnPrev         = $('btn-prev');
  const btnNext         = $('btn-next');
  const btnFlag         = $('btn-flag');
  const navGridEl       = $('nav-grid');

  // Results
  const resultScore      = $('result-score');
  const resultPercentage = $('result-percentage');
  const resultBadge      = $('result-badge');
  const statCorrect      = $('stat-correct');
  const statIncorrect    = $('stat-incorrect');
  const statUnanswered   = $('stat-unanswered');
  const statTime         = $('stat-time');
  const btnNewTest       = $('btn-new-test');
  const btnResultsHistory= $('btn-results-history');
  const reviewList       = $('review-list');

  const btnNewTestBottom = $('btn-new-test-bottom');
  const btnResultsHistoryBottom = $('btn-results-history-bottom');

  // History
  const btnHistoryHome  = $('btn-history-home');
  const btnClearHistory = $('btn-clear-history');
  const historyListEl   = $('history-list');

  // Modal
  const modalOverlay = $('modal-overlay');
  const modalTitle   = $('modal-title');
  const modalMessage = $('modal-message');
  const modalCancel  = $('modal-cancel');
  const modalConfirm = $('modal-confirm');

  // ─── State ────────────────────────────────────────────────────────────────
  let allQuestions  = [];
  let quizQuestions = [];
  let userAnswers   = [];
  let flagged       = [];
  let currentIndex  = 0;
  let timerInterval = null;
  let quizStartTime = null;
  let timeLimitMs   = 0;
  let quizEndTime   = null;

  const STORAGE_KEY    = 'isc2cc_history';
  const PASS_THRESHOLD = 70;

  // ─── View switching ───────────────────────────────────────────────────────
  function showView(name) {
    Object.values(views).forEach((v) => v.classList.remove('active'));
    views[name].classList.add('active');
  }

  // ─── Load questions ───────────────────────────────────────────────────────
  // Ton questions.json est un tableau direct [...] — pas { "questions": [...] }
  async function loadQuestions() {
    try {
      const res  = await fetch('questions.json');
      const data = await res.json();
      allQuestions = Array.isArray(data) ? data : data.questions;
      if (questionCountSlider) questionCountSlider.max = allQuestions.length;
    } catch (e) {
      alert('Failed to load questions. Make sure you run the app via npm start.');
    }
  }

  // ─── Shuffle ──────────────────────────────────────────────────────────────
  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // ─── Format time ──────────────────────────────────────────────────────────
  function formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  }
  function formatTimeFull(seconds) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return m === 0 ? `${s}s` : `${m}m ${s}s`;
  }

  // ─── Home sliders ─────────────────────────────────────────────────────────
  if (questionCountSlider) {
    questionCountSlider.addEventListener('input', () => {
      questionCountDisplay.textContent = questionCountSlider.value;
    });
  }
  if (timeLimitSlider) {
    timeLimitSlider.addEventListener('input', () => {
      timeLimitDisplay.textContent = timeLimitSlider.value;
      if (timeLimitHidden) timeLimitHidden.value = timeLimitSlider.value;
    });
  }

  // Presets
  document.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const count = btn.dataset.count;
      const time  = btn.dataset.time;
      if (questionCountSlider) {
        questionCountSlider.value    = Math.min(count, allQuestions.length || count);
        questionCountDisplay.textContent = questionCountSlider.value;
      }
      if (timeLimitSlider) {
        timeLimitSlider.value        = time;
        timeLimitDisplay.textContent = time;
        if (timeLimitHidden) timeLimitHidden.value = time;
      }
    });
  });

  if (btnStart)       btnStart.addEventListener('click', startQuiz);
  if (btnViewHistory) btnViewHistory.addEventListener('click', () => {
    renderHistory();
    showView('history');
  });

  // ─── Start Quiz ───────────────────────────────────────────────────────────
  function startQuiz() {
    if (allQuestions.length === 0) {
      alert('Questions not loaded yet. Please wait a moment.');
      return;
    }
    const count       = parseInt(questionCountSlider.value, 10);
    const timeMinutes = parseInt(timeLimitHidden ? timeLimitHidden.value : timeLimitSlider.value, 10) || 0;

    quizQuestions = shuffle(allQuestions).slice(0, count);
    userAnswers   = new Array(count).fill(null);
    flagged       = new Array(count).fill(false);
    currentIndex  = 0;

    quizStartTime = Date.now();
    timeLimitMs   = timeMinutes * 60 * 1000;
    quizEndTime   = timeLimitMs > 0 ? quizStartTime + timeLimitMs : null;

    buildNavigator();
    renderQuestion();
    startTimer();
    showView('quiz');
  }

  // ─── Timer ────────────────────────────────────────────────────────────────
  function startTimer() {
    clearInterval(timerInterval);
    if (!quizEndTime) {
      timerEl.textContent = '0:00';
      timerEl.className   = 'timer';
      timerInterval = setInterval(() => {
        timerEl.textContent = formatTime(Math.floor((Date.now() - quizStartTime) / 1000));
      }, 1000);
      return;
    }
    updateTimerDisplay();
    timerInterval = setInterval(updateTimerDisplay, 1000);
  }

  function updateTimerDisplay() {
    const remaining = Math.max(0, Math.ceil((quizEndTime - Date.now()) / 1000));
    timerEl.textContent = formatTime(remaining);
    timerEl.className   = 'timer';
    if      (remaining <= 60 && remaining > 0)  timerEl.classList.add('critical');
    else if (remaining <= 300 && remaining > 0) timerEl.classList.add('warning');
    if (remaining <= 0) { clearInterval(timerInterval); submitQuiz(); }
  }

  // ─── Render question ──────────────────────────────────────────────────────
  function renderQuestion() {
    const q       = quizQuestions[currentIndex];
    const letters = ['A', 'B', 'C', 'D'];

    questionNumberEl.textContent = `Question ${currentIndex + 1}`;
    questionTextEl.textContent   = q.question;
    progressEl.textContent       = `${currentIndex + 1} / ${quizQuestions.length}`;

    btnFlag.classList.toggle('flagged', flagged[currentIndex]);
    btnFlag.textContent = flagged[currentIndex] ? 'Unflag' : 'Flag';

    optionsListEl.innerHTML = q.options.map((opt, i) => {
      const sel = userAnswers[currentIndex] === i ? ' selected' : '';
      return `<div class="option-card${sel}" data-index="${i}">
        <span class="option-letter">${letters[i]}</span>
        <span class="option-text">${opt}</span>
      </div>`;
    }).join('');

    optionsListEl.querySelectorAll('.option-card').forEach((card) => {
      card.addEventListener('click', () => {
        userAnswers[currentIndex] = parseInt(card.dataset.index, 10);
        renderQuestion();
        updateNavigator();
      });
    });

    btnPrev.disabled = currentIndex === 0;
    btnNext.disabled = currentIndex === quizQuestions.length - 1;
    updateNavigator();
  }

  // ─── Navigator ────────────────────────────────────────────────────────────
  function buildNavigator() {
    navGridEl.innerHTML = quizQuestions.map((_, i) =>
      `<div class="nav-cell unanswered" data-nav="${i}">${i + 1}</div>`
    ).join('');

    navGridEl.querySelectorAll('.nav-cell').forEach((cell) => {
      cell.addEventListener('click', () => {
        currentIndex = parseInt(cell.dataset.nav, 10);
        renderQuestion();
      });
    });
  }

  function updateNavigator() {
    navGridEl.querySelectorAll('.nav-cell').forEach((cell, i) => {
      cell.className = 'nav-cell';
      if      (flagged[i])              cell.classList.add('flagged');
      else if (userAnswers[i] !== null) cell.classList.add('answered');
      else                              cell.classList.add('unanswered');
      if (i === currentIndex)           cell.classList.add('current');
    });
  }

  // ─── Nav buttons ──────────────────────────────────────────────────────────
  btnPrev.addEventListener('click', () => { if (currentIndex > 0) { currentIndex--; renderQuestion(); } });
  btnNext.addEventListener('click', () => { if (currentIndex < quizQuestions.length - 1) { currentIndex++; renderQuestion(); } });
  btnFlag.addEventListener('click', () => { flagged[currentIndex] = !flagged[currentIndex]; renderQuestion(); });

  // ─── Submit ───────────────────────────────────────────────────────────────
  btnSubmitTest.addEventListener('click', () => {
    const unanswered = userAnswers.filter((a) => a === null).length;
    let msg = 'Are you sure you want to submit your test?';
    if (unanswered > 0) msg += ` You have ${unanswered} unanswered question${unanswered > 1 ? 's' : ''}.`;
    showModal('Submit Test?', msg, submitQuiz);
  });

  function submitQuiz() {
    clearInterval(timerInterval);
    calculateResults(Math.floor((Date.now() - quizStartTime) / 1000));
  }

  // ─── Results ──────────────────────────────────────────────────────────────
  function calculateResults(timeTakenSeconds) {
    let correct = 0, incorrect = 0, unanswered = 0;

    const questionResults = quizQuestions.map((q, i) => {
      const userAnswer = userAnswers[i];
      const isCorrect  = userAnswer === q.answer;
      if      (userAnswer === null) unanswered++;
      else if (isCorrect)           correct++;
      else                          incorrect++;
      return { question: q.question, options: q.options, correctAnswer: q.answer,
               userAnswer, isCorrect: userAnswer !== null && isCorrect, explanation: q.explanation || '' };
    });

    const total      = quizQuestions.length;
    const percentage = Math.round((correct / total) * 100);
    const passed     = percentage >= PASS_THRESHOLD;

    resultScore.textContent      = `${correct} / ${total}`;
    resultPercentage.textContent = `(${percentage}%)`;
    resultBadge.textContent      = passed ? 'PASS' : 'FAIL';
    resultBadge.className        = `badge ${passed ? 'pass' : 'fail'}`;

    statCorrect.textContent    = correct;
    statIncorrect.textContent  = incorrect;
    statUnanswered.textContent = unanswered;
    statTime.textContent       = formatTimeFull(timeTakenSeconds);

    renderReview(questionResults);

    saveToHistory({
      id: String(Date.now()), date: new Date().toISOString(),
      questionCount: total, timeLimitMinutes: Math.round(timeLimitMs / 60000),
      timeTakenSeconds, score: correct, percentage, passed, questions: questionResults,
    });

    showView('results');
  }

  function renderReview(questions) {
    const letters = ['A', 'B', 'C', 'D'];
    reviewList.innerHTML = questions.map((q, i) => {
      let statusClass, statusText;
      if      (q.userAnswer === null) { statusClass = 'skipped';   statusText = 'Unanswered'; }
      else if (q.isCorrect)           { statusClass = 'correct';   statusText = 'Correct ✓'; }
      else                            { statusClass = 'incorrect'; statusText = 'Incorrect ✗'; }

      const optionsHtml = q.options.map((opt, oi) => {
        let cls = '';
        if (oi === q.correctAnswer)              cls = 'correct-answer';
        if (oi === q.userAnswer && !q.isCorrect) cls = 'wrong-pick';
        return `<div class="review-option ${cls}">
          <span class="opt-letter">${letters[oi]}.</span><span>${opt}</span>
        </div>`;
      }).join('');

      const expHtml = q.explanation
        ? `<div class="review-explanation">
             <strong>Explanation</strong>
             <p>${q.explanation}</p>
           </div>`
        : '';

      return `<div class="review-item">
        <div class="review-q"><span class="review-q-number">Q${i + 1}. </span>${q.question}</div>
        <span class="review-status ${statusClass}">${statusText}</span>
        ${optionsHtml}${expHtml}
      </div>`;
    }).join('');
  }

  // ─── History ──────────────────────────────────────────────────────────────
  function getHistory() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; } catch { return []; }
  }
  function saveToHistory(result) {
    const h = getHistory(); h.unshift(result);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(h));
  }
  function clearHistory() { localStorage.removeItem(STORAGE_KEY); renderHistory(); }

  function renderHistory() {
    const history = getHistory();
    if (history.length === 0) {
      historyListEl.innerHTML = `<div class="history-empty">
        <p>No test history yet.</p>
        <button class="btn btn-primary" onclick="document.getElementById('btn-history-home').click()">Start a Test</button>
      </div>`;
      return;
    }
    historyListEl.innerHTML = history.map((h) => {
      const date = new Date(h.date).toLocaleDateString('en-CA', {
        year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
      });
      return `<div class="history-item">
        <div class="history-summary">
          <div>
            <div class="history-date">${date}</div>
            <div class="history-meta">
              ${h.questionCount} questions &middot;
              ${h.timeLimitMinutes > 0 ? h.timeLimitMinutes + ' min limit' : 'No time limit'} &middot;
              ${formatTimeFull(h.timeTakenSeconds)} taken
            </div>
          </div>
          <div>
            <span class="history-score">${h.score}/${h.questionCount} (${h.percentage}%)</span>
            <span class="badge ${h.passed ? 'pass' : 'fail'}">${h.passed ? 'PASS' : 'FAIL'}</span>
          </div>
        </div>
      </div>`;
    }).join('');
  }

  if (btnHistoryHome)  btnHistoryHome.addEventListener('click',  () => showView('home'));
  if (btnClearHistory) btnClearHistory.addEventListener('click', () =>
    showModal('Clear All History?', 'This will permanently delete all test results.', clearHistory));
  if (btnNewTest)        btnNewTest.addEventListener('click',        () => showView('home'));
  if (btnResultsHistory) btnResultsHistory.addEventListener('click', () => { renderHistory(); showView('history'); });
  
   if (btnNewTestBottom) btnNewTestBottom.addEventListener('click', () => showView('home'));
   if (btnResultsHistoryBottom) btnResultsHistoryBottom.addEventListener('click', () => { renderHistory(); showView('history'); });

  // ─── Modal ────────────────────────────────────────────────────────────────
  let modalCallback = null;

  function showModal(title, message, onConfirm) {
    modalTitle.textContent   = title;
    modalMessage.textContent = message;
    modalCallback = onConfirm;
    modalOverlay.classList.add('active');
  }
  function hideModal() { modalOverlay.classList.remove('active'); modalCallback = null; }

  modalCancel.addEventListener('click', hideModal);
  modalConfirm.addEventListener('click', () => { if (modalCallback) modalCallback(); hideModal(); });
  modalOverlay.addEventListener('click', (e) => { if (e.target === modalOverlay) hideModal(); });

  // ─── Keyboard shortcuts ───────────────────────────────────────────────────
  document.addEventListener('keydown', (e) => {
    if (!views.quiz.classList.contains('active')) return;
    switch (e.key) {
      case 'ArrowLeft':  if (currentIndex > 0) { currentIndex--; renderQuestion(); } break;
      case 'ArrowRight': if (currentIndex < quizQuestions.length - 1) { currentIndex++; renderQuestion(); } break;
      case '1': case '2': case '3': case '4': {
        const idx = parseInt(e.key, 10) - 1;
        if (quizQuestions[currentIndex] && idx < quizQuestions[currentIndex].options.length) {
          userAnswers[currentIndex] = idx; renderQuestion(); updateNavigator();
        }
        break;
      }
      case 'f': case 'F': flagged[currentIndex] = !flagged[currentIndex]; renderQuestion(); break;
    }
  });

  // ─── Init ─────────────────────────────────────────────────────────────────
  loadQuestions();

})();