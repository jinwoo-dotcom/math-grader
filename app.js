// 상태 관리
const state = {
  currentProblem: null,
  currentRound: 1,
  imageData: null,
  recognizedText: null,
  isCorrect: false,
  feedback: '',
};

// 서버리스 함수 엔드포인트
const GRADER_API_URL = 'https://math-grader.njw5926.workers.dev/';

// 문제별 정보
const problems = {
  1: {
    title: '시그마 기호로 나타내기',
    description: '(1) 3 + 6 + 9 + ... + 99\n(2) 1/(1·2) + 1/(2·3) + ... + 1/(10·11)',
  },
  2: {
    title: '시그마 기호를 풀어쓰기',
    description: '(1) Σ(k=1→8) (4k-1)\n(2) Σ(j=2→6) j³',
  },
  3: {
    title: '시그마 성질 이용',
    description: 'Σa_k = 10, Σb_k = 15일 때,\n(1) Σ(a_k + b_k)\n(2) Σ(a_k - b_k)',
  },
  4: {
    title: '시그마로 합 구하기',
    description: 'Σ(k=1→10) k를 계산하시오.',
  },
  5: {
    title: '중단원 마무리',
    description: '두 수열의 합 관계식을 이용하여 계산하시오.',
  },
  6: {
    title: '상수 구하기',
    description: 'Σ(k=1→n) (2k + c) = 120을 만족하는 c 구하기 (n=8)',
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
  state.imageData = null;
  state.recognizedText = null;
  state.isCorrect = false;
  state.feedback = '';

  const problem = problems[problemNum];
  document.getElementById('problemNumber').textContent = problemNum;
  document.getElementById('problemDescription').textContent = problem.description;
  document.getElementById('imageInput').value = '';
  document.getElementById('imagePreviewContainer').classList.add('hidden');

  showScreen('submitScreen');
}

// 홈으로 돌아가기
function backToHome() {
  state.currentProblem = null;
  state.currentRound = 1;
  state.imageData = null;
  state.recognizedText = null;
  state.isCorrect = false;
  state.feedback = '';

  document.getElementById('imageInput').value = '';
  document.getElementById('imagePreviewContainer').classList.add('hidden');

  showScreen('homeScreen');
}

// 이미지 업로드 처리
function handleImageUpload(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    state.imageData = e.target.result;
    document.getElementById('imagePreview').src = state.imageData;
    document.getElementById('imagePreviewContainer').classList.remove('hidden');
  };
  reader.readAsDataURL(file);
}

// 다시 찍기
function retakePhoto() {
  state.imageData = null;
  state.recognizedText = null;
  state.isCorrect = false;
  state.feedback = '';
  document.getElementById('imageInput').value = '';
  document.getElementById('imagePreviewContainer').classList.add('hidden');
}

// 사진 제출
async function submitPhoto() {
  if (!state.imageData) {
    alert('사진을 선택해주세요.');
    return;
  }

  // 로딩 표시
  const button = document.querySelector('#imagePreviewContainer .btn-primary');
  button.disabled = true;
  button.textContent = '인식 중...';

  try {
    // Gemini Vision으로 손글씨 인식
    const base64Image = state.imageData.split(',')[1];
    const response = await fetch(GRADER_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        problemNum: state.currentProblem,
        imageBase64: base64Image,
      }),
    });

    if (!response.ok) {
      throw new Error('Server error');
    }

    const result = await response.json();
    state.recognizedText = result.recognized;

    document.getElementById('imageReview').src = state.imageData;
    document.getElementById('recognizedText').textContent = state.recognizedText;

    showScreen('recognitionScreen');
  } catch (error) {
    console.error('Error:', error);
    alert('손글씨를 읽지 못했습니다. 사진을 다시 찍어주세요.');
  } finally {
    button.disabled = false;
    button.textContent = '이 사진으로 제출';
  }
}

// 채점 진행
async function proceedToGrading() {
  try {
    // API로 채점 및 피드백 생성
    const response = await fetch(GRADER_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        problemNum: state.currentProblem,
        studentAnswer: state.recognizedText,
        round: state.currentRound,
      }),
    });

    if (!response.ok) {
      throw new Error('Server error');
    }

    const result = await response.json();
    state.isCorrect = result.isCorrect;
    state.feedback = result.feedback;

    displayResult();
  } catch (error) {
    console.error('Grading error:', error);
    alert('채점 중 오류가 발생했습니다.');
  }
}

// 채점 결과 표시
function displayResult() {
  const resultBox = document.getElementById('resultBox');
  const actionButtons = document.getElementById('actionButtons');

  const statusClass = state.isCorrect ? 'correct' : 'incorrect';
  const statusText = state.isCorrect ? '✓ 정답' : '✗ 오답';

  resultBox.innerHTML = `
    <div class="result-status ${statusClass}">${statusText}</div>
    <div class="feedback">${state.feedback}</div>
  `;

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

// 다시 풀기
function resubmitAnswer() {
  state.imageData = null;
  state.recognizedText = null;
  state.isCorrect = false;
  state.feedback = '';
  document.getElementById('imageInput').value = '';
  document.getElementById('imagePreviewContainer').classList.add('hidden');
  showScreen('submitScreen');
}
