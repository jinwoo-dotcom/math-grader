/**
 * Cloudflare Workers 함수
 * Gemini Vision으로 손글씨를 읽고 채점
 *
 * 배포 전 필수:
 * wrangler secret put GEMINI_API_KEY
 */

export default {
  async fetch(request, env) {
    if (request.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    try {
      const { problemNum, imageBase64 } = await request.json();

      if (!problemNum || !imageBase64) {
        return new Response(JSON.stringify({ error: 'Missing problemNum or imageBase64' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      // Gemini Vision으로 손글씨 인식
      const recognized = await recognizeHandwriting(imageBase64, env.GEMINI_API_KEY);

      // 정답과 비교해서 채점
      const gradeResult = gradeAnswer(problemNum, recognized);

      return new Response(JSON.stringify({
        recognized,
        isCorrect: gradeResult.isCorrect,
        feedback: gradeResult.feedback,
      }), {
        headers: { 'Content-Type': 'application/json' },
      });
    } catch (error) {
      console.error('Error:', error);
      return new Response(
        JSON.stringify({ error: error.message || 'Internal server error' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }
  },
};

// Gemini Vision API를 호출해서 손글씨 인식
async function recognizeHandwriting(imageBase64, apiKey) {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: '이 사진에 보이는 수학 손글씨를 최대한 정확하게 읽어주세요. 기호(Σ, →, =, 괄호 등)도 모두 포함해서 텍스트로 변환해주세요. 읽기 어려운 부분은 유추해서 쓰세요.',
              },
              {
                inline_data: {
                  mime_type: 'image/jpeg',
                  data: imageBase64,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 500,
        },
      }),
    }
  );

  if (!response.ok) {
    throw new Error(`Gemini API error: ${response.status}`);
  }

  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  return text.trim();
}

// 손글씨 인식 결과와 정답을 비교해서 채점
function gradeAnswer(problemNum, recognized) {
  const answer = getExpectedAnswer(problemNum);
  const isCorrect = checkCorrect(recognized, answer);

  return {
    isCorrect,
    feedback: isCorrect
      ? '정답입니다! 잘했어요.'
      : `${answer.feedback}`,
  };
}

// 문제별 정답과 채점 규칙
function getExpectedAnswer(problemNum) {
  const answers = {
    1: {
      keywords: ['Σ', 'k', '→', '33', '3k'],
      feedback: '일반항과 끝값을 다시 확인해 보세요.',
      feedback2: '시그마의 아래첨자는 시작값, 위첨자는 끝값입니다. 일반항에서 몇 배수인지, 어디까지 가는지 살펴보세요.',
    },
    2: {
      keywords: ['3', '7', '11', '15', '19', '23', '27', '31'],
      feedback: 'Σ 기호를 풀어서 각 항을 나열했나요? k에 1부터 끝값까지 차례로 대입해 보세요.',
      feedback2: 'k=1일 때, k=2일 때... 이렇게 차례대로 값을 구해서 더한 형태로 나타내세요.',
    },
    3: {
      keywords: ['25', '더하기', '더하', '+', 'Σ'],
      feedback: '시그마의 덧셈·뺄셈 성질을 사용했나요? 주어진 Σa_k와 Σb_k 값을 확인해 보세요.',
      feedback2: 'Σ(a_k + b_k) = Σa_k + Σb_k 형태로 쪼개서 계산하세요.',
    },
    4: {
      keywords: ['합', '계산', 'k'],
      feedback: '시그마 기호를 풀어서 각 항을 구했나요? 마지막까지 더했는지 확인하세요.',
      feedback2: '각 항을 차례대로 계산한 뒤, 모두 더해서 최종 답을 구하세요.',
    },
    5: {
      keywords: ['합', 'k', '계산'],
      feedback: '두 수열의 합 관계식을 다시 읽어 보세요. 어떤 식을 구하는지 확인했나요?',
      feedback2: '주어진 조건들을 이용해서 단계별로 계산해 보세요.',
    },
    6: {
      keywords: ['상수', 'k', '등식'],
      feedback: '시그마 식을 계산한 결과가 주어진 값과 같은지 확인해 보세요.',
      feedback2: '시그마를 풀어서 각 항을 구한 뒤, 합이 주어진 값이 되도록 하는 상수를 구하세요.',
    },
  };

  return answers[problemNum] || { keywords: [], feedback: '', feedback2: '' };
}

// 인식된 텍스트가 정답과 일치하는지 확인
function checkCorrect(recognized, answer) {
  const text = recognized.toLowerCase();
  // 최소 2개 이상의 핵심 키워드 포함 여부로 정답 판정
  const matchCount = answer.keywords.filter((kw) =>
    text.includes(kw.toLowerCase())
  ).length;

  return matchCount >= 2;
}
