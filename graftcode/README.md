# PromptForge engine on Graftcode

This add-on hosts PromptForge's core engine on [Graftcode Gateway](https://graftcode.com), so any other app (JavaScript, Python, .NET, Java and more) can call it like a local function: no REST routes, DTOs or client code. It reuses exactly the same `shared/` logic as the web app; the web app itself is unchanged.

## Exposed methods (`PromptForgeService`)

| Method                                   | Returns                                                          |
| ---------------------------------------- | ---------------------------------------------------------------- |
| `analyze(prompt)`                        | Score 0–100, grade, six building blocks and what to improve      |
| `xray(prompt)`                           | The exact words behind each building block                       |
| `improve(prompt)`                        | Instant rule-based rewrite that adds the missing blocks          |
| `verify(originalPrompt, improvedPrompt)` | Quality gate: before/after scores and whether the rewrite passes |
| `listTechniques()`                       | The six prompt-engineering techniques                            |
| `applyTechnique(techniqueId, prompt)`    | The prompt wrapped in a technique                                |

Invalid input (non-string, empty, or over 4000 characters) throws an error, which Graftcode passes to the caller as an exception.

## Run it

```bash
# from the repository root
docker build -f graftcode/Dockerfile -t promptforge-engine .
docker run -p 80:80 -p 81:81 -e GRAFTCODE_PROJECT_KEY="<your project key>" promptforge-engine
```

Open **http://localhost:81/GV** (Graftcode Vision) to see the methods, try them, and copy the install command for a typed client (a "Graft") in your language. Then, for example in JavaScript:

```js
const { PromptForgeService } = require('@graft/npm-promptforge-engine');
const result = await PromptForgeService.analyze('Write an email to my landlord about the heater.');
console.log(result.overall); // e.g. 23
```

## The Project Key

The key from portal.graftcode.com is passed to the Gateway as `--projectKey`. It is read from the `GRAFTCODE_PROJECT_KEY` environment variable at start-up, so it is **never committed** to this public repository or baked into the image. Without it, the Gateway still runs locally.

## Build only

```bash
npm run build:graftcode   # compiles to graftcode/dist (CommonJS, Node 22 compatible)
```
