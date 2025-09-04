import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export interface FootballQuestion {
  playerName: string;
  playerImageUrl: string;
  options: string[];
  correctAnswerIndex: number;
}

const responseSchema = {
  type: Type.OBJECT,
  properties: {
    playerName: {
      type: Type.STRING,
      description: "Full name of the correct world-famous football player.",
    },
    playerImageUrl: {
      type: Type.STRING,
      description: "A publicly accessible, hotlink-able URL for a portrait image of the player.",
    },
    options: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "An array of four names, containing the correct player and three other distinct, famous football players as distractors.",
    },
    correctAnswerIndex: {
      type: Type.INTEGER,
      description: "The 0-based index in the 'options' array that corresponds to the correct answer.",
    },
  },
  required: ["playerName", "playerImageUrl", "options", "correctAnswerIndex"],
};

export const generateFootballQuestion = async (): Promise<FootballQuestion> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: "Generate a multiple-choice trivia question about a world-famous football player. Provide the player's name, a public image URL, four options (one correct, three distractors), and the index of the correct answer.",
      config: {
        responseMimeType: "application/json",
        responseSchema: responseSchema,
      },
    });

    const jsonString = response.text.trim();
    const parsed = JSON.parse(jsonString);

    if (
        parsed.playerName &&
        parsed.playerImageUrl &&
        Array.isArray(parsed.options) &&
        parsed.options.length === 4 &&
        typeof parsed.correctAnswerIndex === 'number'
    ) {
      return parsed;
    } else {
      console.error("Invalid response structure from Gemini API", parsed);
      throw new Error("Invalid response structure from Gemini API");
    }
  } catch (error) {
    console.error("Error calling Gemini API:", error);
    // Provide a fallback for a smoother user experience in case of API failure.
    return {
      playerName: "Lionel Messi",
      playerImageUrl: "https://upload.wikimedia.org/wikipedia/commons/b/b4/Lionel-Messi-Argentina-2022-FIFA-World-Cup_%28cropped%29.jpg",
      options: ["Cristiano Ronaldo", "Neymar Jr.", "Lionel Messi", "Kylian Mbappé"],
      correctAnswerIndex: 2,
    };
  }
};