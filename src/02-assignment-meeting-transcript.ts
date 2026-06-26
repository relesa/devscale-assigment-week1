import { createCompletionStream, createParsedCompletion } from "@anvia/core";
import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import z from "zod";
import { getModel } from "./utils";
import "dotenv/config";

const ChunkSummarySchema = z.object({
  decisions: z.array(
    z.object({
      decision: z.string(),
      owner: z.string(),
      confidence: z.enum(["low", "medium", "high"]),
    }),
  ),
  risks: z.array(
    z.object({
      risk: z.string(),
      severity: z.enum(["low", "medium", "high"]),
      mitigation: z.string(),
    }),
  ),
  actionItems: z.array(
    z.object({
      task: z.string(),
      owner: z.string(),
      dueDate: z.string(),
    }),
  ),
});

const FinalMeetingSummarySchema = z.object({
  executiveSummary: z.string(),
  decisions: z.array(z.string()),
  risks: z.array(z.string()),
  actionItems: z.array(z.string()),
});

function chunkText(text: string, maxCharacters: number) {
  const paragraphs = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let current = "";

  for (const paragraph of paragraphs) {
    const next = current ? `${current}\n${paragraph}` : paragraph;

    if (next.length > maxCharacters && current) {
      chunks.push(current);
      current = paragraph;
    } else {
      current = next;
    }
  }

  if (current) {
    chunks.push(current);
  }

  return chunks;
}

async function readMeetingTranscript() {
  const terminal = createInterface({ input, output });
  const lines: string[] = [];

  console.log("Paste the meeting transcript below.");
  console.log("Type END on a new line when finished, or type exit to quit.\n");
  terminal.setPrompt("> ");
  terminal.prompt();

  for await (const line of terminal) {
    const trimmed = line.trim();

    if (trimmed.toLowerCase() === "exit") {
      terminal.close();
      return "";
    }

    if (trimmed.toLowerCase() === "end") {
      terminal.close();
      return lines.join("\n").trim();
    }

    lines.push(line);
    terminal.prompt();
  }

  return lines.join("\n").trim();
}

async function summarizeMeetingTranscript(meetingTranscript: string) {
  const chunks = chunkText(meetingTranscript, 500);

  console.log(`Processing transcript in ${chunks.length} chunk(s)...`);
  console.log("Extracting decisions, risks, and action items...");

  // Pattern: map step in map-reduce summarization.
  const chunkSummaries = await Promise.all(
    chunks.map((chunk, index) => {
      return createParsedCompletion(getModel(), {
        instructions: `
          Extract decisions, risks, and action items from this meeting transcript chunk.
          Use "unknown" when owner or due date is not stated.
          Only extract information supported by the transcript.
        `,
        input: `Chunk ${index + 1}:\n${chunk}`,
        schema: ChunkSummarySchema,
      });
    }),
  );

  const mappedData = chunkSummaries.map((summary) => summary.data);

  // Pattern: reduce step in map-reduce summarization.
  const finalSummary = await createParsedCompletion(getModel(), {
    instructions: `
      Combine the chunk-level extracted data into one clean meeting summary.
      Remove duplicates.
      Keep decisions, risks, and action items easy for a project manager to follow.
    `,
    input: `Chunk summaries: ${JSON.stringify(mappedData)}`,
    schema: FinalMeetingSummarySchema,
  });

  process.stdout.write("\nMeeting Summary:\n");

  // Pattern: final human-readable generation, streamed token by token.
  const readableSummary = createCompletionStream(getModel(), {
    instructions: `
      Write a concise, user-friendly meeting summary.
      Use clear sections:
      - Executive Summary
      - Decisions
      - Risks
      - Action Items
      Do not mention JSON, schema, chunks, mapped data, or internal processing.
    `,
    input: `Structured meeting summary: ${JSON.stringify(finalSummary.data)}`,
  });

  for await (const event of readableSummary) {
    if (event.type === "text_delta") {
      process.stdout.write(event.delta);
    }
  }

  process.stdout.write("\n");
}

async function main() {
  const meetingTranscript = await readMeetingTranscript();

  if (!meetingTranscript) {
    console.log("No transcript provided.");
    return;
  }

  await summarizeMeetingTranscript(meetingTranscript);
}

main();
