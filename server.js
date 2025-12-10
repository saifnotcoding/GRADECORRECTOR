import express from 'express';
import cors from 'cors';

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json({ limit: '50mb' }));

app.post('/api/scan', async (req, res) => {
  try {
    const { image } = req.body;

    if (!image) {
      return res.status(400).json({ error: "No image provided" });
    }

    const apiKey = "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";
    
    // Prepare the image URL (data URL format for inline base64)
    const imageUrl = image.startsWith('data:') ? image : `data:image/jpeg;base64,${image}`;

    console.log('Sending request to OpenRouter...');

    // OpenRouter API request
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "http://localhost:5173",
        "X-Title": "GradeSnap AI"
      },
      body: JSON.stringify({
        model: "amazon/nova-2-lite-v1:free",
        messages: [
          {
            role: "user",
            content: [
              {
                type: "image_url",
                image_url: {
                  url: imageUrl
                }
              },
              {
                type: "text",
                text: `Analyze this image of a multiple-choice answer sheet. 
1. Identify the marked answers for each question number. Look for filled bubbles, checks, or X marks.
2. Attempt to read the Student Name and Student ID if written or bubbled in.
3. Return the result in STRICT JSON format with this structure:
{
  "studentId": "string or null",
  "studentName": "string or null",
  "results": [
    {"questionNumber": "1", "option": "A"},
    {"questionNumber": "2", "option": "B"}
  ]
}

Return ONLY the JSON object, no markdown formatting.`
              }
            ]
          }
        ],
        temperature: 0.1,
        response_format: { type: "json_object" }
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('OpenRouter error:', errorText);
      return res.status(500).json({ error: `OpenRouter API error: ${response.status}` });
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    
    if (!content) {
      console.error('No content in response:', data);
      return res.status(500).json({ error: "No response content from OpenRouter" });
    }

    console.log('Raw response:', content);

    // Parse the JSON response
    let text = content.trim();
    text = text.replace(/```json/g, "").replace(/```/g, "").trim();
    const rawResult = JSON.parse(text);

    console.log('Parsed result:', rawResult);

    res.json(rawResult);

  } catch (error) {
    console.error("Scan Error:", error);
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 API Server running on http://localhost:${PORT}`);
  console.log(`📸 Ready to scan answer sheets!`);
});
