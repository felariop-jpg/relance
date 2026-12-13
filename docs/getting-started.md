# Getting started with Relance

This guide takes you from nothing to your first follow-up emails. It takes about fifteen minutes. You do not need to install anything.

*Version française : [Premiers pas](getting-started.fr.md)*

## Before you start

- A computer with a recent web browser: Chrome, Edge, Firefox or Safari.
- Your contacts in a spreadsheet (Excel, Numbers or Google Sheets), if you have one. An export from LinkedIn, Google Contacts or Outlook, or contact cards (.vcf) from your phone, work too. You can also add contacts one by one.
- Optional: an AI to write the drafts. The AI chat you already use (Claude, ChatGPT or another) works, for free. For one-click drafts, add an Anthropic API key: the guide [Getting an API key](api-key.md) explains how. You can start without either.

## Part 1: Open Relance

1. Open your web browser.
2. Go to **https://felariop-jpg.github.io/relance/**. The first time, a short page explains what Relance does.
3. Click **Open Relance**.
4. Add the page to your bookmarks, so you can find it again.

   Always open Relance in the same browser on the same computer. Your contacts are stored in that browser, not online.

5. If the screen is in English and you prefer French, click **Français** on the welcome screen.

   ![Welcome screen](screenshots/welcome.jpg)

## Part 2: Choose how to start

At the top of the welcome screen, Relance asks **What are your follow-ups for?** Pick the closest: **Clients and customers**, **Networking**, **Job search**, **Freelance work** or **A non-profit**. This names your three groups of contacts (for networking: close contacts, contacts and new connections) and adds templates that fit. You can change it later, or rename the groups in your own words, in **Settings → What Relance is for**.

Below that are three choices.

- **To try Relance first:** click **Show me with sample contacts**. Relance adds twelve made-up people, writes three example drafts for them and opens **Review**, so you can see what a draft looks like. When you're ready for your own contacts, click **Clear sample contacts** at the top right (on a phone or a smaller screen, just under the tabs). It removes the made-up people and their drafts, keeps anything of your own, and stays there for as long as sample contacts are in Relance.
- **To import your spreadsheet:** click **Use my own contacts**, then follow the steps under "Importing a spreadsheet" below.
- **To start empty:** click **Start with an empty list**, then add contacts one by one with **Add contact**.

You don't need an API key. Without one, Relance writes personal drafts with the AI chat you already use (see "Writing with your own AI chat" in Part 5), and its example drafts show how everything works. With a key, saved in **Settings**, each batch takes one click: the guide [Getting an API key](api-key.md) explains how.

### Finding your way around

- The tabs at the top are **Overview**, **Contacts**, **Templates**, **Due now**, **Review** and **Settings**. **Templates** holds each kind of email, when it's due and who it's for. Once you have contacts, Relance opens on **Overview**: what's left to set up, how many people are due this month, which drafts are waiting, and buttons for the things you do most.
- Next to the language switch, a small label says **Example drafts** (no API key yet) or **AI connected** (a key is saved). Click it to open the key setting.
- The sun or moon button switches between the dark and the light look. It changes nothing else.
- The **?** button at the top right opens the help menu: **Show me around** starts the guided tour, and there are links to the guide and to the privacy page.

## Part 3: Add your contacts

### Importing a spreadsheet

1. Open your spreadsheet in Excel, Numbers or Google Sheets.
2. Save a copy as a CSV file:
   - In Excel: **File → Save As**, then choose **CSV UTF-8**.
   - In Numbers: **File → Export To → CSV**.
   - In Google Sheets: **File → Download → Comma-separated values (.csv)**.
   Your contacts are in LinkedIn, Google Contacts or Outlook? Use their own export instead: LinkedIn calls it **Get a copy of your data** (choose **Connections**), and Google Contacts and Outlook have an **Export** button. Relance recognises those files as they are, and contact cards (.vcf) from a phone or a Mac too.
3. Back in Relance, click **Use my own contacts** on the welcome screen, or **Import spreadsheet** on the **Contacts** page.
4. Click **Choose a file** and pick the CSV file you just saved.
5. If Relance recognises every column (for example a file you exported from Relance), it says how many contacts are ready and goes straight to step 6. Click **Adjust columns** if you want to check them anyway.

   Otherwise, Relance shows every column of your file, with a few example values. Check the **Put this into** choice for each column.

   ![Matching columns](screenshots/import-mapping.jpg)

   - Relance fills in a choice when it recognises a column name. Check each one anyway.
   - If a column holds full names ("Anne Martin"), choose **Full name (split into first and last)**.
   - For columns you don't need, choose **Don't import**.
   - Every contact needs at least a first name.
   - If some columns weren't recognised and you have an API key, you can click **Match with AI** to have them filled in. It costs less than one cent. Only the column headings and the kind of values in each column are sent, never your contacts' details: open **What will be sent to the AI** to see exactly what. Columns filled in this way are marked **Suggested by AI**. Check them like the others. If you'd rather not, click **I'll do it myself**.

6. Click **Import**. Relance tells you how many contacts were added, and whether any were skipped (for example, the same email address twice).

### Importing the same list again

If your own contact list gives each person a number or code, put that column into **Contact ID**. When you import a newer copy of the list later, Relance updates the contacts it already has instead of skipping them. Empty cells never erase what Relance already holds (your notes are safe), and the more recent "last contacted" date is kept. Contacts you imported before you used a Contact ID are matched by email address the first time.

To take your contacts back out, click **Export contacts (CSV)** on the Contacts page. The file opens in any spreadsheet program, and Relance recognises every column if you import it again.

## Part 4: Check your contacts

1. Click **Contacts** at the top of the page.

   ![The contacts list](screenshots/contacts.jpg)

2. Look at the **Notes** column. A yellow **No notes** label means the AI will have nothing personal to say about that person.
3. Click a contact's name to open it.
4. In **Notes**, write what you would want to remember before emailing them: what you talked about, what is happening for them, anything they mentioned. This is what makes each email personal.
5. For people you might re-engage (a question you never answered, a proposal on hold), fill in **Left open**, for example "waiting on their budget decision" or "said they'd come back to us in the spring". This is what the re-engagement email is built around. If it's empty, Relance leaves a gap in [SQUARE BRACKETS] for you to fill in by hand rather than inventing something.
6. If someone asked for a break, or shouldn't get these emails at all, use **Pause or stop**: **Don't suggest before** keeps them off **Due now** until that day, and **Don't email** leaves them out for good. A label next to their name shows it.
7. Click **Save**.

   The **Language** column shows which language each person will get: English, French, German, Spanish, Italian, Portuguese or Dutch. "(auto)" means Relance chose it from the country. To change it, pick another language in that column. To give everyone in a country the same language, add a rule in **Settings → Email languages**.

## Part 5: See who is due

1. Click **Due now** at the top of the page.

   ![Due now](screenshots/due-now.jpg)

2. Read the list. Relance shows the people each template is meant for this month. Everyone is ticked to start with. If nobody is due, the page says so. On the right (below, on a phone), **Coming up** has one card per template for the next months, with how many people it will include and a **Write these emails** button if you want to write them early.
3. Untick anyone you don't want to write to this time.

   **Add these dates to my calendar**, under Coming up, downloads a file with a reminder on the first day of each month a batch is due. Open it to add the dates to Outlook, Google or Apple Calendar.

   To write to anyone else, whatever the schedule, use **Write to someone else**: click **Choose contacts yourself**, tick the people you want, and pick any template.

4. Click **Generate drafts**.
5. Choose how the emails should be written:
   - **Write personal emails with AI**: uses your notes and your API key. The window shows roughly what it will cost.
   - **Write them in my own AI chat (free)**: uses your notes and the AI chat you already use. No API key needed. See below.
   - **Use the template text as it is**: fills in names and your signature only. No AI, no cost.

   ![Choosing how to write](screenshots/generate-dialog.jpg)

6. Click **Write … emails**. Relance opens the **Review** page and writes the drafts one after another.

### Writing with your own AI chat

1. After choosing **Write them in my own AI chat (free)**, click **Write … emails**. A window opens.
2. Click **Copy the text**, then **Open Claude** or **Open ChatGPT**, or open the AI chat you use.
3. Paste the text into a new chat and send it.
4. When the chat has answered, copy its whole answer, even if there is extra text around the drafts. Paste it under **2. Paste its answer here** and click **Add these drafts**.
5. Relance checks every draft before it goes to Review. If some answers can't be used (missing, or in the wrong language), the text in step 1 changes to cover only those people: copy it into a new chat and paste the answer again, or click **Skip these people**.
6. More than ten people come in parts ("Part 1 of 3"). Do each part the same way, then click **Open Review**.

The text holds only what Relance would send to its own AI: no surnames, email addresses or phone numbers. Your chat app's own terms apply to what you paste there. If you don't want it used to train their AI, check that setting in the app.

## Part 6: Review the drafts

1. Read the first draft.

   ![A draft ready to review](screenshots/review.jpg)

2. Look at the line above the subject, next to the ⓘ sign. It says which detail from your notes the email uses. A **yellow** line means the email could not be personal, usually because the contact has no notes.
3. Click into the subject or the text to change anything. Your changes are saved as you type.
4. If you would like a different version, click **Rewrite**. To steer it, click **Rewrite with an instruction** and type something like "shorter" or "mention the workshop".
5. When the email is right, click **Approve**. If you don't want to send it, click **Skip**.
6. Repeat for each draft.

   If you want to check what the AI received, open **What was sent to the AI** at the bottom of a draft.

## Part 7: Send your emails

There are two ways: open each email in your own email, or export them all as files.

### One at a time: open in your email

1. On an approved draft, click **Open in email**.
2. Choose **My email program (Outlook, Apple Mail…)**, **Gmail**, **Outlook.com** or **Outlook (work or school account)**. A new message opens with the address, subject and text filled in.
3. Read it one last time and press **Send** there. Relance never sends anything itself.
4. Back in Relance, mark it as sent, as in step 10 below.

### All at once: export the emails as files

1. Click **Export approved drafts** at the bottom of the Review page.

   ![Exporting](screenshots/export.jpg)

2. Leave **Email files for Outlook** selected. (**Plain text files** is there as a fallback if the email files don't open properly.)
3. Leave **Mark these contacts as contacted today** unticked. You will tell Relance the day you actually sent the emails in step 10.
4. Click **Download**. Your browser saves a .zip file, usually in your **Downloads** folder.
5. Open your **Downloads** folder.
6. Open the .zip file:
   - **On Windows:** right-click it and choose **Extract All…**, then **Extract**. (Opening the emails from inside the .zip window can make them read-only.)
   - **On a Mac:** double-click it.
7. Double-click the first email file.

   > TODO (screenshot): an exported draft open in Outlook, ready to send.

   - **Outlook for Windows** opens it as a new message, ready to send.
   - **Apple Mail** opens it as a message you received. Choose **Message → Send Again** to turn it into a new email.
   - **Thunderbird**: choose **Message → Edit as New Message**.
   - In other email programs, copy the text into a new email.
   - If the files don't open properly in your email program, export again and choose **Plain text files** instead: one text file per email, ready to copy and paste.

8. Read it one last time, then click **Send**.
9. Repeat for each email file.
10. Back in Relance, click **Review**, then **Exported, not sent**. It lists the emails you exported but haven't marked as sent yet. Check the **Sent on** date (it starts at today; change it if you sent them on another day), then click **Mark all … as sent**, or **Mark as sent** on a single email. Relance updates **Last contacted** for those people, so it knows when they are due again. If you clicked by mistake, click **Undo** in the message that appears. Sent emails move to **Sent**, under **More** in Review.

   Until an email is marked as sent, **Due now** shows that person as **Exported, waiting to be sent**, so nobody gets a second email by accident.

## Part 8: Keep a backup

Your contacts exist only in this browser. If the browser's stored data is cleared, they are gone.

1. Click **Settings**.
2. Scroll to **Backup**.
3. Click **Download a backup**. Keep the file somewhere safe, for example in your documents or cloud storage.
4. Do this again from time to time. Relance reminds you when you have more than 50 contacts and no recent backup.

## Where to go next

- [Getting an API key](api-key.md): for AI-written drafts.
- [Editing templates](templates.md): to change the wording.
- [Privacy](../PRIVACY.md): what is sent where, in plain words.
