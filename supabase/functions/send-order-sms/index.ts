import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const AUTHKEY_API_KEY = Deno.env.get("AUTHKEY_API_KEY");
const AUTHKEY_WHATSAPP_SID = Deno.env.get("AUTHKEY_WHATSAPP_SID");
const AUTHKEY_ENDPOINT = "https://console.authkey.io/restapi/requestjson.php";

interface OrderSMSRequest {
  phone: string;
  orderToken: string;
  restaurantName: string;
  totalAmount: number;
  tableNumber: number;
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    if (!AUTHKEY_API_KEY || !AUTHKEY_WHATSAPP_SID) {
      console.error("AUTHKEY_API_KEY or AUTHKEY_WHATSAPP_SID not configured");
      return new Response(
        JSON.stringify({ success: false, error: "WhatsApp service not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { phone, orderToken, restaurantName, totalAmount, tableNumber }: OrderSMSRequest = await req.json();

    // Validate phone number (Indian format)
    let formattedPhone = phone.replace(/\D/g, ""); // Remove non-digits
    if (formattedPhone.length === 10) {
      // 10-digit number, good
    } else if (formattedPhone.startsWith("91") && formattedPhone.length === 12) {
      formattedPhone = formattedPhone.slice(2); // Remove country code prefix
    } else {
      return new Response(
        JSON.stringify({ success: false, error: "Invalid phone number format" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Send WhatsApp message via Authkey
    const response = await fetch(AUTHKEY_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Basic ${AUTHKEY_API_KEY}`,
      },
      body: JSON.stringify({
        country_code: "91",
        mobile: formattedPhone,
        wid: AUTHKEY_WHATSAPP_SID,
        type: "text",
        bodyValues: {
          "1": "Customer",          // {{1}} - Customer name
          "2": restaurantName,      // {{2}} - Restaurant name
          "3": orderToken,          // {{3}} - Order token
          "4": String(tableNumber), // {{4}} - Table number
          "5": String(totalAmount), // {{5}} - Total amount
        },
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error("Authkey WhatsApp API error:", errorData);
      return new Response(
        JSON.stringify({ success: false, error: "Failed to send WhatsApp message" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const result = await response.json();
    console.log("WhatsApp message sent successfully via Authkey:", result);

    return new Response(
      JSON.stringify({ success: true, requestId: result.requestId }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error sending WhatsApp message:", error);
    return new Response(
      JSON.stringify({ success: false, error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

