import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    const fromEmail =
      Deno.env.get("STATEMENT_FROM_EMAIL") ||
      "Mexus Bank <statements@yourdomain.com>";

    if (!resendApiKey) {
      return new Response(
        JSON.stringify({
          success: false,
          error: "RESEND_API_KEY is not configured in Edge Function secrets.",
        }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const { toEmail, fullName, periodLabel, fileName, pdfBase64 } =
      await req.json();

    if (!toEmail || !pdfBase64) {
      return new Response(
        JSON.stringify({
          success: false,
          error: "Missing recipient email or PDF payload.",
        }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const resendRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        subject: `Mexus Bank Account Statement (${periodLabel || "Recent Period"})`,
        html: `
          <div style="font-family: Arial, sans-serif; color: #0f172a; line-height: 1.5;">
            <h2 style="margin: 0 0 12px;">Mexus Bank Account Statement</h2>
            <p>Hello ${fullName || "Valued Customer"},</p>
            <p>Your requested account statement for <strong>${periodLabel || "your selected period"}</strong> is attached as a PDF.</p>
            <p style="font-size: 12px; color: #64748b; margin-top: 24px;">
              This is a system-generated statement from Mexus Digital Banking.
            </p>
          </div>
        `,
        attachments: [
          {
            filename: fileName || "Mexus_Statement.pdf",
            content: pdfBase64,
          },
        ],
      }),
    });

    const resendData = await resendRes.json();

    if (!resendRes.ok) {
      return new Response(
        JSON.stringify({
          success: false,
          error: resendData?.message || "Failed to send statement email.",
        }),
        {
          status: resendRes.status,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    return new Response(
      JSON.stringify({ success: true, id: resendData?.id || null }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        success: false,
        error: err instanceof Error ? err.message : "Unexpected server error.",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
