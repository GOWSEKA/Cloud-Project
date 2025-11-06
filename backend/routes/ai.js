require('dotenv').config();
const express = require('express');
const router = express.Router();
const multer = require('multer');
const fs = require('fs');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');

// Multer setup
const upload = multer({ dest: 'uploads/' });

// Helper to read file content
async function readFileContent(file) {
  const ext = file.originalname.split('.').pop().toLowerCase();
  const dataBuffer = fs.readFileSync(file.path);
  let text = '';

  if (ext === 'pdf') {
    const pdfData = await pdfParse(dataBuffer);
    text = pdfData.text;
  } else if (ext === 'docx') {
    const result = await mammoth.extractRawText({ buffer: dataBuffer });
    text = result.value;
  } else {
    text = dataBuffer.toString();
  }

  fs.unlinkSync(file.path);
  return text;
}

// ✅ Enhanced Summarize endpoint — supports file, text, AND topic
router.post('/summarize', upload.single('file'), async (req, res) => {
  try {
    let prompt = '';

    if (req.file) {
      // Handle file upload
      const fileText = await readFileContent(req.file);
      if (fileText.length < 50) {
        return res.status(400).json({ error: 'File content too short to summarize' });
      }
      prompt = `Summarize the following text in a clear, concise paragraph (3-5 sentences). Focus on key points only:\n\n${fileText}`;
    } 
    else if (req.body.text) {
      // Handle long pasted text
      const longText = req.body.text.trim();
      if (longText.length < 50) {
        return res.status(400).json({ error: 'Text too short to summarize' });
      }
      prompt = `Summarize the following text in a clear, concise paragraph (3-5 sentences). Focus on key points only:\n\n${longText}`;
    } 
    else if (req.body.topic) {
      // Handle short topic query (e.g., "fog computing")
      const topic = req.body.topic.trim();
      if (!topic) {
        return res.status(400).json({ error: 'Topic cannot be empty' });
      }
      prompt = `Provide a clear, concise summary of "${topic}" in 3-5 sentences for a student studying the topic.`;
    } 
    else {
      return res.status(400).json({ error: 'No file, text, or topic provided' });
    }

    // 🔧 FIXED: Removed trailing spaces in URL
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'http://localhost:3000',
        'X-Title': 'Academic Summarizer'
      },
      body: JSON.stringify({
        model: 'mistralai/mistral-7b-instruct:free',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.3
      })
    });

    const data = await response.json();
    if (!response.ok) {
      console.error('OpenRouter error:', data);
      return res.status(500).json({ error: data.error?.message || 'Summarization failed' });
    }

    const summary = data.choices[0].message.content.trim();
    res.json({ summary });

  } catch (err) {
    console.error('Summarize Error:', err);
    res.status(500).json({ error: 'Failed to summarize' });
  }
});

// ✅ OpenRouter Quiz Endpoint (with URL fix)
router.post('/quiz', upload.single('file'), async (req, res) => {
  try {
    let userInstruction = '';

    if (req.file) {
      const fileText = await readFileContent(req.file);
      userInstruction = `Generate exactly 5 multiple-choice questions based on:\n\n${fileText}`;
    } else if (req.body.text) {
      userInstruction = `Generate exactly 5 multiple-choice questions based on:\n\n${req.body.text}`;
    } else if (req.body.topic) {
      userInstruction = `Generate exactly 5 multiple-choice questions about: "${req.body.topic}"`;
    } else {
      return res.status(400).json({ error: 'No input provided' });
    }

    const prompt = `${userInstruction}

Respond ONLY with a JSON array in this exact format:
[{"question":"...","options":["A) ...","B) ...","C) ...","D) ..."],"answer":"A) ..."}]

Do not include any other text.`;

    // 🔧 FIXED: Removed trailing spaces in URL
    const openRouterRes = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'http://localhost:3000',
        'X-Title': 'Academic Quiz Generator'
      },
      body: JSON.stringify({
        model: 'mistralai/mistral-7b-instruct:free',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.3
      })
    });

    const data = await openRouterRes.json();

    if (!openRouterRes.ok) {
      console.error('OpenRouter Error:', data);
      return res.status(500).json({ error: data.error?.message || 'Failed to generate quiz' });
    }

    let content = data.choices[0].message.content.trim();

    // Remove markdown
    if (content.startsWith('```json')) {
      content = content.substring(7, content.length - 3).trim();
    } else if (content.startsWith('```')) {
      content = content.substring(3, content.length - 3).trim();
    }

    let quiz;
    try {
      quiz = JSON.parse(content);
    } catch (e) {
      console.error('Invalid JSON:', content);
      return res.status(500).json({ error: 'Model returned invalid JSON' });
    }

    if (!Array.isArray(quiz) || quiz.length === 0) {
      return res.status(500).json({ error: 'Generated quiz is empty' });
    }

    res.json({ quiz });

  } catch (err) {
    console.error('Quiz Generation Error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;