import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";

const DEMO_MODE = !process.env.GEMINI_API_KEY;

// Prompts for different sketch types
const PROMPTS = {
  pencil: `Create a photo-style line drawing / pencil sketch of the faces identical to the uploaded reference image — keep every facial feature, proportion, and expression exactly the same.
Use black and gray pencil tones with intricate, fine line detailing, drawn on a notebook-page style background.`,
  
  pen: `Create a photo-style line drawing / ink sketch of the faces identical to the uploaded reference image — keep every facial feature, proportion, and expression exactly the same.
Use blue and white ink tones with intricate, fine line detailing, drawn on a notebook-page style background.`
};

export async function POST(req) {
  const body = await req.json();
  const { image, type } = body;

  if (!image) {
    return NextResponse.json({ error: "No image provided" }, { status: 400 });
  }

  console.log(`Transforming with ${type} style... (Demo Mode: ${DEMO_MODE})`);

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
    
    const model = genAI.getGenerativeModel({ 
      model: "gemini-2.5-flash-image",
      generationConfig: {
        responseModalities: ["image", "text"],
      }
    });

    const base64Data = image.replace(/^data:image\/\w+;base64,/, "");
    
    // Select prompt based on type
    const transformPrompt = PROMPTS[type] || PROMPTS.pencil;

    console.log(`Using ${type} prompt...`);
    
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
