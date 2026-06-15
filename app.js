// 상태 관리
const state = {
  currentProblem: null,
  currentRound: 1,
  imageData: null,
  recognizedText: null,
  isCorrect: false,
  feedback: '',
  isLoading: false,
};

// 서버리스 함수 엔드포인트
const GRADER_API_URL = 'https://math-grader.njw5926.workers.dev/';

// 문제별 정답 정의 (더미 데이터)
const problems = {
  1: {
    title: '시그마 기호로 나타내기',
    expectedPattern: ['Σ', 'k', '→'],
    feedbackIncorrect1st: '일반항과 끝값을 다시 확인해 보세요.',
    feedbackIncorrect2nd: '시그마의 아래첨자는 시작값, 위첨자는 끝값입니다. 일반항에서 몇 배수인지, 어디까지 가는지 살펴보세요.',
  },
  2: {
    title: '시그마 기호를 풀어쓰기',
    expectedPattern: ['Σ', '전개', '항', 'k'],
    feedbackIncorrect1st: 'Σ 기호를 풀어서 각 항을 나열했나요? k에 1부터 끝값까지 차례로 대입해 보세요.',
    feedbackIncorrect2nd: 'k=1일 때, k=2일 때... 이렇게 차례대로 값을 구해서 더한 형태로 나타내세요.',
  },
  3: {
    title: '시그마 성질 이용',
    expectedPattern: ['더하기', '뺄셈', '성질', '합'],
    feedbackIncorrect1st: '시그마의 덧셈·뺄셈 성질을 사용했나요? 주어진 Σa_k와 Σb_k 값을 확인해 보세요.',
    feedbackIncorrect2nd: 'Σ(a_k + b_k) = Σa_k + Σb_k 형태로 쪼개서 계산하세요.',
  },
  4: {
    title: '시그마로 합 구하기',
    expectedPattern: ['계산', '합', 'k'],
    feedbackIncorrect1st: '시그마 기호를 풀어서 각 항을 구했나요? 마지막까지 더했는지 확인하세요.',
    feedbackIncorrect2nd: '각 항을 차례대로 계산한 뒤, 모두 더해서 최종 답을 구하세요.',
  },
  5: {
    title: '중단원 마무리',
    expectedPattern: ['합', 'k', '계산'],
    feedbackIncorrect1st: '두 수열의 합 관계식을 다시 읽어 보세요. 어떤 식을 구하는지 확인했나요?',
    feedbackIncorrect2nd: '주어진 조건들을 이용해서 단계별로 계산해 보세요.',
  },
  6: {
    title: '상수 구하기',
    expectedPattern: ['상수', 'k', '등식'],
    feedbackIncorrect1st: '시그마 식을 계산한 결과가 주어진 값과 같은지 확인해 보세요.',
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
  state.imageData = null;
  state.recognizedText = null;
  state.isCorrect = false;
  state.feedback = '';

  document.getElementById('problemNumber').textContent = problemNum;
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

  // 입력 필드 리셋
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

// Gemini API를 호출해서 손글씨 인식 및 채점
async function recognizeHandwriting() {
  try {
    state.isLoading = true;

    // 이미지 파일에서 base64로 변환
    const base64Image = state.imageData.split(',')[1];

    console.log('API 호출 중...', {
      url: GRADER_API_URL,
      problemNum: state.currentProblem,
      imageSize: base64Image.length,
    });

    const response = await fetch(GRADER_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        problemNum: state.currentProblem,
        imageBase64: base64Image,
      }),
    });

    console.log('API 응답:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Server error:', errorText);
      throw new Error(`Server error: ${response.status}`);
    }

    const result = await response.json();

    console.log('인식 결과:', result);

    // 상태에 저장
    state.recognizedText = result.recognized;
    state.isCorrect = result.isCorrect;
    state.feedback = result.feedback;

    return result;
  } catch (error) {
    console.error('Recognition error:', error);
    alert(`오류: ${error.message}\n\n개발자 도구(F12)의 콘솔을 확인해주세요.`);
    return null;
  } finally {
    state.isLoading = false;
  }
}

// 인식 확인 화면으로 진행
async function proceedToRecognition() {
  // 로딩 표시
  const container = document.getElementById('imagePreviewContainer');
  const originalButton = container.querySelector('.btn-primary');
  originalButton.disabled = true;
  originalButton.textContent = '분석 중...';

  const recognized = await recognizeHandwriting();

  originalButton.disabled = false;
  originalButton.textContent = '이 사진으로 제출';

  if (!recognized) {
    return; // 에러 처리됨
  }

  state.recognizedText = recognized;

  document.getElementById('imageReview').src = state.imageData;
  document.getElementById('recognizedText').textContent = state.recognizedText;

  showScreen('recognitionScreen');
}


// 채점 진행 (API에서 이미 채점됨)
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
    // 정답인 경우
    actionButtons.innerHTML = `
      <button class="btn-primary" onclick="backToHome()">다른 문제 풀기</button>
    `;
  } else if (state.currentRound === 1) {
    // 1라운드에서 틀린 경우 (다시 풀기 가능)
    state.currentRound = 2;
    actionButtons.innerHTML = `
      <button class="btn-primary" onclick="resubmitAnswer()">다시 풀어보기</button>
      <button class="btn-secondary" onclick="backToHome()">홈으로</button>
    `;
  } else {
    // 2라운드에서도 틀린 경우
    actionButtons.innerHTML = `
      <button class="btn-primary" onclick="backToHome()">다른 문제 풀기</button>
      <p class="note">선생님께 물어보세요!</p>
    `;
  }

  showScreen('resultScreen');
}

// 다시 풀기 (2라운드)
function resubmitAnswer() {
  state.imageData = null;
  state.recognizedText = null;
  state.isCorrect = false;
  state.feedback = '';
  document.getElementById('imageInput').value = '';
  document.getElementById('imagePreviewContainer').classList.add('hidden');
  showScreen('submitScreen');
}
