# The Knittery – Customer Reviews

## Files added
- `reviews.html`: standalone customer review page
- `reviews.css`: colourful, responsive crochet-inspired styling
- `reviews.js`: star rating, photo preview, form validation, Supabase integration
- `supabase-setup.sql`: database table, public-read/submit policies and photo bucket
- `index.html`: existing homepage, with a Reviews navigation link added

## Connect Supabase
1. Create a project at https://supabase.com/
2. Open Supabase > SQL Editor.
3. Paste and run the full contents of `supabase-setup.sql`.
4. Open Project Settings > API.
5. Copy the Project URL and anon/public key.
6. In `reviews.js`, replace `PASTE_YOUR_SUPABASE_PROJECT_URL_HERE` and `PASTE_YOUR_SUPABASE_ANON_KEY_HERE`.
7. Save, test locally, then push the project to GitHub.

Use only the anon/public key in browser code. NEVER use the `service_role` key.

## Review visibility and moderation
All submitted reviews are visible immediately. There is no approval workflow.
To delete a test/spam review, open Supabase > Table Editor > `customer_reviews`, select the row and delete it. No public delete permission is given to visitors.

## If you previously ran an earlier SQL version
Run the updated `supabase-setup.sql` again. It drops the old approval-only read policy and creates a policy that lets visitors read all reviews.

## Local testing
Open `index.html` or `reviews.html` with VS Code Live Server. Submissions require Supabase to be configured.
