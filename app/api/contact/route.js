import { NextResponse } from "next/server";

const isUrl = (value) => {
  try {
    return Boolean(new URL(value));
  } catch {
    return false;
  }
};

export async function POST(request) {
  let form;

  try {
    form = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, message: "Invalid submission data." },
      { status: 400 }
    );
  }

  const name = typeof form.name === "string" ? form.name.trim() : "";
  const mobile = typeof form.mobile === "string" ? form.mobile.trim() : "";
  const email = typeof form.email === "string" ? form.email.trim() : "";
  const message = typeof form.message === "string" ? form.message.trim() : "";

  if (!name || !mobile || !email || !message) {
    return NextResponse.json(
      { success: false, message: "Please complete all required fields." },
      { status: 400 }
    );
  }

  // Support the currently deployed variable names as well as their intended names.
  const configuredUrl = process.env.AYATI_CRM_API_URL;
  const configuredKey = process.env.AYATI_CRM_API_KEY;
  const apiUrl = isUrl(configuredUrl) ? configuredUrl : configuredKey;
  const apiKey = isUrl(configuredUrl) ? configuredKey : configuredUrl;

  if (!isUrl(apiUrl) || !apiKey) {
    console.error("Contact API configuration is missing or invalid.");
    return NextResponse.json(
      { success: false, message: "The contact service is not configured." },
      { status: 500 }
    );
  }

  try {
    const dashboardResponse = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": apiKey,
      },
      body: JSON.stringify({
        name,
        // The dashboard table uses mobile_number; its notification template uses mobile.
        mobile,
        mobile_number: mobile,
        email,
        message,
      }),
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });

    if (!dashboardResponse.ok) {
      console.error(
        "Contact dashboard request failed:",
        dashboardResponse.status
      );
      return NextResponse.json(
        { success: false, message: "Unable to send your message. Please try again." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Your message has been sent successfully!",
    });
  } catch (error) {
    console.error("Contact dashboard request failed:", error);
    return NextResponse.json(
      { success: false, message: "Unable to send your message. Please try again." },
      { status: 502 }
    );
  }
}
