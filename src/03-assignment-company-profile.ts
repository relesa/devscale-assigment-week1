import { createCompletionStream, createParsedCompletion } from "@anvia/core";
import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import z from "zod";
import { getModel, tavilyClient } from "./utils";
import "dotenv/config";

const SearchQueriesSchema = z.object({
  queries: z.array(z.string()),
});

const CompanyProfileSchema = z.object({
  companyName: z.string(),
  website: z.string(),
  industry: z.string(),
  shortProfile: z.string(),
  evidence: z.array(z.string()),
});

async function generateCompanyProfile(companyName: string) {
  if (!process.env.TAVILY_API_KEY) {
    throw new Error(
      "Missing TAVILY_API_KEY. Add it to .env before running the company profile example.",
    );
  }

  console.log(`Searching company information for "${companyName}"...`);

  // Pattern: plan/query generation for research.
  const searchPlan = await createParsedCompletion(getModel(), {
    instructions: `
      You are an expert company researcher.
      Generate 3 focused web search queries to find the company website, industry, and short profile.
      The output will be used with a search engine.
    `,
    input: `Company name: ${companyName}`,
    schema: SearchQueriesSchema,
  });

  // Pattern: parallel fan-out for web research.
  const searchResults = await Promise.all(
    searchPlan.data.queries.map((query) => {
      return tavilyClient.search(query, {
        searchDepth: "basic",
        includeFavicon: true,
      });
    }),
  );

  const compactResults = searchResults.flatMap((result) => {
    return result.results.map((item) => ({
      title: item.title,
      url: item.url,
      content: item.content,
    }));
  });

  // Pattern: structured extraction from search context.
  const profile = await createParsedCompletion(getModel(), {
    instructions: `
      Extract a short company profile from the search results.
      Return "UNKNOWN" for any field that is not supported by the search results.
      Evidence should contain short source-backed facts, not full paragraphs.
    `,
    input: `
      Company name: ${companyName}
      Search results: ${JSON.stringify(compactResults)}
    `,
    schema: CompanyProfileSchema,
  });

  process.stdout.write("\nCompany Profile:\n");

  // Pattern: final summarization for humans, streamed token by token.
  const finalAnswer = createCompletionStream(getModel(), {
    instructions: `
      Write a concise, user-friendly company profile.
      Use clear sections:
      - Company
      - Website
      - Industry
      - Short Profile
      - Evidence
      Mention uncertainty when fields are UNKNOWN.
      Do not mention JSON, schema, search queries, compact results, or internal processing.
    `,
    input: `Structured profile: ${JSON.stringify(profile.data)}`,
  });

  for await (const event of finalAnswer) {
    if (event.type === "text_delta") {
      process.stdout.write(event.delta);
    }
  }

  process.stdout.write("\n");
}

async function main() {
  const terminal = createInterface({ input, output });

  console.log("Company profile agent is ready. Type a company name, or type exit to quit.");

  while (true) {
    const companyName = (await terminal.question("\nCompany name: ")).trim();

    if (!companyName) {
      continue;
    }

    if (["exit", "quit"].includes(companyName.toLowerCase())) {
      break;
    }

    try {
      await generateCompanyProfile(companyName);
    } catch (error) {
      console.error("\nAgent: Sorry, I could not create the company profile.");
      console.error(error);
    }
  }

  terminal.close();
}

main();
