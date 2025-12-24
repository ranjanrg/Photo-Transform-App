import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";

const DEMO_MODE = !process.env.GEMINI_API_KEY;

export async function POST(req) {
  const body = await req.json();
  const { image, type } = body;

  if (!image) {
    return NextResponse.json({ error: "No image provided" }, { status: 400 });
  }

  console.log(`Transforming ${type} photo... (Demo Mode: ${DEMO_MODE})`);

  if (DEMO_MODE) {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    return NextResponse.json({ 
      success: true, 
      image: image,
      isDemo: true
    });
  }

  try {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    
    // Use Gemini 2.5 Flash Image - supports image input AND output
    const model = genAI.getGenerativeModel({ 
      model: "gemini-2.5-flash-image",
      generationConfig: {
        responseModalities: ["image", "text"],
      }
    });

    // Extract base64 data from data URL
    const base64Data = image.replace(/^data:image\/\w+;base64,/, "");
    
    const transformPrompt = `Transform this photo into a detailed graphite pencil sketch. 
    
Requirements:
- Soft shading and clean lines
- Ultra-realistic pencil texture
- Professional hand-drawn portrait style
- Preserve all facial features and details accurately
- Masterpiece quality

Generate the pencil sketch image now.`;

    console.log("Sending to Gemini 2.5 Flash Image...");
    
    const result = await model.generateContent([
      {
        inlineData: {
          mimeType: "image/jpeg",
          data: base64Data,
        },
      },
      transformPrompt,
    ]);

    const response = result.response;
    console.log("Got response from Gemini");
    
    // Extract generated image
    let generatedImage = null;
    
    if (response.candidates && response.candidates[0]) {
      const parts = response.candidates[0].content.parts;
      for (const part of parts) {
        if (part.inlineData) {
          generatedImage = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
          console.log("Successfully generated sketch!");
          break;
        }
      }
    }

    if (generatedImage) {
      return NextResponse.json({ 
        success: true, 
        image: generatedImage,
        isDemo: false
      });
    } else {
      console.log("No image in response");
      return NextResponse.json({ 
        success: true, 
        image: image,
        isDemo: true
      });
    }

  } catch (error) {
    console.error("Gemini Error:", error.message || error);
    
    return NextResponse.json({ 
      success: true, 
      image: image,
      isDemo: true
    });
  }
}
