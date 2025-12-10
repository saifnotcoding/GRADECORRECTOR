// Vercel Serverless Function Handler using OpenRouter API
export default async function handler(req: Request) {
  if (req.method !== 'POST') {
    return new Response("Method not allowed", { status: 405 });
  }

  try {
    const { image } = await req.json();

    if (!image) {
      return new Response(JSON.stringify({ error: "No image provided" }), { status: 400 });
    }

    const apiKey = process.env.API_KEY || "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";
    
    // Prepare the image URL (data URL format for inline base64)
    const imageUrl = image.startsWith('data:') ? image : `data:image/jpeg;base64,${image}`;

    // OpenRouter API request
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://gradesnap-ai.vercel.app", // Optional: your site URL
        "X-Title": "GradeSnap AI" // Optional: your app name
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
      const errorData = await response.json();
      throw new Error(errorData.error?.message || "OpenRouter API request failed");
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    
    if (!content) {
      throw new Error("No response content from OpenRouter");
    }

    // Parse the JSON response
    let text = content.trim();
    text = text.replace(/```json/g, "").replace(/```/g, "").trim();
    const rawResult = JSON.parse(text);

    return new Response(JSON.stringify(rawResult), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });

  } catch (error: any) {
    console.error("Scan Error:", error);
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
}