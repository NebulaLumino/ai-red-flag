import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';

export async function POST(req: NextRequest) {
  try {
    const { contractText, contractType } = await req.json();

    if (!contractText) {
      return NextResponse.json({ error: 'Contract text is required' }, { status: 400 });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'OPENAI_API_KEY is not configured' }, { status: 500 });
    }

    const openai = new OpenAI({
      apiKey,
      baseURL: 'https://api.deepseek.com/v1',
    });

    const prompt = `You are an expert contract attorney specializing in identifying dangerous, unfair, and potentially unenforceable contract clauses. You are acting as a protective advocate for the party receiving this contract.

CONTRACT TYPE: ${contractType}
CONTRACT TEXT:
---
${contractText}
---

Scan the above contract text for ALL of the following red flag clauses and issues. For each red flag found:

1. QUOTE the specific problematic language from the contract
2. EXPLAIN why it is dangerous or unfair
3. ASSESS its severity (CRITICAL / HIGH / MEDIUM / LOW)
4. PROVIDE recommended negotiating position or fix
5. NOTE if this clause would be unenforceable in specific jurisdictions

## RED FLAGS TO SCAN FOR:

### AUTO-RENEWAL TRAPS 🔴
- Automatic renewal without adequate notice (less than 30 days)
- Renewal that locks in price increases without cap
- Auto-renewal with no easy cancellation option
- Automatic renewal that restarts the entire contract term

### IP TRANSFER / ASSIGNMENT 🚩 (CRITICAL)
- Work-for-hire clauses that broadly sweep in all IP created during relationship
- Automatic assignment of future IP not yet created
- Broad IP assignment without specific identification of works
- License grants that are effectively perpetual and irrevocable assignments
- Missing exception for pre-existing IP / background IP

### UNLIMITED LIABILITY 🚩 (CRITICAL)
- No cap on liability (uncapped indemnification)
- Indemnification for third-party IP infringement (broad patent/IP indemnity)
- Indemnification without cap tied to contract value
- Consequential damages waivers that only benefit one party
- Liability for breach without reasonable monetary cap

### UNILATERAL MODIFICATION RIGHTS 🚩
- Right to change contract terms at any time without notice
- Right to change pricing at any time
- Right to terminate service at any time without cause
- Material change clauses that allow provider to change core terms unilaterally

### UNFAIR TERMINATION 🚩
- Termination for convenience without notice
- Termination that leaves you liable for full contract value
- No termination for cause with cure period
- One-sided termination rights

### UNFAIR PAYMENT TERMS 🚩
- Payment terms that benefit only one party
- Auto-charge without clear disclosure
- Fees that are not proportional to services
- Hidden fees revealed after commitment

### NON-COMPETE / NON-SOLICITATION 🚩
- Overly broad non-compete (too wide geography, too long duration)
- Non-solicitation of ALL employees (including junior/staff level — often unenforceable)
- Non-compete that applies to any competing business broadly defined
- Non-solicitation of customers that is too broad

### GOVERNING LAW / JURISDICTION ISSUES 🚩
- Governing law in vendor's home state (not your jurisdiction)
- Forced arbitration in distant venue
- Class action waiver (check enforceability in your jurisdiction)
- No jury trial waiver (one-sided)

### GDPR / PRIVACY RED FLAGS 🚩
- Data processing clause that grants vendor ownership of your data
- No right to audit or inspect vendor's data handling
- No data return/deletion obligations at contract end
- Subprocessor rights without notification
- No breach notification obligation (or notification SLA > 72 hours)

### SERVICE LEVEL RED FLAGS 🚩
- SLAs that are all "best efforts" with no minimums
- Credits that are your only remedy (no refunds or termination rights)
- Uptime SLA that excludes scheduled maintenance windows not disclosed
- Support response SLAs that are too slow for your business needs

## SUMMARY SCORECARD
After detailed analysis, provide:
- Total Red Flags Found: [X CRITICAL, Y HIGH, Z MEDIUM, W LOW]
- Overall Contract Risk: [VERY HIGH / HIGH / MODERATE / ACCEPTABLE]
- Top 3 Priority Changes to Negotiate
- Whether to sign as-is, negotiate, or walk away

## POSITIVE FINDINGS
Note any unusually fair or consumer-friendly provisions found.

IMPORTANT: Be specific — quote the actual language from the contract for each flag. Do not be alarmist about standard clauses that are reasonable and enforceable.`;

    const completion = await openai.chat.completions.create({
      model: 'deepseek-chat',
      messages: [
        {
          role: 'system',
          content: 'You are a senior contract attorney and risk analyst. Your job is to protect the party reviewing this contract by identifying every dangerous or unfair clause. Be specific — quote the actual contract language for each red flag. Be balanced — note when clauses are actually standard and reasonable. Never invent clauses that are not in the provided text.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      temperature: 0.4,
      max_tokens: 4000,
    });

    const output = completion.choices[0]?.message?.content || 'No output generated.';

    return NextResponse.json({ output });
  } catch (err: unknown) {
    console.error('Red flag detection error:', err);
    const message = err instanceof Error ? err.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
