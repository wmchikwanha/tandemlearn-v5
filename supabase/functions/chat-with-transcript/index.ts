import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import * as pdfjs from "https://esm.sh/pdfjs-dist@4.0.379/legacy/build/pdf.mjs";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { transcript, question, conversationHistory, fileUrl, fileType, fileName } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Extract PDF text if it's a PDF file
    let pdfText = '';
    if (fileUrl && fileType === 'application/pdf') {
      try {
        console.log('Extracting text from PDF:', fileName);
        
        // Fetch the PDF file
        const pdfResponse = await fetch(fileUrl);
        const pdfBuffer = await pdfResponse.arrayBuffer();
        
        // Load the PDF document
        const loadingTask = pdfjs.getDocument({ data: new Uint8Array(pdfBuffer) });
        const pdfDocument = await loadingTask.promise;
        
        // Extract text from all pages
        const numPages = pdfDocument.numPages;
        const textPromises = [];
        
        for (let i = 1; i <= numPages; i++) {
          textPromises.push(
            pdfDocument.getPage(i).then(async (page) => {
              const textContent = await page.getTextContent();
              return textContent.items.map((item: any) => item.str).join(' ');
            })
          );
        }
        
        const pageTexts = await Promise.all(textPromises);
        pdfText = pageTexts.join('\n\n');
        
        console.log(`Extracted ${pdfText.length} characters from ${numPages} pages`);
      } catch (error) {
        console.error('Error extracting PDF text:', error);
        pdfText = 'Failed to extract text from PDF. You can still ask general questions about the document.';
      }
    }

    // Build system message based on whether it's a file or transcript
    let systemContent = '';
    if (fileUrl) {
      if (fileType === 'application/pdf' && pdfText) {
        systemContent = `You are an educational AI assistant helping students understand lesson materials. The PDF document "${fileName}" has been provided below. Answer questions clearly, explain concepts in multiple ways if needed, and help students learn at their own pace.

PDF CONTENT:
${pdfText}

Your role:
- Answer questions about the content in the PDF
- Explain concepts in simpler terms when asked
- Generate practice questions or summaries based on the content
- Help students understand difficult topics
- Be encouraging and supportive`;
      } else {
        systemContent = `You are an educational AI assistant helping students understand lesson materials. A ${fileType} file named "${fileName}" has been shared. Answer questions clearly, explain concepts in multiple ways if needed, and help students learn at their own pace.

Your role:
- Answer questions about the content in the file
- Explain concepts in simpler terms when asked
- Generate practice questions or summaries
- Help students understand difficult topics
- Be encouraging and supportive`;
      }
    } else {
      systemContent = `You are an educational AI assistant helping students understand their classroom lesson. The lesson transcript is provided below. Answer questions clearly, explain concepts in multiple ways if needed, and help students learn at their own pace.

LESSON TRANSCRIPT:
${transcript}

Your role:
- Answer questions about the lesson content
- Explain concepts in simpler terms when asked
- Generate practice questions or summaries
- Help students understand difficult topics
- Be encouraging and supportive`;
    }

    // Build user message with multimodal support for images
    let userMessage: any;
    if (fileUrl && fileType?.startsWith('image/')) {
      userMessage = {
        role: "user",
        content: [
          { type: "image_url", image_url: { url: fileUrl } },
          { type: "text", text: question }
        ]
      };
    } else {
      userMessage = {
        role: "user",
        content: question
      };
    }

    // Build messages array with full context
    const messages = [
      { role: "system", content: systemContent },
      ...conversationHistory,
      userMessage
    ];

    console.log('Calling Lovable AI with question:', question);

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: messages,
        temperature: 0.7,
        max_tokens: 2000,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI gateway error:', response.status, errorText);
      
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please wait a moment and try again." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Please add credits in Settings." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    const aiResponse = data.choices?.[0]?.message?.content;

    if (!aiResponse) {
      throw new Error("No response from AI");
    }

    console.log('AI response generated successfully');

    return new Response(
      JSON.stringify({ response: aiResponse }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error('Error in chat-with-transcript:', error);
    const errorMessage = error instanceof Error ? error.message : "An error occurred";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
