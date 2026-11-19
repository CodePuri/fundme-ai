import { auth, currentUser } from "@clerk/nextjs/server";
import { getDatabase } from "@/lib/db/database";
import { NextResponse } from "next/server";

// GET /api/onboarding — check if the signed-in user has already submitted
export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ submitted: false });
    }

    const { data, error } = await getDatabase().readOnboarding(userId);

    if (error) {
      return NextResponse.json({ error: "Submission status unavailable" }, { status: 503 });
    }

    return NextResponse.json({ submitted: Boolean(data) });
  } catch {
    return NextResponse.json({ error: "Submission status unavailable" }, { status: 503 });
  }
}

// POST /api/onboarding — save onboarding data
export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    let userEmail: string | null = null;

    if (userId) {
      try {
        const user = await currentUser();
        userEmail = user?.emailAddresses?.[0]?.emailAddress ?? null;
      } catch {
        // Ignore if user fetching fails
      }
    }

    const body = await req.json() as {
      name?: string;
      role?: string;
      companyName?: string;
      email?: string;
      linkedIn?: string;
      linkedinUrl?: string;
      websiteUrl?: string;
      xUrl?: string;
      notes?: string;
      voiceTranscript?: string | null;
      filesMetadata?: { name: string; size: number; type: string }[];
      sourceRoute?: string;
      phoneData?: {
        phone_country_name: string | null;
        phone_country_code: string | null;
        phone_country_iso2: string | null;
        phone_number_raw: string | null;
        phone_number_e164: string | null;
      } | null;
    };

    const resolvedEmail = body.email || userEmail || null;
    const resolvedLinkedIn = body.linkedIn || body.linkedinUrl || null;

    // Server-side validation: email and phone are mandatory
    if (!resolvedEmail) {
      return NextResponse.json(
        { error: "Email is required" },
        { status: 400 }
      );
    }

    if (!body.phoneData || !body.phoneData.phone_number_e164) {
      return NextResponse.json(
        { error: "Valid mobile number is required" },
        { status: 400 }
      );
    }

    // Ensure stable fallback ID for guests to satisfy 'unique not null' constraints cleanly
    const actualUserId = userId || ("guest_" + Date.now() + "_" + Math.random().toString(36).substring(2, 9));

    // Serialize the complete set of extended metadata into the existing 'notes' field
    const extraMetadata = {
      website_url: body.websiteUrl ?? null,
      x_url: body.xUrl ?? null,
      voice_transcript: body.voiceTranscript ?? null,
      deck_file_name: body.filesMetadata?.[0]?.name ?? null,
      deck_file_size: body.filesMetadata?.[0]?.size ?? null,
      deck_file_type: body.filesMetadata?.[0]?.type ?? null,
      source_route: body.sourceRoute ?? "/onboarding",
      status: "early_access_waitlist",
      phone_data: body.phoneData ?? null,
    };

    const baseNotes = body.notes ? body.notes.trim() : "";
    const combinedNotes = `${baseNotes}\n\n--- Early Access Metadata ---\n${JSON.stringify(extraMetadata, null, 2)}`.trim();

    const { data, error } = await getDatabase().saveOnboarding({
      clerk_user_id: actualUserId,
      email: resolvedEmail,
      name: body.name ?? null,
      role: body.role ?? null,
      company_name: body.companyName ?? null,
      linkedin_url: resolvedLinkedIn,
      website_url: body.websiteUrl ?? null,
      x_url: body.xUrl ?? null,
      notes: combinedNotes,
      phone_country_name: body.phoneData?.phone_country_name ?? null,
      phone_country_code: body.phoneData?.phone_country_code ?? null,
      phone_country_iso2: body.phoneData?.phone_country_iso2 ?? null,
      phone_number_raw: body.phoneData?.phone_number_raw ?? null,
      phone_number_e164: body.phoneData?.phone_number_e164 ?? null,
    });

    if (error || !data) {
      return NextResponse.json({
        success: false,
        error: "Failed to persist submission",
      }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      submissionId: data.id,
    });
  } catch {
    return NextResponse.json({
      success: false,
      error: "Internal server error",
    }, { status: 500 });
  }
}
