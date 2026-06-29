// Konfigurasi Kuis Dasar
const BASE_API_URL = "https://opentdb.com/api.php?amount=10&type=multiple";
const TIME_PER_QUESTION = 15; // 15 detik per soal
const SCORE_POINTS = 100;

// Element DOM
const screens = {
  start: document.getElementById("start-screen"),
  loader: document.getElementById("loader"),
  quiz: document.getElementById("quiz-screen"),
  result: document.getElementById("result-screen"),
};

const categorySelect = document.getElementById("category-select"); // Element Dropdown Baru
const questionEl = document.getElementById("question");
const choicesContainer = document.getElementById("choices-container");
const progressText = document.getElementById("question-counter");
const scoreText = document.getElementById("score");
const timerBar = document.getElementById("timer-bar");
const finalScoreEl = document.getElementById("final-score");

// State Variables
let questions = [];
let currentQuestionIndex = 0;
let score = 0;
let acceptingAnswers = false;
let timer;
let timeLeft;

// Utilitas: Mendekode HTML Entities dari API
const decodeHTML = (html) => {
  const txt = document.createElement("textarea");
  txt.innerHTML = html;
  return txt.value;
};

// Berpindah antar layar
const showScreen = (screenName) => {
  Object.values(screens).forEach((screen) => screen.classList.remove("active"));
  screens[screenName].classList.add("active");
};

// Mengambil Data dari API Berdasarkan Kategori
const fetchQuestions = async () => {
  try {
    showScreen("loader");

    // Membaca kategori yang dipilih user
    const selectedCategory = categorySelect.value;

    // Menyesuaikan URL jika user memilih kategori tertentu
    let finalUrl = BASE_API_URL;
    if (selectedCategory !== "any") {
      finalUrl += `&category=${selectedCategory}`;
    }

    const res = await fetch(finalUrl);
    const data = await res.json();

    if (data.results.length === 0) {
      throw new Error("Tidak ada soal untuk kategori ini.");
    }

    // Memformat data API
    questions = data.results.map((loadedQuestion) => {
      const formattedQuestion = {
        question: decodeHTML(loadedQuestion.question),
        answers: [
          ...loadedQuestion.incorrect_answers.map((a) => decodeHTML(a)),
        ],
      };

      const answerIndex = Math.floor(Math.random() * 4);
      formattedQuestion.answers.splice(
        answerIndex,
        0,
        decodeHTML(loadedQuestion.correct_answer),
      );
      formattedQuestion.correctAnswer = formattedQuestion.answers[answerIndex];

      return formattedQuestion;
    });

    startGame();
  } catch (error) {
    console.error("Gagal mengambil data", error);
    alert("Gagal memuat kuis. Coba kategori lain atau cek koneksi internetmu.");
    showScreen("start");
  }
};

// Memulai Game
const startGame = () => {
  currentQuestionIndex = 0;
  score = 0;
  scoreText.innerText = score;
  showScreen("quiz");
  getNewQuestion();
};

// Menampilkan Pertanyaan Baru
const getNewQuestion = () => {
  if (currentQuestionIndex >= questions.length) {
    return endGame();
  }

  const currentQuestion = questions[currentQuestionIndex];
  questionEl.innerText = currentQuestion.question;
  progressText.innerText = `${currentQuestionIndex + 1}/${questions.length}`;

  choicesContainer.innerHTML = "";

  currentQuestion.answers.forEach((answer) => {
    const button = document.createElement("button");
    button.innerText = answer;
    button.classList.add("btn", "choice-btn");
    button.addEventListener("click", () =>
      handleAnswer(button, answer === currentQuestion.correctAnswer),
    );
    choicesContainer.appendChild(button);
  });

  acceptingAnswers = true;
  startTimer();
};

// Logika Timer Waktu Mundur
const startTimer = () => {
  timeLeft = TIME_PER_QUESTION;
  timerBar.style.width = "100%";

  clearInterval(timer);
  timer = setInterval(() => {
    timeLeft--;
    const percentage = (timeLeft / TIME_PER_QUESTION) * 100;
    timerBar.style.width = `${percentage}%`;

    if (timeLeft <= 0) {
      clearInterval(timer);
      handleTimeOut();
    }
  }, 1000);
};

// Cek Jawaban User
const handleAnswer = (selectedBtn, isCorrect) => {
  if (!acceptingAnswers) return;
  acceptingAnswers = false;
  clearInterval(timer);

  const classToApply = isCorrect ? "correct" : "wrong";

  if (isCorrect) {
    score += SCORE_POINTS;
    scoreText.innerText = score;
  }

  selectedBtn.classList.add(classToApply);

  Array.from(choicesContainer.children).forEach((btn) => {
    btn.disabled = true;
    if (btn.innerText === questions[currentQuestionIndex].correctAnswer) {
      btn.classList.add("correct");
    }
  });

  setTimeout(() => {
    currentQuestionIndex++;
    getNewQuestion();
  }, 1500);
};

// Jika Waktu Habis
const handleTimeOut = () => {
  acceptingAnswers = false;
  Array.from(choicesContainer.children).forEach((btn) => {
    btn.disabled = true;
    if (btn.innerText === questions[currentQuestionIndex].correctAnswer) {
      btn.classList.add("correct");
    }
  });

  setTimeout(() => {
    currentQuestionIndex++;
    getNewQuestion();
  }, 1500);
};

// Mengakhiri Game
const endGame = () => {
  finalScoreEl.innerText = score;
  showScreen("result");
};

// Event Listeners
document.getElementById("start-btn").addEventListener("click", fetchQuestions);
document
  .getElementById("restart-btn")
  .addEventListener("click", () => showScreen("start")); // Kembali ke menu awal agar bisa ganti kategori
