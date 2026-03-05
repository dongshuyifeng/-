import { GoogleGenAI, Modality, ThinkingLevel, VideoGenerationReferenceType } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;

export function getAIInstance() {
  if (!apiKey) {
    throw new Error("Gemini API key is missing. Please configure it in the Secrets panel.");
  }
  return new GoogleGenAI({ apiKey });
}

export async function* getGeminiResponseStream(
  systemInstruction: string,
  history: { role: 'user' | 'model'; parts: { text: string }[] }[],
  message: string,
  useSearch = false,
  useThinking = false
) {
  const ai = getAIInstance();
  
  const config: any = {
    systemInstruction,
  };

  if (useSearch) {
    config.tools = [{ googleSearch: {} }];
  }

  if (useThinking) {
    config.thinkingConfig = { thinkingLevel: ThinkingLevel.HIGH };
  }

  const chat = ai.chats.create({
    model: useThinking ? "gemini-3.1-pro-preview" : "gemini-3.1-flash-lite-preview",
    config,
    history: history,
  });

  const result = await chat.sendMessageStream({ message });
  for await (const chunk of result) {
    yield chunk;
  }
}

export async function generateImage(prompt: string, aspectRatio: string = "1:1", model: "gemini-3.1-flash-image-preview" | "gemini-3-pro-image-preview" | "gemini-2.5-flash-image" = "gemini-3-pro-image-preview") {
  const ai = getAIInstance();
  const response = await ai.models.generateContent({
    model,
    contents: { parts: [{ text: prompt }] },
    config: {
      imageConfig: {
        aspectRatio: aspectRatio as any,
        imageSize: model === "gemini-2.5-flash-image" ? undefined : "1K"
      }
    }
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  return null;
}

export async function generateVideo(prompt: string, imageBase64?: string, aspectRatio: '16:9' | '9:16' = '16:9') {
  const ai = getAIInstance();
  
  const payload: any = {
    model: 'veo-3.1-fast-generate-preview',
    prompt,
    config: {
      numberOfVideos: 1,
      resolution: '720p',
      aspectRatio
    }
  };

  if (imageBase64) {
    payload.image = {
      imageBytes: imageBase64.split(',')[1],
      mimeType: 'image/png'
    };
  }

  let operation = await ai.models.generateVideos(payload);

  while (!operation.done) {
    await new Promise(resolve => setTimeout(resolve, 5000));
    operation = await ai.operations.getVideosOperation({ operation: operation });
  }

  const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
  if (!downloadLink) return null;

  // To fetch the video, append the Gemini API key to the `x-goog-api-key` header.
  const videoResponse = await fetch(downloadLink, {
    method: 'GET',
    headers: {
      'x-goog-api-key': apiKey!,
    },
  });

  if (!videoResponse.ok) throw new Error(`Failed to fetch video: ${videoResponse.statusText}`);

  const blob = await videoResponse.blob();
  return URL.createObjectURL(blob);
}

export async function textToSpeech(text: string) {
  const ai = getAIInstance();
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Kore' },
        },
      },
    },
  });

  return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
}

export async function transcribeAudio(base64Audio: string) {
  const ai = getAIInstance();
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [
      {
        parts: [
          {
            inlineData: {
              mimeType: "audio/wav",
              data: base64Audio
            }
          },
          { text: "请将这段音频转录为文字。如果是中文，请输出中文。" }
        ]
      }
    ]
  });

  return response.text;
}

export async function generateNewScenario(role: string) {
  const ai = getAIInstance();
  const response = await ai.models.generateContent({
    model: "gemini-3.1-flash-lite-preview",
    contents: [{ text: `请为医疗保险专业的学生生成一个新的模拟实务案例。
角色类型：${role}
要求：
1. 提供一个具体的实务背景描述。
2. 设定一个核心挑战。
3. 列出3个关键知识点。
4. 提供专家标准解决方案。
5. 生成一个适合该场景的 AI 系统指令（System Instruction）和初始欢迎语（Initial Message）。

请以 JSON 格式输出，包含以下字段：
{
  "title": "案例标题",
  "description": "简短描述",
  "background": "背景详情",
  "challenge": "核心挑战",
  "keyPoints": ["知识点1", "知识点2", "知识点3"],
  "expertSolution": "解决方案",
  "systemInstruction": "AI角色指令",
  "initialMessage": "初始欢迎语"
}` }],
    config: {
      responseMimeType: "application/json"
    }
  });

  return JSON.parse(response.text || '{}');
}
