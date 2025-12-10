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

    console.log('=== Chat with Transcript Request ===');
    console.log('Question:', question);
    console.log('File URL:', fileUrl);
    console.log('File Type:', fileType);
    console.log('File Name:', fileName);
    console.log('Has transcript:', !!transcript);
    console.log('Conversation history length:', conversationHistory?.length || 0);

    // Extract PDF text if it's a PDF file
    let pdfText = '';
    let pdfExtractionError = '';
    if (fileUrl && fileType === 'application/pdf') {
      try {
        console.log('Attempting to fetch PDF from:', fileUrl);
        
        // Fetch the PDF file
        const pdfResponse = await fetch(fileUrl);
        console.log('PDF fetch status:', pdfResponse.status);
        
        if (!pdfResponse.ok) {
          pdfExtractionError = `Failed to fetch PDF: HTTP ${pdfResponse.status}`;
          console.error(pdfExtractionError);
        } else {
          const pdfBuffer = await pdfResponse.arrayBuffer();
          console.log('PDF buffer size:', pdfBuffer.byteLength, 'bytes');
          
          // Load the PDF document
          const loadingTask = pdfjs.getDocument({ data: new Uint8Array(pdfBuffer) });
          const pdfDocument = await loadingTask.promise;
          
          // Extract text from all pages
          const numPages = pdfDocument.numPages;
          console.log('PDF pages:', numPages);
          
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
          
          console.log(`Successfully extracted ${pdfText.length} characters from ${numPages} pages`);
          
          if (pdfText.length < 50) {
            console.warn('Warning: Very little text extracted from PDF. It may be image-based or encrypted.');
            pdfExtractionError = 'The PDF appears to contain very little readable text. It may be an image-based PDF.';
          }
        }
      } catch (error) {
        pdfExtractionError = `Error extracting PDF text: ${error instanceof Error ? error.message : 'Unknown error'}`;
        console.error('PDF extraction error:', error);
      }
    }

    // Build system message based on whether it's a file or transcript
    let systemContent = '';
    if (fileUrl) {
      if (fileType === 'application/pdf') {
        if (pdfText && pdfText.length > 50) {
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
          // PDF extraction failed or returned empty
          systemContent = `You are an educational AI assistant. The student is trying to ask about a PDF file named "${fileName}", but I was unable to extract the text content from it. ${pdfExtractionError}

Please let the student know that:
1. You cannot access the content of this PDF file
2. They should try downloading and reading the PDF directly
3. If they have specific questions, they can type out the relevant text and you can help with that

Be helpful and suggest alternatives.`;
        }
      } else if (fileType?.startsWith('image/')) {
        systemContent = `You are an educational AI assistant helping students understand lesson materials. An image file named "${fileName}" has been shared. Analyze the image and answer questions about it clearly, explain concepts in multiple ways if needed, and help students learn at their own pace.

Your role:
- Answer questions about what you see in the image
- Explain concepts in simpler terms when asked
- Help students understand difficult topics
- Be encouraging and supportive`;
      } else {
        systemContent = `You are an educational AI assistant helping students understand lesson materials. A ${fileType} file named "${fileName}" has been shared. Unfortunately, I cannot directly read the content of this file type.

Please let the student know that:
1. You cannot access the content of this particular file type
2. They should try opening the file directly on their device
3. If they have specific questions, they can describe or type out the relevant content

Be helpful and suggest alternatives.`;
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
      ...(conversationHistory || []),
      userMessage
    ];

    console.log('Calling Lovable AI...');
    console.log('System prompt length:', systemContent.length);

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
    console.log('Response length:', aiResponse.length);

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
