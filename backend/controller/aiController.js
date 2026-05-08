import express from "express";
const router = express.Router();
import dotenv from "dotenv";
import { translate } from "@vitalets/google-translate-api";
import axios from "axios";
import { readFile } from "node:fs/promises";
dotenv.config();
const HF_TOKEN = process.env.HF_TOKEN;
const NVIDIA_API_KEY = process.env.NVIDIA_API_KEY;
async function detectLanguage(text) {
  try {
    const result = await translate(text);
    return result.raw?.src || "unknown";
  } catch (err) {
    console.error("Detection error:", err);
    return "unknown";
  }
}
async function translateText(text, targetLang) {
  try {
    const result = await translate(text, { to: targetLang });
    return result.text;
  } catch (err) {
    console.error("Translation error:", err);
    return null;
  }
}

router.post("/ai/translate", async (req, res) => {
  try {
    const { message, targetLanguage } = req.body;

    if (!message || !targetLanguage) {
      return res.status(400).json({ error: "Missing fields" });
    }

    const result = await translate(message, { to: targetLanguage });

    res.json({
      translated_text: result.text,
    });
  } catch (err) {
    console.error("Translation error:", err);
    res.status(500).json({ error: "Translation failed" });
  }
});

export async function summarizeEnglish(text) {
  try {
    const response = await axios.post(
      "https://router.huggingface.co/hf-inference/models/sshleifer/distilbart-cnn-12-6",
      {
        inputs: text,
        parameters: {
          max_length: 130,
          min_length: 30,
          do_sample: false,
        },
      },
      {
        headers: {
          Authorization: `Bearer ${HF_TOKEN}`,
          "Content-Type": "application/json",
        },
        timeout: 30000,
      },
    );

    const summary = response.data[0]?.summary_text;

    return summary || null;
  } catch (err) {
    console.error("HF Summarization error:", err.response?.data || err.message);
    return null;
  }
}
router.post("/ai/summarize", async (req, res) => {
  try {
    const { message } = req.body;

    if (!message) {
      return res.status(400).json({ error: "Missing message" });
    }

    // STEP 1 → Translate to English
    const english = await translate(message, { to: "en" });

    // STEP 2 → Summarize
    const englishSummary = await summarizeEnglish(english.text);

    if (!englishSummary) {
      return res.json({
        summary: "⚠️ Summary service temporarily unavailable.",
      });
    }

    res.json({
      summary: englishSummary, // 🔥 Always English
    });
  } catch (err) {
    console.error("Summarize error:", err);
    res.status(500).json({ error: "Summarization failed" });
  }
});
router.post("/ai/translate-summarize", async (req, res) => {
  try {
    const { message, targetLanguage } = req.body;

    if (!message || !targetLanguage) {
      return res.status(400).json({ error: "Missing fields" });
    }

    // STEP 1 → Translate to English
    const english = await translate(message, { to: "en" });

    // STEP 2 → Summarize in English
    const englishSummary = await summarizeEnglish(english.text);

    if (!englishSummary) {
      return res.status(500).json({ error: "Summarization failed" });
    }

    // STEP 3 → Translate summary back
    const final = await translate(englishSummary, {
      to: targetLanguage,
    });

    res.json({
      summary: final.text,
    });
  } catch (err) {
    console.error("Summarize pipeline error:", err);
    res.status(500).json({ error: "Summarization failed" });
  }
});

router.post("/ai/chat", async (req, res) => {
  try {
    const { prompt } = req.body;

    const response = await fetch("http://localhost:11434/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "phi3:3.8b",
        prompt,
        stream: false,
        temperature: 0.7,
        top_p: 0.9,
        num_predict: 300,
      }),
    });

    const data = await response.json();

    res.json({ reply: data.response });
  } catch (err) {
    console.error("Ollama error:", err);
    res.status(500).json({ message: "AI failed" });
  }
});

router.post("/ai/chat/cloud", async (req, res) => {
  try {
    const { prompt } = req.body;
    const invokeUrl = "https://integrate.api.nvidia.com/v1/chat/completions";

    const response = await axios.post(
      invokeUrl,
      {
        model: "meta/llama-4-maverick-17b-128e-instruct",
        messages: [{ role: "user", content: prompt }], // NVIDIA uses Chat format
        max_tokens: 512,
        temperature: 0.7,
        top_p: 0.9,
        stream: false,
      },
      {
        headers: {
          Authorization: `Bearer ${NVIDIA_API_KEY}`, // Use env variables for security
          "Content-Type": "application/json",
          Accept: "application/json",
        },
      },
    );

    // NVIDIA response follows the OpenAI format: data.choices[0].message.content
    const reply = response.data.choices[0].message.content;

    res.json({ reply: reply });
  } catch (err) {
    // Better error logging to see what NVIDIA returned
    console.error(
      "NVIDIA API error:",
      err.response ? err.response.data : err.message,
    );
    res.status(500).json({ message: "AI failed to respond" });
  }
});

export default router;
