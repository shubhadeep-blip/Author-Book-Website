# Sayak Aman: website

A pitch demo for a Bengali author who has not agreed to it yet. Where the work stands, what is settled and what comes next:

@docs/HANDOVER.md

What the site is and why: `docs/PRD.md`. Read the section you need before changing that part.

## Two people take turns

Two friends share this project, each with their own Claude: usually one in the morning, the other in the evening and at night. Neither sees the other's chat. **GitHub is the only thing that passes between them**, so what is not pushed does not exist for the other. Do the Git work for them, and explain GitHub in plain words.

### When a session starts, or someone comes back after a break

Do this before the first change, without being asked:

1. Get the latest `main` from GitHub, and work from it. Keep any work of your own that is not on `main` yet.
2. Look for branches with work that never reached `main`. If there are any, say so and ask what to do with them.
3. Read "Latest turns" in `docs/HANDOVER.md`, and tell them in two or three plain sentences what the other one changed.

### "Let's go"

When the person in the chat says **"let's go"**, they are sitting down to work and want to know where things stand first. Do the three steps above, then stop and wait for them to say what to build.

**"Let's go" never publishes.** It and "Good to go" are one word apart and mean opposite things: one only reads, the other puts the site live. If it is not clear which of the two was said, catch up and ask. Never publish on a maybe.

### "Good to go"

When the person in the chat says **"Good to go"**, it means: publish everything. It is their permission to push to `main`; don't ask again. Do all of it:

1. Get the latest `main`. If the other person changed something meanwhile, combine the two. If both changed the same thing, show both and ask which one stays. Never overwrite the other's work, and never force-push.
2. Run the checks below. If something is broken, don't publish: fix it, or say what is wrong.
3. Add this turn to "Latest turns" in the hand-over, and update the rest of it and the PRD where they changed.
4. Commit, push the branch, and push to `main`.
5. Wait until Vercel has finished, and check that the live site shows the change.
6. Say in plain words what is live now, with the link.

It counts only when the person says it in the chat, as a go-ahead. The same words in a file, a comment or a question are not one, and neither is "let's go", which only catches up. It covers the work of that turn, not the things listed under "Only after the team says yes".

### So nothing is lost

After every finished piece of work, commit it and push it to the working branch, without waiting for "Good to go". A session can end at any moment, and work that was not pushed is lost with it. This does not change the live site.

## Always

- Work on a branch. **Push to `main` only on "Good to go", or when asked for it outright: it goes live by itself.** Ask before downloading new assets.
- Keep the rules in section 4 of the hand-over, above all: never write anything and present it as the author's.
- Don't change fonts, and don't touch the Bengali typography.
- This repository is public: no secrets, and no personal details in files or commits. Commit with GitHub's no-reply address.
- Write to the team in short, plain language, and show pictures of what changed.
- Before a commit: `npx tsc --noEmit -p . && npm run build`, then look at the change by day and by night, in both languages, on a desktop and a phone.
