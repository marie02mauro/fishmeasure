import { NextResponse } from 'next/server'

export const runtime = 'edge'
export const maxDuration = 30

export async function POST(request) {
  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    return NextResponse.json({ error: 'API key not configured' }, { status: 500 })
  }

  let body
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }

  const { imageData, mediaType, filename } = body
  if (!imageData || !mediaType) {
    return NextResponse.json({ error: 'Missing image data' }, { status: 400 })
  }

  const prompt = `You are a fisheries scientist analyzing a catch photo for the Rhode Island DEM Albie & Bonito Volunteer Angler Survey.

The image contains a fish with a standard credit card (85.6mm wide × 54mm tall) placed on top of it as a scale reference.

Analyze the image and return ONLY a JSON object:
{
  "length_cm": <estimated fork length in cm, one decimal place, or null if unmeasurable>,
  "confidence": <integer 0-100, your confidence in the measurement>,
  "species": "<best species identification, e.g. 'Atlantic Bonito' or 'False Albacore (Little Tunny)'>",
  "notes": "<one sentence: measurement quality, card visibility, fish orientation, or caveats>",
  "card_visible": <true or false>
}

Use the card as your pixel-to-mm calibration. Account for perspective and angle. If the card is not visible or the image is unusable, set length_cm to null and confidence below 30.

Return ONLY the JSON object, no markdown, no explanation.`

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 500,
        messages: [{
          role: 'user',
          content: [
            {
              type: 'image',
              source: { type: 'base64', media_type: mediaType, data: imageData }
            },
            { type: 'text', text: prompt }
          ]
        }]
      })
    })

    if (!response.ok) {
      const err = await response.json()
      return NextResponse.json({ error: err.error?.message || 'Anthropic API error' }, { status: 500 })
    }

    const data = await response.json()
    const text = data.content.map(b => b.text || '').join('')
    const clean = text.replace(/```json|```/g, '').trim()
    const result = JSON.parse(clean)
    return NextResponse.json({ success: true, result, filename })

  } catch (err) {
    return NextResponse.json({ error: err.message || 'Analysis failed' }, { status: 500 })
  }
}
