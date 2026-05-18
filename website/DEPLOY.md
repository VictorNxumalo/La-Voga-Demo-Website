# Deploy La Voga preview site (frontend only)

Share this link with the owner or manager so they can **explore** the website. Booking and contact forms are in **preview mode** and show a friendly notice instead of submitting.

## Deploy on Vercel (recommended)

1. Push this repo to GitHub.
2. Go to [vercel.com](https://vercel.com) → **Add New Project** → import the repo.
3. Set **Root Directory** to `website`.
4. Framework: **Other** (static — no build command).
5. Deploy.

Your live URL will look like `https://your-project.vercel.app`.

## Deploy on Netlify

1. **Add new site** → Import from Git.
2. **Base directory:** `website`
3. **Build command:** leave empty
4. **Publish directory:** `.` (or `website` if base dir is repo root)

## Before you email the link

1. Confirm **`website/js/site-config.js`** has `demoMode: true` (default).
2. Replace **`uberEatsUrl`** when you have the real store link (optional for preview).
3. Open the live URL and test:
   - **Book a Table** → preview popup
   - **Confirm Request** / **Submit Request** on reservation forms → preview popup
   - **Send Message** on contact → preview popup
   - **Phone** and **Maps** links should still work

## Email template (suggested)

> Hi [Name],
>
> Here is a preview of the La Voga website we have been building for you:
> **[your link]**
>
> Please click through the menu, story, and pages. Online table booking and the contact form are not live on this preview — you will see a short notice if you try them. Phone, walk-in directions, and the layout are there so you can see how the site will look.
>
> Once you are happy to proceed, we can switch on the live booking features and connect your domain.
>
> Kind regards,
> [Your name]

## When they sign — go live

In `website/js/site-config.js` set:

```js
demoMode: false,
```

Then wire Supabase (optional) and redeploy.
