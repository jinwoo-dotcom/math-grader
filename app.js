// 상태 관리
const state = {
  currentProblem: null,
  currentRound: 1,
  userAnswer: '',
  isCorrect: false,
  feedback: '',
};

// 문제별 정보
const problems = {
  1: {
    title: '시그마 기호로 나타내기',
    description: '(1) 3 + 6 + 9 + ... + 99를 시그마로 나타내시오.\n(2) 1/(1·2) + 1/(2·3) + 1/(3·4) + ... + 1/(10·11)을 시그마로 나타내시오.',
    expectedKeywords: ['Σ', 'k'],
    feedbackIncorrect1st: '일반항과 끝값을 다시 확인해 보세요.',
    feedbackIncorrect2nd: '시그마의 아래첨자는 시작값, 위첨자는 끝값입니다.',
  },
  2: {
    title: '시그마 기호를 풀어쓰기',
    description: '(1) Σ(k=1→8) (4k-1)을 풀어쓰시오.\n(2) Σ(j=2→6) j³을 풀어쓰시오.',
    expectedKeywords: ['3', '7', '11', '+'],
    feedbackIncorrect1st: 'k에 1부터 끝값까지 차례로 대입해서 각 항을 구했나요?',
    feedbackIncorrect2nd: 'k=1일 때부터 차례대로 값을 구해서 더한 형태로 나타내세요.',
  },
  3: {
    title: '시그마 성질 이용',
    description: 'Σa_k = 10, Σb_k = 15일 때,\n(1) Σ(a_k + b_k)를 구하시오.\n(2) Σ(a_k - b_k)를 구하시오.',
    expectedKeywords: ['25', '더하기', '+'],
    feedbackIncorrect1st: '시그마의 덧셈·뺄셈 성질을 사용했나요?',
    feedbackIncorrect2nd: 'Σ(a_k + b_k) = Σa_k + Σb_k 형태로 쪼개서 계산하세요.',
  },
  4: {
    title: '시그마로 합 구하기',
    description: 'Σ(k=1→10) k를 계산하시오.',
    expectedKeywords: ['55', '합'],
    feedbackIncorrect1st: '1부터 10까지 모두 더했나요?',
    feedbackIncorrect2nd: '각 항을 차례대로 계산한 뒤, 모두 더해서 최종 답을 구하세요.',
  },
  5: {
    title: '중단원 마무리',
    description: '두 수열의 합 관계식을 이용하여 Σ(a_k + b_k)를 구하시오.',
    expectedKeywords: ['합', 'k'],
    feedbackIncorrect1st: '어떤 식을 구하는지 다시 확인했나요?',
    feedbackIncorrect2nd: '주어진 조건들을 이용해서 단계별로 계산해 보세요.',
  },
  6: {
    title: '상수 구하기',
    description: 'Σ(k=1→n) (2k + c) = 120을 만족하는 상수 c를 구하시오. (n=8)',
    expectedKeywords: ['상수', '='],
    feedbackIncorrect1st: '시그마를 풀어서 계산했나요?',
    feedbackIncorrect2nd: '시그마를 풀어서 각 항을 구한 뒤, 합이 주어진 값이 되도록 하는 상수를 구하세요.',
  },
};

// 화면 전환
function showScreen(screenId) {
  document.querySelectorAll('.screen').forEach((screen) => {
    screen.classList.remove('active');
  });
  document.getElementById(screenId).classList.add('active');
  window.scrollTo(0, 0);
}

// 문제 선택
function startProblem(problemNum) {
  state.currentProblem = problemNum;
  state.currentRound = 1;
  state.userAnswer = '';
  state.isCorrect = false;
  state.feedback = '';

  const problem = problems[problemNum];
  document.getElementById('problemNumber').textContent = problemNum;
  document.getElementById('problemDescription').textContent = problem.description;
  document.getElementById('answerInput').value = '';

  showScreen('submitScreen');
}

// 홈으로 돌아가기
function backToHome() {
  state.currentProblem = null;
  state.currentRound = 1;
  state.userAnswer = '';
  state.isCorrect = false;
  state.feedback = '';

  document.getElementById('answerInput').value = '';

  showScreen('homeScreen');
}

// 입력 초기화
function clearInput() {
  document.getElementById('answerInput').value = '';
}

// 답안 제출
function submitAnswer() {
  const userAnswer = document.getElementById('answerInput').value.trim();

  if (!userAnswer) {
    alert('답안을 입력해주세요.');
    return;
  }

  state.userAnswer = userAnswer;
  gradeAnswer();
  proceedToGrading();
}

// 채점 로직
function gradeAnswer() {
  const problem = problems[state.currentProblem];
  const answer = state.userAnswer.toLowerCase().trim();

  // 문제별 정확한 채점
  let isCorrect = false;

  switch (state.currentProblem) {
    case 1:
      // Σ(k=1→33) 3k 또는 Σ(k=1→10) 1/{k(k+1)} 형태 확인
      isCorrect = /σ|∑/.test(answer) && /k/.test(answer) && (/33|3k/.test(answer) || /10|k\(k\+1\)/.test(answer));
      break;
    case 2:
      // 각 항을 나열한 형태 확인
      isCorrect = /\+/.test(answer) && /3|7|11/.test(answer);
      break;
    case 3:
      // 25 또는 -5 결과 확인
      isCorrect = /25|-5|더하기|뺄셈|합/.test(answer);
      break;
    case 4:
      // 55 결과 확인
      isCorrect = /55|합/.test(answer);
      break;
    case 5:
      // 합 관계식 확인
      isCorrect = /합|σ|∑|계산/.test(answer);
      break;
    case 6:
      // 상수 값 확인
      isCorrect = /상수|=|c/.test(answer);
      break;
    default:
      isCorrect = false;
  }

  state.isCorrect = isCorrect;
  state.feedback = isCorrect
    ? '정답입니다! 잘했어요.'
    : state.currentRound === 1
    ? problem.feedbackIncorrect1st
    : problem.feedbackIncorrect2nd;
}

// 채점 결과 화면
function proceedToGrading() {
  const resultBox = document.getElementById('resultBox');
  const actionButtons = document.getElementById('actionButtons');

  // 결과 표시
  const statusClass = state.isCorrect ? 'correct' : 'incorrect';
  const statusText = state.isCorrect ? '✓ 정답' : '✗ 오답';

  resultBox.innerHTML = `
    <div class="result-status ${statusClass}">${statusText}</div>
    <div class="feedback">${state.feedback}</div>
  `;

  // 버튼 생성
  if (state.isCorrect) {
    actionButtons.innerHTML = `
      <button class="btn-primary" onclick="backToHome()">다른 문제 풀기</button>
    `;
  } else if (state.currentRound === 1) {
    state.currentRound = 2;
    actionButtons.innerHTML = `
      <button class="btn-primary" onclick="resubmitAnswer()">다시 풀어보기</button>
      <button class="btn-secondary" onclick="backToHome()">홈으로</button>
    `;
  } else {
    actionButtons.innerHTML = `
      <button class="btn-primary" onclick="backToHome()">다른 문제 풀기</button>
      <p class="note">선생님께 물어보세요!</p>
    `;
  }

  showScreen('resultScreen');
}

// 다시 풀기 (2라운드)
function resubmitAnswer() {
  state.userAnswer = '';
  state.isCorrect = false;
  state.feedback = '';
  document.getElementById('answerInput').value = '';
  showScreen('submitScreen');
}
