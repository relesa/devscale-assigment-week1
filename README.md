# AI Product Engineering Common Pattern - Devscale-Indonesia Batch I 
## First Assignment

**Case 1**
A customer asks: "Why was I charged twice? Please fix it now." What should the AI decide before answering?

**Case 2**
You receive a long meeting transcript and need decisions, risks, and action items.

**Case 3**
A user gives a company name and asks for a short company profile with website and industry.

Assignment notes:

Do proper TypeScript project setup.
Use Anvia and any models.
Upload to your GitHub and submit the assignment in platform.
Don't be complex.
1 week deadline.

## Langkah Pengerjaan Assigment

Langkah pembuatan project dari scratch, mengikuti materi pembelajaran Day 3 Basic LLM call and Anvia Mental Model dan 4 LLM Call Use Cases dan contoh code https://github.com/Devscale-Indonesia/ai-product-engineering-common-pattern.

### 1. Install Node.js

Install Node.js versi LTS terbaru.

Cek apakah Node.js sudah terinstall:

```bash
node -v
```

Kalau muncul versi seperti `v24.x.x` atau versi LTS lain, lanjut ke langkah berikutnya.

### 2. Install pnpm

Project ini memakai `pnpm` untuk install package.

```bash
npm install -g pnpm@latest
```

Cek pnpm:

```bash
pnpm -v
```

Jika di Windows PowerShell muncul error `running scripts is disabled`, pakai command `.cmd`:

```powershell
pnpm.cmd -v
```

Untuk command berikutnya, kamu juga bisa mengganti `pnpm` menjadi `pnpm.cmd`.

### 3. Buat Folder Project

```bash
mkdir my-ai-product-project
cd my-ai-product-project
```

### 4. Inisialisasi Project Node.js

```bash
pnpm init
```

Command ini membuat `package.json`.

`package.json` berisi informasi project, scripts, dependency, dan dev dependency.

### 5. Install Tool TypeScript Untuk Development

```bash
pnpm add -D typescript tsx @types/node
```

Artinya:

- `typescript` untuk mengecek type.
- `tsx` untuk menjalankan file `.ts` langsung.
- `@types/node` supaya TypeScript mengenali fitur Node.js.

`-D` berarti package ini hanya dipakai saat development.

### 6. Install Runtime Dependency

Untuk project AI seperti repo ini, install dependency runtime:

```bash
pnpm add @anvia/core @anvia/openai dotenv zod
```

Kalau project butuh web search seperti assignment company profile, tambahkan:

```bash
pnpm add @tavily/core
```

Fungsinya:

- `@anvia/core` untuk menjalankan workflow LLM.
- `@anvia/openai` untuk client model OpenAI-compatible.
- `dotenv` untuk membaca API key dari `.env`.
- `zod` untuk schema dan runtime validation.
- `@tavily/core` untuk web search.

### 7. Buat Config TypeScript

```bash
pnpm tsc --init
```

Command ini membuat `tsconfig.json`.

Pastikan config Node.js tersedia:

```json
{
  "compilerOptions": {
    "module": "ESNext",
    "target": "esnext",
    "types": ["node"]
  }
}
```

Catatan: `type: "module"` ditaruh di `package.json`, bukan di `tsconfig.json`. Contoh lengkapnya ada di langkah berikutnya.

### 8. Rapikan `package.json`

Buka `package.json`, lalu pastikan minimal berisi script seperti ini:

```json
{
  "name": "my-ai-product-project",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "tsx src/index.ts",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "@anvia/core": "^0.7.1",
    "@anvia/openai": "^0.3.13",
    "@tavily/core": "^0.7.6",
    "dotenv": "^17.4.2",
    "zod": "^4.4.3"
  },
  "devDependencies": {
    "@types/node": "^26.0.0",
    "tsx": "^4.22.4",
    "typescript": "^6.0.3"
  }
}
```

### 9. Buat File Environment

Buat file:

```txt
.env
```

Isi:

```env
OPENAI_API_KEY=
OPENROUTER_API_KEY=
MINIMAX_API_KEY=
TAVILY_API_KEY=
```

Catatan:

- Isi API key sesuai kebutuhan file yang dijalankan.
- File yang memanggil model AI butuh `OPENAI_API_KEY` atau `OPENROUTER_API_KEY`.
- File yang memakai search butuh `TAVILY_API_KEY`.
- Tidak commit `.env` ke GitHub, `.env.example` dengan key kosong sebagai placeholder variable yang dibutuhkan.

### 10. Buat Folder `src`

```bash
mkdir src
```

Buat file:

```txt
src/index.ts
```

Jalankan:

```bash
pnpm tsx src/index.ts
```

Atau pakai script:

```bash
pnpm dev
```

### 11. Cek TypeScript

```bash
pnpm typecheck
```

Kalau sukses, artinya TypeScript setup sudah benar.

### 12. Tambahkan Contoh Runtime Validation

Ganti isi `src/index.ts` dengan contoh `zod`:

```ts
import { z } from "zod";

const userSchema = z.object({
  username: z.string().min(8)
});

const validation = userSchema.safeParse({
  username: "indra1999"
});

if (!validation.success) {
  console.log("Data tidak sesuai");
} else {
  console.log("Success", validation.data);
}
```

Jalankan:

```bash
pnpm dev
```

Kenapa ini penting:

- TypeScript membantu saat coding.
- Zod membantu saat program berjalan.
- Input dari user, file, API, atau service lain tetap harus divalidasi.

### 13. Bentuk Struktur Project Yang Benar

Setelah selesai, kira-kira struktur project menjadi:

```txt
.
|-- src/
|   `-- index.ts
|-- .env
|-- .env.example
|-- package.json
|-- pnpm-lock.yaml
`-- tsconfig.json
```

## Penyelesaian Case
Untuk mengerjakan ketiga case tersebut, maka bisa menggunakan pattern cheat sheet berikut

**Choosing the right pattern**
Need facts? Context injection or research pipeline
Need fields? Structured extraction
Need stages? Prompt chaining or plan-and-execute
Need categories? Prompt routing
Need action choice? Agent action decision
Need quality checks? Evaluator and optimizer
Need many views? Parallel fanout and fanin
Need safety? Guardrail and escalation
Need long input? Map-reduce summarization

## Pattern Yang Dipakai Di Assignment

| Assignment | Pattern | Kenapa |
| --- | --- | --- |
| Double charge customer support | Prompt routing, structured extraction, guardrail and escalation | AI perlu routing dulu apakah request masuk billing, technical, atau general. Setelah itu AI mengekstrak detail issue dan menentukan apakah aman dijawab langsung atau perlu eskalasi. |
| Meeting transcript | Structured extraction, map-reduce summarization | Karena transcript panjang perlu diubah menjadi keputusan, risiko, dan action item. |
| Company profile | Research pipeline, structured extraction | Karena butuh fakta dari luar dan output harus konsisten. |


### Case 1: Double Charge Customer Support

User bertanya:

```txt
Why was I charged twice? Please fix it now.
```

Yang harus AI putuskan sebelum menjawab:

- Apakah user hanya butuh penjelasan umum?
- Apakah ini menyangkut billing/payment yang berisiko?
- Apakah AI boleh menjawab langsung?
- Apakah perlu eskalasi ke human support?
- Informasi apa yang boleh dan tidak boleh diberikan?

Pattern yang cocok:

- Prompt routing
- Guardrail and escalation
- Structured extraction

Alur yang dipakai:

1. **Prompt routing**: klasifikasikan request user ke intent `billing`, `technical`, atau `general`.
2. **Structured extraction**: ambil detail issue seperti `duplicate_charge`, emosi user, action yang diminta, dan informasi yang masih kurang.
3. **Guardrail and escalation**: tentukan apakah AI boleh menjawab langsung, perlu meminta detail tambahan, atau harus handoff ke human support.

File:

```txt
src/01-assignment-double-charge.ts
```

Run:

```bash
pnpm assignment:double-charge
```

Cara input:

1. Buka `input-double-charge.txt`.
2. Copy isi file.
3. Paste ke terminal setelah menjalankan command di atas.
4. Ketik `exit` kalau ingin berhenti.

### Case 2: Meeting Transcript

Input berupa transcript meeting yang panjang.

Output yang diminta:

- decisions
- risks
- action items

Yang perlu diperhatikan:

- Jangan hanya meringkas bebas.
- Ambil informasi penting ke format yang jelas.
- Pisahkan keputusan, risiko, dan tugas lanjutan.
- Untuk input panjang, pecah proses menjadi beberapa tahap.

Pattern yang cocok:

- Structured extraction
- Long-input summarization
- Map-reduce summarization

File:

```txt
src/02-assignment-meeting-transcript.ts
```

Run:

```bash
pnpm assignment:meeting
```

Cara input:

1. Buka `input-meeting-transcript.txt`.
2. Copy semua isi file.
3. Paste ke terminal setelah menjalankan command di atas.
4. Pastikan baris terakhir adalah `END`.

### Case 3: Company Profile

User memberi nama perusahaan dan meminta profil singkat.

Output yang diminta:

- company name
- website
- industry
- short profile

Yang perlu diperhatikan:

- Butuh fakta, jadi jangan hanya menebak.
- Gunakan search/context jika diperlukan.
- Kembalikan output dengan field yang konsisten.

Pattern yang cocok:

- Research pipeline
- Context injection
- Structured extraction

File:

```txt
src/03-assignment-company-profile.ts
```

Run:

```bash
pnpm assignment:company
```

Cara input:

1. Buka `input-company-profile.txt`.
2. Copy nama perusahaan.
3. Paste ke terminal setelah menjalankan command di atas.
4. Ketik `exit` kalau ingin berhenti.
