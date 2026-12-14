# Orbit AI

A full-stack AI chat website powered by Google's Gemini API. Orbit is the website and product layer; Gemini is the AI model answering the messages.

## Included

- Modern responsive chat interface
- Gemini API connection on the server
- Streaming responses
- Conversation history saved in the current browser
- Create and delete conversations
- Basic project list
- Model name and creativity settings
- Light and dark themes
- API key kept in a server environment variable

## 1. Create your Gemini API key

Create an API key in [Google AI Studio](https://aistudio.google.com/app/apikey).

Keep the key private. Do not paste it into `app/page.js`, do not prefix it with `NEXT_PUBLIC_`, and do not commit it to GitHub.

## 2. Add the project to GitHub using Chrome

1. Download and unzip the Orbit AI project.
2. Open GitHub and create a new empty repository.
3. In the repository, choose **Add file → Upload files**.
4. Open the unzipped `orbit-ai` folder on your computer and upload the files and folders inside it. Upload the contents, not an extra nested `orbit-ai` folder.
5. Commit the files to the repository.
6. Do not upload `.env` or `.env.local`. The included `.env.example` contains only a placeholder.

## 3. Run it locally (if you later use a computer with Node.js)

Install Node.js 22 or later, then run:

```bash
npm install
```

Copy `.env.example` to `.env.local` and add your real key:

```env
GEMINI_API_KEY=your_real_key_here
GEMINI_MODEL=gemini-3.8-flash
```

Then start the website:

```bash
npm run dev
```

Open http://localhost:3000.

## 4. Deploy it

You can deploy the GitHub repository with a hosting provider that supports Next.js, such as Vercel.

1. Import the GitHub repository into Vercel.
2. Open the project's Environment Variables settings.
3. Add `GEMINI_API_KEY` with your real Google AI Studio key.
4. Optionally add `GEMINI_MODEL` with a model available to your API key.
5. Deploy.

Never put the real API key in GitHub files. If you accidentally publish a key, revoke it and create a new one.

## Important limitations in this starter

- There is no user login yet.
- Conversations and projects are stored in the browser's local storage, not a cloud database. They will not automatically sync between devices or browsers.
- There is no payment system, usage quota, or public-user rate limiting yet. Add server-side rate limiting and authentication before opening the site to the public.
- Gemini usage may have costs or quotas depending on your Google AI Studio account and the model you select. Check the current terms and limits before sharing the site.

## Main files

```text
orbit-ai/
├── app/
│   ├── api/
│   │   └── chat/
│   │       └── route.js
│   ├── globals.css
│   ├── layout.js
│   └── page.js
├── .env.example
├── .gitignore
├── jsconfig.json
├── next.config.mjs
└── package.json
```

## Gemini implementation

The server route uses the official `@google/genai` JavaScript SDK and `ai.models.generateContentStream()` to stream model output to the chat UI. The API key is read only on the server from `GEMINI_API_KEY`.

Official documentation: https://googleapis.github.io/js-genai/
