interface EnquiryNotification {
  enquiryNumber: number;
  studentName: string;
  phone: string;
  serviceRequired: string;
  createdAt: Date | string;
}

interface NotificationResult {
  success: boolean;
  sheetSaved?: boolean;
  emailSent?: boolean;
  enquiryNumber?: number;
  error?: string;
}

const GOOGLE_APPS_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycbxEPKuYC8XbW-Zlpvfjk0JDqDrxsQ2oU3NaupYU4-bUHPyHtFrpE4NhdiKnfS2UgOcE6Q/exec";

const GOOGLE_APPS_SCRIPT_SECRET = "VSourceEnquiryWebhook_2026!K8mQ9xP2zR5vL7nB";

export async function sendEnquiryNotifications(enquiry: EnquiryNotification) {
  const startedAt = Date.now();

  if (
    !GOOGLE_APPS_SCRIPT_URL.startsWith("https://script.google.com/macros/s/") ||
    !GOOGLE_APPS_SCRIPT_SECRET
  ) {
    throw new Error("Google Apps Script is not configured.");
  }

  console.info("Enquiry notification started:", {
    enquiryNumber: enquiry.enquiryNumber,
    timestamp: new Date().toISOString(),
  });

  const response = await fetch(GOOGLE_APPS_SCRIPT_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      token: GOOGLE_APPS_SCRIPT_SECRET,
      enquiry: {
        enquiryNumber: enquiry.enquiryNumber,
        studentName: enquiry.studentName,
        phone: enquiry.phone,
        serviceRequired: enquiry.serviceRequired,
        createdAt: new Date(enquiry.createdAt).toISOString(),
      },
    }),
    cache: "no-store",
    redirect: "follow",
    signal: AbortSignal.timeout(60000),
  });

  if (!response.ok) {
    throw new Error(
      `Google Apps Script failed for enquiry #${enquiry.enquiryNumber}: HTTP ${response.status}`,
    );
  }

  const result: NotificationResult = await response.json();

  console.info("Enquiry notification response:", {
    enquiryNumber: enquiry.enquiryNumber,
    success: result.success,
    sheetSaved: result.sheetSaved,
    emailSent: result.emailSent,
    durationMs: Date.now() - startedAt,
    timestamp: new Date().toISOString(),
  });

  if (!result.success || result.sheetSaved !== true) {
    throw new Error(
      result.error ||
        `Google Sheets synchronization failed for enquiry #${enquiry.enquiryNumber}`,
    );
  }

  if (
    result.enquiryNumber !== undefined &&
    result.enquiryNumber !== enquiry.enquiryNumber
  ) {
    throw new Error(
      `Google Sheets returned an unexpected enquiry number for #${enquiry.enquiryNumber}`,
    );
  }

  if (result.emailSent !== true) {
    console.warn("Enquiry email not confirmed:", {
      enquiryNumber: enquiry.enquiryNumber,
      timestamp: new Date().toISOString(),
    });
  }

  console.info("Google Sheets sync:", result.sheetSaved);
  console.info("Email notification:", result.emailSent);

  return result;
}
