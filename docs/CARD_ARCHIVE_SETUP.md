# Card archive setup

Do these once, in order. Steps 1 to 4 are in the Supabase dashboard for the Curiositas project.

## 1. Create the private tables and photo storage
Open **SQL Editor**, paste all of `supabase/migrations/20261226000000_card_archive.sql`, and run it once.
It only adds new things. The Garbage Pail Kids catalog is not changed.

## 2. Create your sign-in
In **Authentication > Users**, add a user with your email and a strong password, and mark the email as confirmed.
Then, in the Authentication sign-in settings, turn off new user sign-ups.

## 3. Add the secrets
In **Edge Functions > Secrets**, add:

| Name | Value |
| --- | --- |
| `ANTHROPIC_API_KEY` | A key from the Claude Console (platform.claude.com) |
| `ALLOWED_EMAILS` | The email from step 2. Only this account can run scans |
| `DAILY_SCAN_LIMIT` | Optional. Scans allowed in 24 hours. Default 200 |
| `CARD_MODEL` | Optional. Default `claude-sonnet-5-6` |

Never put the API key in the website code. This repository is public.
Set a monthly spend limit in the Claude Console too.

## 4. Create the scanner function
In **Edge Functions**, create a function named exactly `identify-card`.
Paste in `supabase/functions/identify-card/index.ts` and deploy it. Leave JWT verification on.
If scans fail with "Invalid JWT", turn that setting off. The function checks your sign-in itself.

## 5. Publish the website
Add these files to the repository and deploy the way you normally do.
Refreshing `/cards` needs the host to send every address to `index.html`.
`web/public/_redirects` does this on Netlify and `web/vercel.json` does it on Vercel (with `web` as the project root).

## 6. Import your cards
Go to `/cards`, sign in, choose **Import a card list**, and pick `my-139-cards.csv`.
Importing the same file again does not create duplicates.
Keep that file out of this repository, because the repository is public.

## 7. Test
Scan one card, front and back. Choose **Add photos** if it matches a card already listed.

For several cards at once, open **Scan**, then **Group photo**. Finding the cards uses one scan, and reading each card uses one more.

## Your authenticator code

My Cards asks for a 6-digit code after your password. If you lose your authenticator:

1. Sign in to Supabase, open your project, and go to **SQL Editor**.
2. Run this, with your Curiositas email in place of the example:

```sql
delete from auth.mfa_factors
where user_id = (select id from auth.users where email = 'you@example.com');
```

3. Sign in to Curiositas with your password, then set up a new authenticator at the bottom of the home page.
