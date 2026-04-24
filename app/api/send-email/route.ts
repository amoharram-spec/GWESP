import { Resend } from 'resend';
import { NextResponse } from 'next/server';

// Initialize Resend with the API key from environment variables
const resend = new Resend(process.env.RESEND_API_KEY || 're_xxxxxxxxx');

export async function POST(request: Request) {
  try {
    const { recommenderEmail, recommenderName, studentName } = await request.json();

    const data = await resend.emails.send({
      from: 'onboarding@resend.dev', // Resend's default testing domain
      to: 'abdelrahmanmoharram1@gmail.com', // Hardcoded for testing as requested! (Change to recommenderEmail later)
      subject: `Action Required: GW Med Recommendation for ${studentName}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
          <h2 style="color: #033c5a;">George Washington University</h2>
          <h3 style="color: #aa9407;">Early Selection Program</h3>
          <p>Dear ${recommenderName},</p>
          <p><strong>${studentName}</strong> has requested that you submit a letter of recommendation on their behalf.</p>
          <p>Please log in to the GWU Recommender Portal using your email address to submit your evaluation securely.</p>
          <br/>
          <p>Best regards,<br/>Admissions Committee</p>
          <hr style="margin-top: 30px; border: none; border-top: 1px solid #eaeaea;" />
          <p style="color: #888; font-size: 12px;">Congrats on sending your <strong>first email</strong> via Resend API!</p>
        </div>
      `
    });

    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
