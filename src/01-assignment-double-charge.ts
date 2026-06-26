import { createCompletionStream, createParsedCompletion } from "@anvia/core";
import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import z from "zod";
import { getModel } from "./utils";
import "dotenv/config";

const SUPPORT_PROMPTS = {
  billing:
    "You are a billing support specialist. Be calm, empathetic, and precise.",
  technical:
    "You are a technical support specialist. Focus on reproducible steps.",
  general: "You are a general support assistant. Keep the answer practical.",
};

const IntentSchema = z.object({
  intent: z.enum(["billing", "technical", "general"]),
  urgency: z.enum(["low", "medium", "high"]),
  reason: z.string(),
});

const BillingIssueSchema = z.object({
  issueType: z.enum(["duplicate_charge", "refund_request", "unknown"]),
  customerEmotion: z.enum(["calm", "confused", "angry", "unknown"]),
  requestedAction: z.string(),
  missingInformation: z.array(z.string()),
});

const DecisionSchema = z.object({
  action: z.enum([
    "ask_for_details",
    "investigate_billing",
    "handoff_to_human",
    "answer_directly",
  ]),
  reason: z.string(),
});

async function streamSupportReply(userInput: string) {
  // Pattern: prompt router.
  const intent = await createParsedCompletion(getModel(), {
    instructions:
      "Classify the user request so it can be routed to the correct support prompt.",
    input: `User request: ${userInput}`,
    schema: IntentSchema,
  });

  // Pattern: structured extraction.
  const issue = await createParsedCompletion(getModel(), {
    instructions: `
      Extract the billing support information.
      If an important detail is not present, add it to missingInformation.
      Use "unknown" when the issue type or emotion cannot be determined.
    `,
    input: `User request: ${userInput}`,
    schema: BillingIssueSchema,
  });

  const accountContext = "No account data is available in this terminal demo.";

  // Pattern: workflow decision.
  const decision = await createParsedCompletion(getModel(), {
    instructions: `
      Decide the next support action.
      Use ask_for_details when account identifiers are missing.
      Use investigate_billing only when verified account context exists.
      Use handoff_to_human when the user is angry, the issue is sensitive, or a refund must be approved.
      Use answer_directly only for simple informational questions.
    `,
    input: `
      User request: ${userInput}
      Intent: ${JSON.stringify(intent.data)}
      Extracted issue: ${JSON.stringify(issue.data)}
      Account context: ${JSON.stringify(accountContext)}
    `,
    schema: DecisionSchema,
  });

  const stream = createCompletionStream(getModel(), {
    instructions: `
      ${SUPPORT_PROMPTS[intent.data.intent]}

      Write a short customer support reply.
      Include:
      - acknowledgement of the duplicate charge concern
      - what the support team will check next
      - what information is needed from the customer, if any
      - no fake promise that a refund has already been issued
      - do not claim you can see account data, charges, invoices, payment providers, or duplicate charges
      - do not invent invoice IDs, payment providers, dates, amounts, subscription tiers, or account status
    `,
    input: `
      User request: ${userInput}
      Extracted issue: ${JSON.stringify(issue.data)}
      Decision: ${JSON.stringify(decision.data)}
      Account context: ${JSON.stringify(accountContext)}
    `,
  });

  for await (const event of stream) {
    if (event.type === "text_delta") {
      process.stdout.write(event.delta);
    }
  }

  // console.log({
  //   intent: intent.data,
  //   issue: issue.data,
  //   decision: decision.data,
  // });
}

async function main() {
  const terminal = createInterface({ input, output });

  console.log("Support agent is ready. Type your message, or type exit to quit.");

  while (true) {
    const userInput = (await terminal.question("\nYou: ")).trim();

    if (!userInput) {
      continue;
    }

    if (["exit", "quit"].includes(userInput.toLowerCase())) {
      break;
    }

    try {
      process.stdout.write("\nAgent: ");
      await streamSupportReply(userInput);
      process.stdout.write("\n");
    } catch (error) {
      console.error("\nAgent: Sorry, I could not process that message.");
      console.error(error);
    }
  }

  terminal.close();
}

main();
