/**
 * Cloudflare Workers 함수
 * 학생 답안을 채점하고 Gemini로 피드백 생성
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
      const { problemNum, imageBase64, studentAnswer, round } = await request.json();

      if (!problemNum) {
        return new Response(JSON.stringify({ error: 'Missing problemNum' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      let answer = studentAnswer;

      // 사진이 제공된 경우 먼저 Gemini Vision으로 인식
      if (imageBase64) {
        answer = await recognizeHandwriting(imageBase64, env.GEMINI_API_KEY);
        if (!answer) {
          return new Response(JSON.stringify({ error: 'Failed to recognize handwriting' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' },
          });
        }
      }

      if (!answer) {
        return new Response(JSON.stringify({ error: 'Missing imageBase64 or studentAnswer' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      // 채점
      const isCorrect = checkAnswer(problemNum, answer);

      // 피드백 생성
      let feedback = '';
      if (isCorrect) {
        feedback = '정답입니다! 잘했어요.';
      } else {
        // Gemini로 구체적인 피드백 생성
        feedback = await generateFeedback(
          problemNum,
          answer,
          round || 1,
          env.GEMINI_API_KEY
        );
      }

      return new Response(JSON.stringify({
        recognized: answer,
        isCorrect,
        feedback,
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

// Gemini Vision으로 손글씨 인식
async function recognizeHandwriting(imageBase64, apiKey) {
  try {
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
                  text: '이 사진에 보이는 수학 풀이의 손글씨를 모두 텍스트로 읽어주세요. 기호(Σ, →, =, +, -, *, /, 괄호 등)도 모두 포함하세요. 수식 기호는 정확하게 변환하세요. 예: 시그마는 Σ 또는 sigma, 화살표는 →',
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
            maxOutputTokens: 300,
          },
        }),
      }
    );

    if (!response.ok) {
      console.error(`Gemini API error: ${response.status}`);
      return null;
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return text.trim() || null;
  } catch (error) {
    console.error('Recognition error:', error);
    return null;
  }
}

// 학생 답안이 정답인지 확인
function checkAnswer(problemNum, studentAnswer) {
  const answer = studentAnswer.toLowerCase().trim();

  switch (problemNum) {
    case 1:
      return /σ|∑/.test(answer) && /k/.test(answer) && (/33|3k/.test(answer) || /10|k\(k\+1\)/.test(answer));
    case 2:
      return /\+/.test(answer) && /3|7|11/.test(answer);
    case 3:
      return /25|-5|더하기|뺄셈|합/.test(answer);
    case 4:
      return /55|합/.test(answer);
    case 5:
      return /합|σ|∑|계산/.test(answer);
    case 6:
      return /상수|=|c/.test(answer);
    default:
      return false;
  }
}

// Gemini로 구체적인 피드백 생성
async function generateFeedback(problemNum, studentAnswer, round, apiKey) {
  const problem = getProblemInfo(problemNum);
  const prompt = buildFeedbackPrompt(problemNum, problem, studentAnswer, round);

  try {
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
                  text: prompt,
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 200,
          },
        }),
      }
    );

    if (!response.ok) {
      throw new Error(`Gemini API error: ${response.status}`);
    }

    const data = await response.json();
    const feedback = data.candidates?.[0]?.content?.parts?.[0]?.text || '다시 풀어보세요.';
    return feedback.trim();
  } catch (error) {
    console.error('Feedback generation error:', error);
    return '다시 풀어보세요.';
  }
}

// 문제별 정보
function getProblemInfo(problemNum) {
  const problems = {
    1: {
      title: '시그마 기호로 나타내기',
      description: '(1) 3 + 6 + 9 + ... + 99\n(2) 1/(1·2) + 1/(2·3) + ... + 1/(10·11)',
      expectedFormat: 'Σ(k=범위) 일반항',
    },
    2: {
      title: '시그마 기호를 풀어쓰기',
      description: '각 항을 나열한 형태로 나타내기',
      expectedFormat: '항1 + 항2 + ... + 항n',
    },
    3: {
      title: '시그마 성질 이용',
      description: 'Σa_k = 10, Σb_k = 15일 때',
      expectedFormat: '수치적 답 (예: 25, -5)',
    },
    4: {
      title: '시그마로 합 구하기',
      description: 'Σ(k=1→10) k',
      expectedFormat: '수치적 답 (예: 55)',
    },
    5: {
      title: '중단원 마무리',
      description: '두 수열의 합 관계식',
      expectedFormat: '식 또는 수치적 답',
    },
    6: {
      title: '상수 구하기',
      description: 'Σ(k=1→n) (2k + c) = 120',
      expectedFormat: '상수값 (예: c = 5)',
    },
  };

  return problems[problemNum] || { title: '', description: '', expectedFormat: '' };
}

// 피드백 프롬프트 작성
function buildFeedbackPrompt(problemNum, problem, studentAnswer, round) {
  if (round === 1) {
    return `
학생이 수학 문제를 풀었습니다.

문제: ${problem.title}
${problem.description}

학생의 답안: "${studentAnswer}"

예상 형식: ${problem.expectedFormat}

학생의 답안이 틀렸을 때, **어떤 부분이 틀렸는지만** 짧게 지적해주세요. (1-2문장)
정답이나 풀이 과정은 알려주지 마세요.
학생이 스스로 다시 풀 수 있도록 유도하세요.

예시:
- "시그마 기호는 없네요. 일반항 3k는 맞는데, 끝값을 다시 확인해보세요."
- "항이 부족합니다. k에 1부터 끝값까지 차례로 대입해보세요."

피드백:`;
  } else {
    // 2라운드: 올바른 접근법 안내
    return `
학생이 수학 문제를 두 번 풀었는데 모두 틀렸습니다.

문제: ${problem.title}
${problem.description}

학생의 두 번째 답안: "${studentAnswer}"

예상 형식: ${problem.expectedFormat}

이번에는 **올바른 접근법만** 짧게 안내해주세요. (1-2문장)
여전히 정답은 알려주지 마세요.

예시:
- "시그마의 아래첨자는 시작값, 위첨자는 끝값입니다. 일반항에서 몇 배수인지, 어디까지 가는지 확인해보세요."
- "각 항을 차례대로 계산한 후 모두 더해서 최종 답을 구해보세요."

접근법 안내:`;
  }
}
