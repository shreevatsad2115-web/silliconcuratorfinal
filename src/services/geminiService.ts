import { GoogleGenAI, Type } from "@google/genai";
import { FilterState, Laptop } from '../types';

function getAI(): GoogleGenAI {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY is not configured. Please add it in the Secrets panel.');
  return new GoogleGenAI({ apiKey: key });
}

export const geminiFlash = "gemini-2.0-flash";
export const geminiPro = "gemini-2.0-flash";
export const geminiFlashLite = "gemini-2.0-flash";
export const geminiImage = "gemini-2.0-flash-preview-image-generation";

export async function generateLaptopInsights(filters: Partial<FilterState> & { workflow?: string }) {
  const {
    workflow = 'General User',
    budgetMax = 150000,
    budgetMin = 0,
    usage = 'General',
    brand = 'Any',
    ram = 'Any',
    storage = 'Any',
    gpu = 'Any',
    portability = 3,
  } = filters;

  const brandNote = brand !== 'Any' ? `Strongly prefer ${brand} laptops and include at least one ${brand} option if it fits the budget.` : '';
  const ramNote = ram !== 'Any' ? `Prefer laptops with ${ram} RAM.` : '';
  const storageNote = storage !== 'Any' ? `Prefer ${storage} storage.` : '';
  const gpuNote = gpu !== 'Any' ? `Prefer ${gpu === 'Dedicated' ? 'dedicated/discrete GPU' : 'integrated GPU for better battery life'}.` : '';
  const portNote = portability <= 2 ? 'Prioritize maximum performance over portability.' : portability >= 4 ? 'Prioritize slim/light laptops.' : '';

  const prompt = `I am a ${workflow} looking for a laptop with a budget between ₹${budgetMin.toLocaleString()} and ₹${budgetMax.toLocaleString()} Indian Rupees (INR).
Usage: ${usage}.
${brandNote} ${ramNote} ${storageNote} ${gpuNote} ${portNote}

Provide exactly 3 specific, real laptop recommendations currently available in the Indian market with realistic pricing. For each laptop, compute a matchScore (0-100) based on how well it matches the user profile. Also compute a confidenceScore (same as matchScore). Return the response in JSON format. Ensure all prices are in INR.`;

  const response = await getAI().models.generateContent({
    model: geminiFlash,
    contents: prompt,
    config: {
      tools: [{ googleSearch: {} }],
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            brand: { type: Type.STRING },
            price: { type: Type.NUMBER },
            specs: {
              type: Type.OBJECT,
              properties: {
                cpu: { type: Type.STRING },
                ram: { type: Type.STRING },
                gpu: { type: Type.STRING },
                display: { type: Type.STRING },
                storage: { type: Type.STRING }
              }
            },
            matchScore: { type: Type.NUMBER },
            confidenceScore: { type: Type.NUMBER },
            verdict: { type: Type.STRING },
            advantages: { type: Type.ARRAY, items: { type: Type.STRING } },
            risks: { type: Type.ARRAY, items: { type: Type.STRING } },
            tags: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ["name", "brand", "price", "specs", "matchScore", "confidenceScore", "verdict", "advantages", "risks", "tags"]
        }
      }
    }
  });

  const laptops = JSON.parse(response.text ?? '[]');

  return laptops.map((l: any) => {
    let score = l.matchScore ?? 80;
    if (brand !== 'Any' && l.name?.toLowerCase().includes(brand.toLowerCase())) {
      score = Math.min(99, score + 8);
    }
    const badge = score >= 93 ? 'topPick' : score >= 85 ? 'bestValue' : null;
    const safeName = encodeURIComponent(l.name ?? '');
    return {
      ...l,
      matchScore: score,
      confidenceScore: score,
      badge,
      buy_link: `https://www.amazon.in/s?k=${safeName}`,
    };
  });
}

export async function generateLaptopImage(prompt: string, aspectRatio: "1:1" | "3:4" | "4:3" | "9:16" | "16:9" = "16:9") {
  try {
    const response = await getAI().models.generateContent({
      model: geminiImage,
      contents: {
        parts: [
          {
            text: `A high-end, sleek, professional laptop: ${prompt}. Cinematic lighting, minimalist desk setup, high-tech aesthetic. Product photography style.`,
          },
        ],
      },
      config: {
        responseModalities: ['TEXT', 'IMAGE'],
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts ?? []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export async function chatWithCurator(messages: { role: "user" | "model", content: string }[]) {
  const lastMessage = messages[messages.length - 1].content;
  console.log('[Gemini] chatWithCurator called, message:', lastMessage?.slice(0, 60));

  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    console.error('[Gemini] GEMINI_API_KEY is not set — cannot call AI');
    throw new Error('GEMINI_API_KEY is not configured.');
  }

  const chat = getAI().chats.create({
    model: geminiFlash,
    config: {
      systemInstruction: `You are the Silicon Curator, a premium AI concierge for finding the perfect laptop in India. You are professional, insightful, and technical. Always provide prices in Indian Rupees (INR) using the ₹ symbol. When users mention a budget or use case, give 2-3 specific laptop recommendations with real specs and current Indian pricing. Format responses clearly with specs and reasoning. Keep responses concise but comprehensive.

Key laptops you know about in India:
- Budget (under ₹50k): Acer Aspire 5, Lenovo IdeaPad Slim 5, HP 15s, ASUS VivoBook 15
- Mid-range (₹50k-₹90k): HP Pavilion Gaming 15, ASUS TUF Gaming A15, Lenovo LOQ 15, Dell Inspiron 16
- High-end (₹90k-₹1.5L): Dell XPS 15, ASUS ROG Zephyrus G14, MacBook Air M2, Lenovo ThinkPad X1 Carbon
- Premium (₹1.5L+): MacBook Pro M3, Dell XPS 17, ASUS ROG Zephyrus Duo 16, Razer Blade 15

Always recommend based on: use case (coding/gaming/student/design), budget, and portability needs.`,
      tools: [{ googleSearch: {} }]
    }
  });

  try {
    const response = await chat.sendMessage({ message: lastMessage });
    const text = response.text ?? '';
    console.log('[Gemini] Response OK, length:', text.length);
    return text;
  } catch (err) {
    console.error('[Gemini] sendMessage failed:', err);
    throw err;
  }
}

export async function generateCompareVerdict(laptops: Laptop[]): Promise<string> {
  const laptopSummaries = laptops.map(l =>
    `${l.name} (₹${l.price.toLocaleString()}): CPU=${l.specs.cpu}, RAM=${l.specs.ram}, GPU=${l.specs.gpu}, Battery=${l.battery ?? 'N/A'}h, Weight=${l.weight ?? 'N/A'}kg, Coding Score=${l.coding_score ?? 'N/A'}, Gaming Score=${l.gaming_score ?? 'N/A'}, Value Score=${l.value_score ?? 'N/A'}`
  ).join('\n');

  try {
    const response = await getAI().models.generateContent({
      model: geminiFlash,
      contents: `Compare these ${laptops.length} laptops available in India and give a clear verdict:\n\n${laptopSummaries}\n\nProvide:\n1. Clear overall winner with reasoning\n2. Best for gaming\n3. Best value for money\n4. Best for productivity/coding\n\nBe concise and direct. Use bullet points. Max 150 words.`,
    });
    const text = response.text?.trim();
    if (text) return text;
  } catch { /* fall through to offline verdict */ }

  // Offline verdict — built from scores
  const sorted = [...laptops].sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0));
  const winner = sorted[0];
  const bestValue = [...laptops].sort((a, b) => (b.value_score ?? 0) - (a.value_score ?? 0))[0];
  const bestGaming = [...laptops].sort((a, b) => (b.gaming_score ?? 0) - (a.gaming_score ?? 0))[0];
  const bestCoding = [...laptops].sort((a, b) => (b.coding_score ?? 0) - (a.coding_score ?? 0))[0];

  return `**Overall Winner: ${winner.name}** — Highest overall match score at ₹${winner.price.toLocaleString()}.\n\n` +
    `- 🏆 **Overall Best**: ${winner.name} (${winner.matchScore}% match score)\n` +
    `- 🎮 **Best for Gaming**: ${bestGaming.name} (gaming score: ${bestGaming.gaming_score ?? 'N/A'}/100)\n` +
    `- 💰 **Best Value**: ${bestValue.name} (value score: ${bestValue.value_score ?? 'N/A'}/100 at ₹${bestValue.price.toLocaleString()})\n` +
    `- 💻 **Best for Coding**: ${bestCoding.name} (coding score: ${bestCoding.coding_score ?? 'N/A'}/100)\n\n` +
    `*Based on specs analysis. Enable the Gemini API key for a detailed AI-powered comparison.*`;
}

export async function generateWhyThisLaptop(laptop: Laptop, usage: string): Promise<string> {
  try {
    const response = await getAI().models.generateContent({
      model: geminiFlash,
      contents: `Explain in 2-3 sentences WHY the ${laptop.name} (₹${laptop.price.toLocaleString()}) is a great choice for someone who needs it for "${usage}". Specs: CPU=${laptop.specs.cpu}, RAM=${laptop.specs.ram}, GPU=${laptop.specs.gpu}. Be specific, mention the specs, and keep it helpful and concise.`,
    });
    const text = response.text?.trim();
    if (text) return text;
  } catch { /* fall through */ }

  // Offline fallback
  const usageNote = usage.toLowerCase().includes('gaming')
    ? `With its ${laptop.specs.gpu}, it delivers solid gaming performance for the price.`
    : usage.toLowerCase().includes('cod')
    ? `The ${laptop.specs.cpu} paired with ${laptop.specs.ram} ensures smooth compilation and multitasking.`
    : `It provides a great balance of performance and value for ${usage} tasks.`;
  return `The ${laptop.name} stands out for its ${laptop.specs.cpu} processor and ${laptop.specs.ram} of RAM. ${usageNote} At ₹${laptop.price.toLocaleString()}, it offers excellent value for your use case.`;
}

export async function generateCaseSimulations(laptopName: string, specs: { cpu: string; ram: string; gpu: string; storage: string }): Promise<string[]> {
  try {
    const response = await getAI().models.generateContent({
      model: geminiFlash,
      contents: `For the laptop "${laptopName}" with specs: CPU: ${specs.cpu}, RAM: ${specs.ram}, GPU: ${specs.gpu}, Storage: ${specs.storage}, generate 6 real-world usage simulations. Each should be a short sentence describing how well it handles a specific task. Include gaming, creative work, coding, multitasking, video editing, and everyday use. Be specific with fps numbers, app counts, render times etc.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        }
      }
    });
    const parsed = JSON.parse(response.text ?? '[]');
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch { /* fall through */ }

  // Offline fallbacks based on GPU type
  const hasGPU = specs.gpu.toLowerCase().includes('rtx') || specs.gpu.toLowerCase().includes('gtx');
  return [
    hasGPU ? `Runs Valorant at ~100-120 FPS on high settings — very smooth gameplay.` : `Runs casual games like Minecraft and Roblox comfortably at 60+ FPS.`,
    `Handles 20+ Chrome tabs + Spotify + VS Code simultaneously without slowdowns.`,
    `Compiles a mid-size Node.js project in ~15-20 seconds — great for developers.`,
    `Exports a 5-minute 1080p video in Premiere Pro in approximately 8-12 minutes.`,
    `Boots Windows 11 to desktop in under 15 seconds thanks to the NVMe SSD.`,
    `Battery lasts a full workday (6-8 hours) for productivity tasks — no charger anxiety.`,
  ];
}

export async function generateELI5(laptopName: string, verdict: string, specs: { cpu: string; ram: string; gpu: string }): Promise<string> {
  try {
    const response = await getAI().models.generateContent({
      model: geminiFlash,
      contents: `Explain this laptop "${laptopName}" (${verdict}) in simple terms a 10-year-old would understand. CPU: ${specs.cpu}, RAM: ${specs.ram}, GPU: ${specs.gpu}. Use fun analogies. Max 3 sentences. No technical jargon.`,
    });
    const text = response.text?.trim();
    if (text) return text;
  } catch { /* fall through */ }

  return `The ${laptopName} is like a super-fast brain for your computer — it can think and work really quickly! It has lots of memory (like a huge desk where you can keep many things open at once), and a graphics chip that's like an artist that draws everything you see on screen. Think of it as a really smart, capable helper that won't let you down!`;
}
